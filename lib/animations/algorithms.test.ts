import assert from "node:assert/strict"
import { test } from "node:test"
import { bestSack, exploreSack, greedySack, MINERALS, NOTES_LIST, quickCuts, raceList, reach, SACK, sortFrames, splitLevels, SPLITS, TREE_ORDER, wayBack, type RaceList, type SortId } from "./algorithms.ts"

const SORTS: SortId[] = ["insercion", "burbuja", "mezcla", "rapida"]
const LISTS: RaceList[] = ["azar", "ordenada", "reves"]

// Todas las mochilas posibles, a lo bruto.
const everySack = (capacity: number) =>
  Math.max(
    ...Array.from({ length: 2 ** MINERALS.length }, (_, mask) => {
      const inside = MINERALS.filter((_, i) => mask & (1 << i))
      return inside.reduce((sum, item) => sum + item.weight, 0) <= capacity ? inside.reduce((sum, item) => sum + item.value, 0) : 0
    }),
  )

test("con una máquina mil veces más rápida, n llega a 20.000 y 2ⁿ gana nueve", () => {
  assert.deepEqual((["n", "n2", "n3", "2n"] as const).map((id) => reach(id, 20, 1000)), [20000, 632, 200, 29])
  for (const speed of [1, 7, 100]) {
    const n = reach("nlog", 20, speed)
    const goal = 20 * Math.log2(20) * speed
    assert.ok(n * Math.log2(n) <= goal + 1e-6 && (n + 1) * Math.log2(n + 1) > goal)
  }
})

test("el coste por niveles: empate, ganan las hojas o gana la raíz", () => {
  const totals = (id: keyof typeof SPLITS) => splitLevels(SPLITS[id]).map((level) => level.total)
  assert.deepEqual(totals("binaria"), [1, 1, 1, 1, 1])
  assert.deepEqual(totals("maximo"), [1, 2, 4, 8, 16])
  assert.deepEqual(totals("mezcla"), [16, 16, 16, 16, 16])
  assert.deepEqual(totals("cara"), [256, 128, 64, 32, 16])
})

test("los cuatro ordenan cualquier lista, y cada fotograma tiene los mismos elementos", () => {
  for (const kind of SORTS)
    for (const list of [NOTES_LIST, ...LISTS.map(raceList)]) {
      const frames = sortFrames(kind, list)
      assert.deepEqual(frames.at(-1)!.order.map((id) => list[id]), [...list].sort((a, b) => a - b))
      for (const frame of frames) {
        assert.equal(new Set(frame.order).size, list.length)
        assert.equal(new Set(frame.spots.map(({ slot, row }) => `${slot}-${row}`)).size, list.length)
      }
    }
})

test("comparaciones de los apuntes: la burbuja hace siempre n(n − 1)/2 y la inserción, n − 1 si ya está ordenada", () => {
  const count = (kind: SortId, list: number[]) => sortFrames(kind, list).at(-1)!.comparisons
  assert.deepEqual(LISTS.map((list) => count("burbuja", raceList(list))), [496, 496, 496])
  assert.equal(count("insercion", raceList("ordenada")), 31)
  assert.equal(count("insercion", raceList("reves")), 496)
  assert.deepEqual(SORTS.map((kind) => count(kind, NOTES_LIST)), [9, 15, 11, 11])
})

test("la primera partición de la rápida es la de los apuntes", () => {
  const done = sortFrames("rapida", NOTES_LIST).filter((frame) => frame.text.endsWith("ya está en su sitio"))
  assert.deepEqual(done[0].order.map((id) => NOTES_LIST[id]), [6, 2, 5, 1, 5, 9])
  assert.deepEqual(done[1].order.map((id) => NOTES_LIST[id]), [1, 2, 5, 6, 5, 9])
})

test("con la lista ordenada, el primer elemento como pivote da una escalera", () => {
  const stairs = quickCuts(raceList("ordenada"), "primero")
  assert.deepEqual([stairs.levels, stairs.comparisons], [32, 496])
  assert.equal(quickCuts(raceList("ordenada"), "central").levels, 6)
  for (const list of LISTS) assert.equal(quickCuts(raceList(list), "central").comparisons, sortFrames("rapida", raceList(list)).at(-1)!.comparisons)
  for (const pick of ["primero", "central", "azar"] as const) assert.equal(new Set(quickCuts(raceList("azar"), pick).cuts.map((cut) => cut.pivot)).size, 32)
})

test("los tres heurísticos de los apuntes: 146, 156 y 164", () => {
  assert.deepEqual((["valor", "peso", "kilo"] as const).map((rule) => greedySack(rule, SACK, true).at(-1)!.total), [146, 156, 164])
})

test("con minerales enteros, cada regla falla en alguna capacidad; ninguna supera a la mejor", () => {
  const caps = [6, 7, 8, 9, 10, 11, 12]
  for (const rule of ["valor", "peso", "kilo"] as const) {
    const gaps = caps.map((capacity) => bestSack(capacity).best - greedySack(rule, capacity, false).at(-1)!.total)
    assert.ok(gaps.every((gap) => gap >= 0) && gaps.some((gap) => gap > 0))
  }
  for (const capacity of caps) {
    assert.equal(bestSack(capacity).best, everySack(capacity))
    for (const rule of ["valor", "peso"] as const) assert.ok(greedySack(rule, capacity, true).at(-1)!.total <= greedySack("kilo", capacity, true).at(-1)!.total)
  }
})

test("el camino de vuelta da una mochila con el valor de la última casilla", () => {
  const { table, best } = bestSack(SACK)
  const inside = wayBack(table, MINERALS.map((item) => item.weight)).filter((step) => step.taken).map((step) => step.row)
  assert.deepEqual(inside, [4, 3, 2, 1])
  assert.equal(inside.reduce((sum, row) => sum + MINERALS[row - 1].value, 0), best)
})

test("la vuelta atrás encuentra la mejor con y sin poda, mirando cada vez menos nodos", () => {
  const runs = (["nada", "peso", "cota"] as const).map((mode) => exploreSack(mode))
  assert.deepEqual(runs.map((run) => run.length), [63, 55, 17])
  for (const run of runs) {
    const { best, bestSlot } = run.at(-1)!
    assert.equal(best, 156)
    const inside = TREE_ORDER.filter((_, depth) => ((bestSlot! >> (TREE_ORDER.length - 1 - depth)) & 1) === 0)
    assert.equal(inside.reduce((sum, item) => sum + MINERALS[item].value, 0), 156)
  }
})
