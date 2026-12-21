import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { fraction, toNumber, type Fraction } from "../algebra/fraction.ts"
import * as m from "./metric.ts"

const matrix = (rows: number[][]) => rows.map((row) => row.map((x) => fraction(x)))
const grid = Array.from({ length: 49 }, (_, i): m.Point => [fraction((i % 7) - 3), fraction(Math.floor(i / 7) - 3)])
const O: m.Point = [fraction(0), fraction(0)]

suite("axiomas de una métrica", () => {
  test("la discreta y las del plano lo son", () => {
    assert.ok(m.checkMetric(matrix([[0, 1, 1], [1, 0, 1], [1, 1, 0]])).holds)
    const some = grid.filter((_, i) => i % 4 === 0)
    for (const metric of ["suma", "maximo", "discreta"] as const) assert.ok(m.checkMetric(some.map((p) => some.map((q) => m.comparable(metric, p, q)))).holds, metric)
  })
  test("el cuadrado de la distancia usual no cumple la triangular", () => {
    const line: m.Point[] = [0, 1, 2].map((x) => [fraction(x), fraction(0)])
    const check = m.checkMetric(line.map((p) => line.map((q) => m.comparable("usual", p, q))))
    assert.deepEqual(check.triangle, [0, 1, 2])
    assert.equal(check.triangleFailures, 2)
    assert.equal(check.symmetry, null)
  })
  test("PA 6: max{1, |x − y|} falla D.2 porque d(x, x) = 1", () => {
    const d = [0, 1, 3].map((x) => [0, 1, 3].map((y) => fraction(Math.max(1, Math.abs(x - y)))))
    assert.deepEqual(m.checkMetric(d).identity, [0, 0])
  })
  test("cada axioma por separado", () => {
    assert.deepEqual(m.checkMetric(matrix([[0, -1], [-1, 0]])).negative, [0, 1])
    assert.deepEqual(m.checkMetric(matrix([[0, 0], [0, 0]])).identity, [0, 1])
    assert.deepEqual(m.checkMetric(matrix([[0, 1], [2, 0]])).symmetry, [0, 1])
  })
})

suite("bolas del plano", () => {
  test("contra la fórmula en coma flotante, en una malla de enteros", () => {
    const formula: Record<m.PlaneMetric, (x: number, y: number) => number> = {
      usual: (x, y) => Math.hypot(x, y),
      suma: (x, y) => Math.abs(x) + Math.abs(y),
      maximo: (x, y) => Math.max(Math.abs(x), Math.abs(y)),
      discreta: (x, y) => (x === 0 && y === 0 ? 0 : 1),
    }
    for (const { id } of m.PLANE_METRICS) for (const p of grid) for (const radius of [1, 2, 3]) {
      const d = formula[id](toNumber(p[0]), toNumber(p[1]))
      const expected = Math.abs(d - radius) < 1e-12 ? "sphere" : d < radius ? "ball" : "outside"
      assert.equal(m.planePosition(id, O, p, fraction(radius)), expected)
      assert.ok(Math.abs(m.realDistance(id, m.comparable(id, O, p)) - d) < 1e-12)
    }
  })
  test("(3, 4) está en la esfera usual de radio 5, y la discreta de radio 1 es {x}", () => {
    const p: m.Point = [fraction(3), fraction(4)]
    assert.equal(m.planePosition("usual", O, p, fraction(5)), "sphere")
    assert.equal(m.planePosition("discreta", O, p, fraction(1)), "sphere")
    assert.equal(m.planePosition("discreta", O, O, fraction(1)), "ball")
  })
  test("distancia a un conjunto y diámetro", () => {
    const set: m.Point[] = [[1, 1], [4, 0], [0, 3]].map(([x, y]) => [fraction(x), fraction(y)])
    const text = (x: Fraction) => toNumber(x)
    assert.equal(text(m.distanceToSet("suma", O, set).value), 2)
    assert.equal(text(m.distanceToSet("maximo", O, set).value), 1)
    assert.deepEqual([text(m.diameter("suma", set).value), m.diameter("suma", set).pair], [7, [1, 2]])
    assert.equal(text(m.diameter("usual", set).value), 25)
    assert.equal(text(m.diameter("discreta", set.slice(0, 1)).value), 0)
  })
  test("lectura", () => {
    assert.equal(m.parsePlanePoints("(1, 2) (0,5; 3)").ok, true)
    for (const text of ["", "1 2", "(1)", "(1,2,3)", "(a, 1)"]) assert.equal(m.parsePlanePoints(text).ok, false, text)
  })
})
