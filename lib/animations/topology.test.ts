import { test } from "node:test"
import assert from "node:assert/strict"
import { interval, isOpen, union, EMPTY, type LineTopology } from "../tools/topology/real-line.ts"
import { seededRandom } from "../random.ts"
import {
  bend, covers, fewest, FAMILY, firstCovering, gaps, isContinuous, isOpenIn, jump, light, METRICS, MOVED_POINT, patchPieces, preimage, project, randomCovering,
  repeats, SMOOTH, SOURCES, surface, type Interval, type Piece, type Run, type SurfaceId, type Vec,
} from "./topology.ts"

const close = (a: number, b: number, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ≠ ${b}`)
const closeAll = (a: number[], b: number[], tolerance?: number) => a.forEach((value, i) => close(value, b[i], tolerance))
const FUNCTIONS: Piece[][] = [SMOOTH, jump("derecha"), jump("izquierda"), MOVED_POINT]
const valueAt = (pieces: Piece[], x: number) => pieces.find(({ from, to, closedFrom, closedTo }) => (x > from || (x === from && closedFrom)) && (x < to || (x === to && closedTo)))!.f(x)

test("la preimagen contiene justo los puntos que caen en el intervalo", () => {
  const random = seededRandom(3)
  for (const pieces of FUNCTIONS)
    for (let i = 0; i < 60; i++) {
      const a = random() * 4 - 2.2
      const b = a + 0.1 + random() * 2
      const runs = preimage(pieces, a, b)
      const within = (x: number) => runs.some(({ low, high, closedLow, closedHigh }) => (x > low || (x === low && closedLow)) && (x < high || (x === high && closedHigh)))
      for (const x of [0, 1, ...Array.from({ length: 80 }, () => random() * 6 - 3)]) {
        const y = valueAt(pieces, x)
        if (Math.min(Math.abs(y - a), Math.abs(y - b)) > 1e-6) assert.equal(within(x), y > a && y < b, `x = ${x}`)
      }
    }
})

test("el salto deja un extremo dentro", () => {
  assert.deepEqual(preimage(jump("derecha"), 0.3, 0.8).map(({ low, closedLow, closedHigh }) => [low, closedLow, closedHigh]), [[0, true, false]])
  assert.deepEqual(preimage(jump("izquierda"), -0.8, -0.3).map(({ high, closedLow, closedHigh }) => [high, closedLow, closedHigh]), [[0, false, true]])
  assert.deepEqual(preimage(jump("derecha"), -0.3, 0.3), [])
  assert.equal(preimage(jump("derecha"), -1, 1).length, 1)
  assert.deepEqual(preimage(MOVED_POINT, 1.55, 1.7)[0], { low: 1, high: 1, closedLow: true, closedHigh: true })
  assert.equal(preimage(MOVED_POINT, 0.3, 0.7).length, 2)
})

test("ser abierto coincide con la herramienta de la recta real, y la continuidad con probar muchos intervalos", () => {
  const fraction = (x: number) => (Number.isFinite(x) ? { n: BigInt(Math.round(x * 1e6)), d: BigInt(1e6) } : null)
  const toSet = (runs: Run[]) => runs.reduce((set, { low, high, closedLow, closedHigh }) => union(set, interval(fraction(low), fraction(high), closedLow, closedHigh)), EMPTY)
  for (const pieces of FUNCTIONS)
    for (const { id } of SOURCES) {
      let always = true
      for (let a = -2; a < 2; a += 0.17)
        for (const size of [0.12, 0.5, 1.4]) {
          const runs = preimage(pieces, a, a + size)
          assert.equal(isOpenIn(id, runs), isOpen(toSet(runs), id as LineTopology))
          always &&= isOpenIn(id, runs)
        }
      assert.equal(isContinuous(pieces, id), always, id)
    }
  assert.deepEqual(SOURCES.map(({ id }) => isContinuous(jump("derecha"), id)), [false, true, false, true])
  assert.deepEqual(SOURCES.map(({ id }) => isContinuous(jump("izquierda"), id)), [false, false, true, true])
})

test("huecos de un recubrimiento de [0, 1]", () => {
  assert.deepEqual(gaps([]), [{ low: 0, high: 1 }])
  assert.deepEqual(gaps([{ low: -0.1, high: 0.5 }, { low: 0.5, high: 1.1 }]), [{ low: 0.5, high: 0.5 }])
  assert.deepEqual(gaps([{ low: 0, high: 1 }]), [{ low: 0, high: 0 }, { low: 1, high: 1 }])
  assert.deepEqual(gaps([{ low: 0.2, high: 0.4 }]), [{ low: 0, high: 0.2 }, { low: 0.4, high: 1 }])
  assert.ok(covers([{ low: -0.1, high: 0.6 }, { low: 0.5, high: 1.1 }]))
})

test("los recubrimientos al azar se tapan con 4 o 5, y con menos no se puede", () => {
  for (let seed = 1; seed <= 25; seed++) {
    const family = randomCovering(seed)
    const best = fewest(family)
    assert.equal(family.length, FAMILY)
    assert.ok(covers(best.map((i) => family[i])))
    // Búsqueda exhaustiva entre todas las subfamilias.
    let least = FAMILY
    for (let mask = 1; mask < 1 << FAMILY; mask++) {
      const chosen: Interval[] = family.filter((_, i) => (mask >> i) & 1)
      if (chosen.length < least && covers(chosen)) least = chosen.length
    }
    assert.equal(best.length, least)
    assert.ok(least === 4 || least === 5)
  }
})

test("(1/n, 2): el primero que tapa a x", () => {
  for (const x of [0.5, 0.3, 0.07, 1 / 3, 0.25]) {
    const n = firstCovering(x)
    assert.ok(1 / n < x && 1 / (n - 1) >= x - 1e-9)
  }
})

test("las superficies empiezan planas y acaban con los lados pegados", () => {
  const ids: SurfaceId[] = ["cilindro", "mobius", "toro"]
  for (const id of ids) {
    closeAll(surface(id, 0)(0.3, -0.2), [0.6, 0, -0.4])
    const glued = surface(id, 1)
    for (const v of [-0.4, 0, 0.3]) closeAll(glued(0.5, v), glued(-0.5, id === "mobius" ? -v : v))
    if (id === "toro") for (const u of [-0.4, 0, 0.3]) closeAll(glued(u, 0.5), glued(u, -0.5))
    // Los puntos que se repiten son el mismo punto de la superficie.
    for (const [u, v] of repeats(id, [0.42, 0.31])) closeAll(glued(u, v), glued(0.42, 0.31), 1e-8)
    // Sin saltos por el camino.
    for (let t = 0; t < 1; t += 0.01) closeAll(surface(id, t)(0.4, 0.3), surface(id, t + 0.01)(0.4, 0.3), 0.2)
  }
  const { along, toward } = bend(0.25, 1, 2 * Math.PI)
  closeAll([along, toward], [1, 0])
})

test("trozos de una mancha según lo que se pegue", () => {
  const count = (id: SurfaceId, at: Vec) => patchPieces(id, at, 0.15)
  for (const id of ["cilindro", "mobius", "toro"] as const) {
    assert.equal(count(id, [0, 0]), 1)
    assert.equal(count(id, [0.45, 0]), 2)
  }
  assert.equal(count("cilindro", [0, 0.45]), 1)
  assert.equal(count("toro", [0, 0.45]), 2)
  assert.equal(count("toro", [0.45, 0.45]), 4)
})

test("la vista conserva longitudes y la luz va de 0 a 1", () => {
  close(Math.hypot(...project([1, 2, 3], 0.7, 0.4)), Math.sqrt(14))
  closeAll(project([1, 5, 2], 0, 0), [1, 2, -5])
  const seen = light([[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => project(surface("cilindro", 1)(u / 5, v / 5), 0.3, 0.3)))
  assert.ok(seen >= 0 && seen <= 1)
})

test("las cuatro distancias", () => {
  assert.deepEqual(METRICS.map(({ distance }) => distance(3, -4)), [5, 7, 4, 1])
  assert.ok(METRICS.every(({ distance }) => distance(0, 0) === 0))
})
