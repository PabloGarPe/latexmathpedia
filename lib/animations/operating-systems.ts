// Cálculos de las animaciones de Sistemas Operativos (#676).

import type { Process, Schedule } from "../tools/os/scheduling.ts"

// --- Planificación ---

// Quién está en la CPU en el instante t y quién espera, en el orden en que le tocará.
export function queueAt(processes: Process[], { segments, stats }: Schedule, t: number): { running: string | null; queue: string[]; done: string[] } {
  const running = segments.find(({ start, end }) => start <= t && t < end)?.name ?? null
  const next = (name: string) => segments.find((segment) => segment.name === name && segment.start > t)?.start ?? Infinity
  const done = stats.filter(({ finish }) => finish <= t).map(({ name }) => name)
  const queue = processes.filter(({ name, arrival }) => arrival <= t && name !== running && !done.includes(name)).map(({ name }) => name)
  return { running, queue: queue.sort((a, b) => next(a) - next(b)), done }
}

export type Slice = { name: string | null; start: number; end: number }
// Round Robin con todos los procesos listos en 0 y un coste por cada cambio de proceso (tramos con `name` null).
export function roundRobin(bursts: { name: string; burst: number }[], quantum: number, cost: number) {
  const queue = bursts.map(({ name, burst }) => ({ name, left: burst }))
  const slices: Slice[] = []
  const first = new Map<string, number>()
  const finish = new Map<string, number>()
  let time = 0
  while (queue.length > 0) {
    const current = queue.shift()!
    const run = Math.min(quantum, current.left)
    if (!first.has(current.name)) first.set(current.name, time)
    const last = slices[slices.length - 1]
    if (last?.name === current.name) last.end += run
    else slices.push({ name: current.name, start: time, end: time + run })
    time += run
    current.left -= run
    if (current.left > 0) queue.push(current)
    else finish.set(current.name, time)
    if (queue.length > 0 && queue[0] !== current) {
      slices.push({ name: null, start: time, end: time + cost })
      time += cost
    }
  }
  const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length
  const lost = slices.filter(({ name }) => name === null).reduce((sum, { start, end }) => sum + end - start, 0)
  return { slices, total: time, lost: lost / time, response: mean([...first.values()]), waiting: mean(bursts.map(({ name, burst }) => finish.get(name)! - burst)) }
}

export const LONG = 6
export const SHORT = 2
// Primero el más corto, con un proceso largo y uno corto nuevo cada `SHORT` ms. Esperar baja la cuenta de cada uno
// a razón de `rate` por ms: con 0 no hay envejecimiento.
export function starvation(rate: number, horizon = 40) {
  const waiting = [{ name: "L", arrival: 0, burst: LONG }, ...Array.from({ length: horizon / SHORT }, (_, i) => ({ name: `${i + 1}`, arrival: i * SHORT, burst: SHORT }))]
  const slices: Slice[] = []
  let time = 0
  while (time < horizon) {
    const score = (item: (typeof waiting)[number]) => item.burst - rate * (time - item.arrival)
    const ready = waiting.filter(({ arrival }) => arrival <= time)
    const pick = ready.reduce((best, item) => (score(item) < score(best) - 1e-9 ? item : best))
    waiting.splice(waiting.indexOf(pick), 1)
    slices.push({ name: pick.name, start: time, end: time + pick.burst })
    time += pick.burst
  }
  return { slices, longStart: slices.find(({ name }) => name === "L")?.start ?? null }
}

// --- Concurrencia ---

export type Who = "A" | "B"
export const COUNTER_STEPS = ["Lee x", "Suma 1", "Escribe x"]
// `x = x + 1` en dos hilos, con los pasos en el orden dado. Con cerrojo, quien no lo tiene no avanza.
export function counter(order: Who[]) {
  let shared = 0
  const own: Record<Who, number | null> = { A: null, B: null }
  const done: Record<Who, number> = { A: 0, B: 0 }
  for (const who of order) {
    const step = done[who]++
    if (step === 0) own[who] = shared
    else if (step === 1) own[who] = own[who]! + 1
    else shared = own[who]!
  }
  return { shared, own, done, finished: done.A === 3 && done.B === 3 }
}
// Todos los órdenes posibles de `steps` pasos de cada hilo.
export function orders(steps: number): Who[][] {
  const build = (a: number, b: number): Who[][] =>
    a + b === 0 ? [[]] : [...(a ? build(a - 1, b).map((rest): Who[] => ["A", ...rest]) : []), ...(b ? build(a, b - 1).map((rest): Who[] => ["B", ...rest]) : [])]
  return build(steps, steps)
}

