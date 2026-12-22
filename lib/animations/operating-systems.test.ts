import { test } from "node:test"
import assert from "node:assert/strict"
import { inodeAccesses } from "../tools/os/filesystem.ts"
import { simulatePages } from "../tools/os/paging.ts"
import { schedule, type Process } from "../tools/os/scheduling.ts"
import { interleavings } from "../tools/programming/threads.ts"
import { seededRandom } from "../random.ts"
import {
  access, cellValue, counter, DATA, DISK, emptyRoom, enter, FRAMES, grow, inodePath, leave, locks, LONG, orders, PAGES, queueAt, RAIDS, recover, roundRobin,
  startDisk, startMemory, starvation, TLB_SIZE, type Raid, type Who,
} from "./operating-systems.ts"

const BURSTS = [{ name: "P1", burst: 12 }, { name: "P2", burst: 5 }, { name: "P3", burst: 9 }, { name: "P4", burst: 3 }]
const asProcesses = BURSTS.map(({ name, burst }): Process => ({ name, burst, arrival: 0, priority: 0 }))

test("la cola en cada instante cuadra con la espera de cada proceso", () => {
  const processes: Process[] = [[0, 8], [1, 4], [2, 2], [3, 1]].map(([arrival, burst], i) => ({ name: `P${i + 1}`, arrival, burst, priority: 0 }))
  for (const algorithm of ["fcfs", "sjf", "rr"] as const) {
    const run = schedule(processes, algorithm, 2)
    const waited = new Map<string, number>()
    for (let t = 0; t < run.total; t++) {
      const { queue, running, done } = queueAt(processes, run, t)
      for (const name of queue) waited.set(name, (waited.get(name) ?? 0) + 1)
      assert.ok(running)
      assert.equal(queue.length + done.length + 1, processes.filter(({ arrival }) => arrival <= t).length)
      const next = run.segments.find(({ start }) => start === t + 1)
      if (algorithm === "fcfs" && next && queue.length) assert.equal(next.name, queue[0])
    }
    for (const { name, waiting } of run.stats) assert.equal(waited.get(name) ?? 0, waiting, `${algorithm} ${name}`)
  }
})

test("Round Robin: sin coste coincide con la herramienta y con quantum grande es FCFS", () => {
  for (let quantum = 1; quantum <= 12; quantum++) {
    const mine = roundRobin(BURSTS, quantum, 0)
    const tool = schedule(asProcesses, "rr", quantum)
    assert.equal(mine.total, tool.total)
    assert.equal(mine.waiting, tool.averages.waiting)
    assert.equal(mine.response, tool.averages.response)
    const paid = roundRobin(BURSTS, quantum, 1)
    assert.equal(paid.total, tool.total + paid.slices.filter(({ name }) => name === null).length)
    paid.slices.reduce((end, slice) => (assert.equal(slice.start, end), slice.end), 0)
  }
  assert.equal(roundRobin(BURSTS, 12, 0).waiting, schedule(asProcesses, "fcfs").averages.waiting)
  const lost = Array.from({ length: 12 }, (_, i) => roundRobin(BURSTS, i + 1, 1).lost)
  assert.ok(lost.every((value, i) => i === 0 || value <= lost[i - 1]))
})

test("inanición: sin envejecer nunca entra, y cuanto más pesa la espera, antes entra", () => {
  assert.equal(starvation(0).longStart, null)
  assert.equal(starvation(0, 400).longStart, null)
  const starts = [0.15, 0.25, 0.5, 1].map((rate) => starvation(rate).longStart!)
  assert.ok(starts.every((start, i) => start !== null && (i === 0 || start <= starts[i - 1])))
  assert.ok(LONG - 0.25 * starvation(0.25).longStart! <= 2)
  for (const rate of [0, 0.25, 1]) starvation(rate).slices.reduce((end, slice) => (assert.equal(slice.start, end), slice.end), 0)
})

test("contador: solo los dos órdenes seguidos dan 2", () => {
  const all = orders(3)
  assert.equal(all.length, 20)
  const good = all.filter((order) => counter(order).shared === 2).map((order) => order.join(""))
  assert.deepEqual(good.sort(), ["AAABBB", "BBBAAA"])
  assert.ok(all.every((order) => [1, 2].includes(counter(order).shared) && counter(order).finished))
  // Con leer y escribir como únicos pasos, la herramienta de intercalados da los mismos dos resultados.
  assert.deepEqual([...interleavings(2, 1).outcomes.keys()].sort(), [1, 2])
})

test("baño: el semáforo limita, cuenta quién espera y se deja engañar; el mutex, no", () => {
  const random = seededRandom(5)
  for (const [size, kind] of [[1, "semaforo"], [2, "semaforo"], [1, "mutex"]] as const) {
    let room = emptyRoom(size)
    for (let i = 0; i < 300; i++) {
      const who = ["Ana", "Bruno", "Carla", "Dani"][Math.floor(random() * 4)]
      if (room.queue.includes(who)) continue
      room = room.inside.includes(who) ? leave(room, who, kind) : enter(room, who)
      assert.ok(room.inside.length <= size)
      assert.equal(room.value, size - room.inside.length - room.queue.length)
      assert.ok(room.queue.length === 0 || room.inside.length === size)
    }
  }
  const busy = enter(enter(emptyRoom(1), "Ana"), "Bruno")
  assert.deepEqual([busy.value, busy.inside, busy.queue, busy.event], [-1, ["Ana"], ["Bruno"], "espera"])
  assert.deepEqual([leave(busy, "Dani", "semaforo").inside, leave(busy, "Dani", "semaforo").event], [["Ana", "Bruno"], "colado"])
  assert.deepEqual([leave(busy, "Dani", "mutex").inside, leave(busy, "Dani", "mutex").event], [["Ana"], "error"])
  assert.deepEqual([leave(busy, "Ana", "mutex").inside, leave(busy, "Ana", "mutex").event], [["Bruno"], "despierta"])
})

