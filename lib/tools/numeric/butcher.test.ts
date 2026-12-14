import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { aStability, amplificationRK, collocation, kind, order, orderConditions, parseNodes, parseTableau, PRESETS, rungeKuttaStep, satisfiesRowSum, solveRungeKutta, stabilityFunction, type Tableau } from "./butcher.ts"
import { compileTimeField } from "./expression.ts"
import { realLimit, realStabilityLimit } from "./multistep.ts"

const close = (actual: number, expected: number, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`)
const all = (actual: number[], expected: number[]) => {
  assert.equal(actual.length, expected.length, `${actual} ≠ ${expected}`)
  actual.forEach((value, i) => close(value, expected[i]))
}
const table = (id: string): Tableau => {
  const parsed = parseTableau(PRESETS.find((item) => item.id === id)!.text)
  assert.ok(parsed.ok, id)
  return parsed.value
}
const field = (text: string) => {
  const parsed = compileTimeField(text)
  assert.ok(parsed.ok, text)
  return parsed.value
}

describe("tablas de Butcher", () => {
  test("lee fracciones, raíces, coma decimal y filas sin los ceros finales", () => {
    const parsed = parseTableau("0 |\n0,5 | 1/2\n-----\n| 0 1")
    assert.ok(parsed.ok)
    assert.deepEqual(parsed.value, { c: [0, 0.5], a: [[0, 0], [0.5, 0]], b: [0, 1] })
    for (const wrong of ["", "0 | 0", "0 | 0\n| 1 0", "0 | x\n| 1", "0 1 | 0\n| 1"]) assert.equal(parseTableau(wrong).ok, false, wrong)
  })

  test("tipo, orden y suma de filas de los métodos de los apuntes", () => {
    const expected: [string, string, number, boolean][] = [
      ["euler", "explícito", 1, true],
      ["modificado", "explícito", 2, true],
      ["heun", "explícito", 2, true],
      ["rk4", "explícito", 4, true],
      ["implicito", "diagonalmente implícito", 1, true],
      ["gauss1", "diagonalmente implícito", 2, true],
      ["gauss2", "implícito", 4, true],
      ["trapecio", "diagonalmente implícito", 2, true],
      ["lobatto3c", "implícito", 2, true],
      ["sinfilas", "explícito", 2, false],
    ]
    for (const [id, type, p, rows] of expected) {
      const t = table(id)
      assert.equal(kind(t), type, id)
      assert.equal(order(t), p, id)
      assert.equal(satisfiesRowSum(t), rows, id)
    }
    assert.equal(orderConditions(table("rk4")).every((item) => item.holds), true)
  })

  test("R(z) del ejemplo Lobatto IIIC: 1/(1 − z + z²/2)", () => {
    const r = stabilityFunction(table("lobatto3c"))
    all(r.p, [1])
    all(r.q, [1, -1, 0.5])
    const stability = aStability(r)
    assert.ok(stability.a && stability.l)
  })

  test("A-estabilidad e intervalo real", () => {
    for (const [id, a, l] of [["implicito", true, true], ["trapecio", true, false], ["gauss1", true, false], ["gauss2", true, false], ["rk4", false, false], ["heun", false, false]] as const) {
      const result = aStability(stabilityFunction(table(id)))
      assert.equal(result.a, a, id)
      assert.equal(result.l, l, id)
    }
    const r = stabilityFunction(table("rk4"))
    all(r.p, [1, 1, 0.5, 1 / 6, 1 / 24])
    close(realLimit((z) => amplificationRK(r, z) <= 1 + 1e-9)!, realStabilityLimit("rk4")!, 1e-7)
  })

  test("la colocación en los nodos de Gauss reconstruye la tabla", () => {
    const nodes = parseNodes("1/2-sqrt(3)/6 1/2+sqrt(3)/6")
    assert.ok(nodes.ok)
    const built = collocation(nodes.value)!
    const reference = table("gauss2")
    all(built.b, reference.b)
    built.a.forEach((row, i) => all(row, reference.a[i]))
    const three = collocation([0.5 - Math.sqrt(15) / 10, 0.5, 0.5 + Math.sqrt(15) / 10])!
    all(three.b, [5 / 18, 4 / 9, 5 / 18])
    assert.equal(order(three), 4)
    assert.equal(parseNodes("0 0").ok, false)
  })

  test("pasos de los ejemplos: 200/221, 19/21 y h²/4 sin la suma de filas", () => {
    close(rungeKuttaStep(table("lobatto3c"), field("-y"), 0, 1, 0.1)!.next, 200 / 221)
    close(rungeKuttaStep(table("gauss1"), field("-y"), 0, 1, 0.1)!.next, 19 / 21)
    close(rungeKuttaStep(table("sinfilas"), field("t"), 0, 0, 0.2)!.next, 0.01)
  })

  test("cada método converge con su orden en una ecuación no lineal", () => {
    // y' = y − y², y(0) = 0,2.
    const f = field("y - y^2")
    const problem = { f: f.value, t0: 0, y0: 0.2, end: 2 }
    for (const id of ["heun", "gauss1", "lobatto3c", "rk4", "gauss2"]) {
      const coarse = solveRungeKutta(table(id), f, problem, 10)!
      const fine = solveRungeKutta(table(id), f, problem, 20)!
      close(Math.log2(coarse.maxError / fine.maxError), order(table(id)), 0.15)
    }
  })
})