export type LockKind = "semaforo" | "mutex"
export type Room = { value: number; inside: string[]; queue: string[]; event: "inicio" | "entra" | "espera" | "sale" | "despierta" | "colado" | "error" | "nada"; who: string }
export const emptyRoom = (value: number): Room => ({ value, inside: [], queue: [], event: "inicio", who: "" })
export function enter(room: Room, who: string): Room {
  const value = room.value - 1
  return value < 0 ? { value, inside: room.inside, queue: [...room.queue, who], event: "espera", who } : { value, inside: [...room.inside, who], queue: room.queue, event: "entra", who }
}
// `who` está dentro y sale, o es alguien de fuera que avisa sin haber entrado.
export function leave(room: Room, who: string, kind: LockKind): Room {
  const owner = room.inside.includes(who)
  if (kind === "mutex" && !owner) return { ...room, event: "error", who }
  const [next, ...queue] = room.queue
  const inside = [...room.inside.filter((name) => name !== who), ...(next ? [next] : [])]
  return { value: room.value + 1, inside, queue, event: owner ? (next ? "despierta" : "sale") : next ? "colado" : "nada", who: next ?? who }
}

export type Resource = "R1" | "R2"
export type Locks = { holder: Record<Resource, Who | null>; waits: Record<Who, Resource | null>; done: Record<Who, number>; deadlock: boolean; finished: boolean }
export const wants = (who: Who, sameOrder: boolean): Resource[] => (who === "A" || sameOrder ? ["R1", "R2"] : ["R2", "R1"])
// Dos procesos que piden dos recursos y luego sueltan los dos. Quien espera no avanza hasta que le toca.
export function locks(order: Who[], sameOrder: boolean): Locks {
  const holder: Locks["holder"] = { R1: null, R2: null }
  const waits: Locks["waits"] = { A: null, B: null }
  const done: Locks["done"] = { A: 0, B: 0 }
  for (const who of order) {
    const other = who === "A" ? "B" : "A"
    if (waits[who] || done[who] === 3) continue
    if (done[who] < 2) {
      const resource = wants(who, sameOrder)[done[who]]
      if (holder[resource]) waits[who] = resource
      else {
        holder[resource] = who
        done[who]++
      }
      continue
    }
    done[who]++
    for (const resource of ["R1", "R2"] as const) holder[resource] = null
    const wanted = waits[other]
    if (wanted) {
      holder[wanted] = other
      waits[other] = null
      done[other]++
    }
  }
  return { holder, waits, done, deadlock: !!waits.A && !!waits.B, finished: done.A === 3 && done.B === 3 }
}

// --- Memoria virtual ---

export const PAGES = 8
export const FRAMES = 4
export const TLB_SIZE = 2
export const OFFSET_BITS = 12
export type Memory = { frames: (number | null)[]; tlb: number[]; used: number[] }
// `used`: las páginas cargadas, de la menos a la más reciente. `tlb`, igual.
export const startMemory: Memory = { frames: [5, 0, null, null], tlb: [0], used: [5, 0] }
export type Access = { kind: "tlb" | "tabla" | "fallo"; frame: number; evicted: number | null }
export function access(memory: Memory, page: number): { memory: Memory; access: Access } {
  const loaded = memory.frames.indexOf(page)
  const evicted = loaded < 0 && !memory.frames.includes(null) ? memory.used[0] : null
  const frame = loaded >= 0 ? loaded : memory.frames.indexOf(evicted)
  const tlb = [...memory.tlb.filter((other) => other !== page && other !== evicted), page].slice(-TLB_SIZE)
  return {
    memory: { frames: memory.frames.map((other, i) => (i === frame ? page : other)), tlb, used: [...memory.used.filter((other) => other !== page && other !== evicted), page] },
    access: { kind: memory.tlb.includes(page) ? "tlb" : loaded >= 0 ? "tabla" : "fallo", frame, evicted },
  }
}