test("interbloqueo: posible con órdenes cruzados e imposible pidiendo en el mismo orden", () => {
  // Todas las decisiones posibles, siguiendo solo a quien puede avanzar.
  const explore = (sameOrder: boolean) => {
    let [stuck, ended] = [0, 0]
    const visit = (order: Who[]) => {
      const state = locks(order, sameOrder)
      if (state.finished) return void ended++
      const free = (["A", "B"] as const).filter((who) => !state.waits[who] && state.done[who] < 3)
      if (free.length === 0) {
        assert.ok(state.deadlock)
        return void stuck++
      }
      for (const who of free) visit([...order, who])
    }
    visit([])
    return [stuck, ended]
  }
  assert.ok(explore(false)[0] > 0 && explore(false)[1] > 0)
  assert.equal(explore(true)[0], 0)
  assert.deepEqual(locks(["A", "B", "A", "B"], false).holder, { R1: "A", R2: "B" })
})

test("memoria: LRU como en la herramienta y una TLB coherente con lo cargado", () => {
  const random = seededRandom(9)
  const references = Array.from({ length: 80 }, () => Math.floor(random() * PAGES))
  let memory = { frames: Array<number | null>(FRAMES).fill(null), tlb: [] as number[], used: [] as number[] }
  const { steps } = simulatePages(references, FRAMES, "lru")
  references.forEach((page, i) => {
    const before = memory
    const result = access(memory, page)
    memory = result.memory
    assert.deepEqual(memory.frames, steps[i].frames)
    assert.equal(result.access.kind === "fallo", steps[i].fault)
    assert.equal(result.access.evicted, steps[i].evicted)
    assert.equal(result.access.kind === "tlb", before.tlb.includes(page))
    assert.equal(memory.frames[result.access.frame], page)
    assert.ok(memory.tlb.length <= TLB_SIZE && memory.tlb.every((other) => memory.frames.includes(other)))
  })
  assert.deepEqual([0, 5, 3].map((page) => access(startMemory, page).access.kind), ["tlb", "tabla", "fallo"])
})

test("la secuencia de los apuntes: 9 y 10 fallos con FIFO", () => {
  const sequence = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
  const faults = (frames: number) => (["fifo", "lru", "opt"] as const).map((algorithm) => simulatePages(sequence, frames, algorithm).faults)
  assert.deepEqual(faults(3), [9, 10, 7])
  assert.deepEqual(faults(4), [10, 8, 6])
})

test("i-nodo: las lecturas de la herramienta y un camino que vuelve al bloque", () => {
  const params = { blockSize: 4096, pointerSize: 4, direct: 10, diskBlocks: 2 ** 31 }
  for (const k of [0, 9, 10, 100, 1033, 1034, 5000, 1049609, 1049610, 2000000]) {
    const { entry, indexes, reads } = inodePath(k)
    assert.equal(reads, inodeAccesses(params, k))
    const first = [10, 1034, 1049610][entry - 10]
    assert.equal(entry < 10 ? entry : indexes.reduce((sum, index) => sum * 1024 + index, 0) + first, k)
  }
  assert.throws(() => inodePath(2 ** 31))
})

test("crecer: contiguo sigue seguido y suelto no mueve nada", () => {
  for (const contiguous of [true, false]) {
    let state = { disk: startDisk(contiguous), blocks: contiguous ? [2, 3, 4, 5] : [2, 13, 7, 22], moved: false }
    const moves: boolean[] = []
    for (let i = 0; i < 6; i++) {
      const next = grow(state.disk, state.blocks, contiguous)!
      assert.equal(next.blocks.length, state.blocks.length + 1)
      assert.equal(next.disk.filter((name) => name === "B").length, 6)
      assert.deepEqual(next.disk.flatMap((name, block) => (name === "A" ? [block] : [])), [...next.blocks].sort((a, b) => a - b))
      if (contiguous) next.blocks.forEach((block, j) => assert.equal(block, next.blocks[0] + j))
      else assert.deepEqual(next.blocks.slice(0, -1), state.blocks)
      moves.push(next.moved)
      state = next
    }
    assert.deepEqual(moves, [contiguous, false, false, false, false, false])
  }
  assert.equal(grow(Array(DISK).fill("B"), [], false), null)
})

test("RAID: qué se pierde al romper uno o dos discos", () => {
  const states = (level: Raid, broken: number[]) => recover(level, broken).map(({ state }) => state)
  const count = (level: Raid, broken: number[], state: string) => states(level, broken).filter((item) => item === state).length
  for (const level of ["0", "1", "5"] as const) assert.equal(count(level, [], "bien"), 6)
  for (const disk of [0, 1, 2]) {
    assert.equal(count("0", [disk], "perdido"), 2)
    assert.equal(count("5", [disk], "perdido"), 0)
    recover("5", [disk]).forEach(({ from }, block) => assert.equal(from.reduce((sum, value) => sum ^ value, 0), DATA[block]))
    assert.ok(count("5", [disk, (disk + 1) % 3], "perdido") > 0)
  }
  assert.equal(count("1", [0], "bien"), 6)
  assert.equal(count("1", [0, 1], "perdido"), 6)
  assert.ok(RAIDS["5"].every((row) => row.reduce((sum, cell) => sum ^ cellValue(cell), 0) === 0))
})