// --- Ficheros ---

export const DIRECT = 10
export const POINTERS = 1024
// Camino del i-nodo de 13 entradas hasta el bloque lógico k: la entrada y la posición en cada bloque de índices.
export function inodePath(k: number): { entry: number; indexes: number[]; reads: number } {
  if (k < DIRECT) return { entry: k, indexes: [], reads: 1 }
  let rest = k - DIRECT
  for (let level = 1; level <= 3; level++) {
    const size = POINTERS ** level
    if (rest < size) return { entry: DIRECT + level - 1, indexes: Array.from({ length: level }, (_, i) => Math.floor(rest / POINTERS ** (level - 1 - i)) % POINTERS), reads: level + 1 }
    rest -= size
  }
  throw new Error("El bloque no cabe en el i-nodo")
}

export const DISK = 32
export type Disk = (string | null)[]
// Dos ficheros, A y B, sobre un disco de 32 bloques. Contiguo: B empieza justo donde acaba A.
export const startDisk = (contiguous: boolean): Disk => {
  const disk: Disk = Array(DISK).fill(null)
  const [a, b] = contiguous ? [[2, 3, 4, 5], [6, 7, 8, 9, 10, 11]] : [[2, 13, 7, 22], [4, 5, 11, 18, 19, 27]]
  for (const i of a) disk[i] = "A"
  for (const i of b) disk[i] = "B"
  return disk
}
// Los bloques de A en orden, con uno más. Contiguo: si el siguiente está ocupado, hay que copiarlo entero a un hueco.
export function grow(disk: Disk, blocks: number[], contiguous: boolean): { disk: Disk; blocks: number[]; moved: boolean } | null {
  const put = (next: number[]) => ({ disk: disk.map((name, i) => (next.includes(i) ? "A" : name === "A" ? null : name)), blocks: next })
  if (!contiguous) {
    const free = [16, 25, 9, 30, 1, 20, 28, 14].find((i) => disk[i] === null) ?? disk.indexOf(null)
    return free < 0 ? null : { ...put([...blocks, free]), moved: false }
  }
  const last = blocks[blocks.length - 1] + 1
  if (last < DISK && disk[last] === null) return { ...put([...blocks, last]), moved: false }
  const size = blocks.length + 1
  for (let start = 0; start + size <= DISK; start++) {
    const place = Array.from({ length: size }, (_, i) => start + i)
    if (place.every((i) => disk[i] === null)) return { ...put(place), moved: true }
  }
  return null
}

export type Raid = "0" | "1" | "5"
export const DATA = [0b1010, 0b0110, 0b1101, 0b0011, 0b1001, 0b0111]
export type Cell = { block: number } | { parity: number[] }
// Qué guarda cada disco, por franjas: `rows[franja][disco]`.
export const RAIDS: Record<Raid, Cell[][]> = {
  "0": [[{ block: 0 }, { block: 1 }, { block: 2 }], [{ block: 3 }, { block: 4 }, { block: 5 }]],
  "1": DATA.map((_, block) => [{ block }, { block }]),
  "5": [[{ block: 0 }, { block: 1 }, { parity: [0, 1] }], [{ block: 2 }, { parity: [2, 3] }, { block: 3 }], [{ parity: [4, 5] }, { block: 4 }, { block: 5 }]],
}
export const cellValue = (cell: Cell) => ("block" in cell ? DATA[cell.block] : cell.parity.reduce((sum, block) => sum ^ DATA[block], 0))
// Cómo se recupera cada bloque de datos con esos discos rotos; `from`, los valores que se combinan.
export function recover(level: Raid, broken: number[]): { state: "bien" | "reconstruido" | "perdido"; from: number[] }[] {
  return DATA.map((value, block) => {
    const row = RAIDS[level].find((cells) => cells.some((cell) => "block" in cell && cell.block === block))!
    if (row.some((cell, disk) => "block" in cell && cell.block === block && !broken.includes(disk))) return { state: "bien", from: [value] }
    const alive = row.filter((_, disk) => !broken.includes(disk))
    return level === "5" && alive.length === row.length - 1 ? { state: "reconstruido", from: alive.map(cellValue) } : { state: "perdido", from: [] }
  })
}
