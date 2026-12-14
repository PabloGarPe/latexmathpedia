import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { adaptiveEuler, eulerRun, localEstimator, maxError, orderTable, type EulerProblem } from "./euler-error.ts"
import { eigenvalues, exponential, maxStableStep, solveLinear, stiffnessRatio, type Matrix2 } from "./stiff.ts"

const close = (actual: number, expected: number, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`)
// y' = 1 + t², y(0) = 0 en [0, 1]: E(h) = h/2 − h²/6 (ejercicio de los apuntes).
const polynomial: EulerProblem = { f: (t) => 1 + t * t, t0: 0, y0: 0, end: 1 }
const root: EulerProblem = { f: (_t, y) => Math.sqrt(y), t0: 0, y0: 1, end: 1 }

describe("error del método de Euler", () => {
  test("el error máximo de y' = 1 + t² es h/2 − h²/6 y el orden tiende a 1", () => {
    for (const n of [4, 10, 25]) close(maxError(eulerRun(polynomial, n)!), 1 / (2 * n) - 1 / (6 * n * n))
    const table = orderTable(polynomial, 10)
    assert.equal(table.length, 5)
    close(table.at(-1)!.order!, 1, 0.02)
  })

  test("con y' = √y cada error local vale h²/4 y la suma, h/4", () => {
    const nodes = eulerRun(root, 8)!
    for (const node of nodes.slice(0, -1)) close(node.local!, 1 / 8 ** 2 / 4)
    close(orderTable(root, 8, 1)[0].localSum, 1 / 32)
  })

  test("el estimador es h²/2·y'' en primera aproximación", () => {
    const h = 1e-4
    close(localEstimator(root.f, 0, 1, h), (h * h) / 4, 1e-13)
  })

  test("una perturbación δ en cada paso deja el error −N·δ en y' = 1", () => {
    const nodes = eulerRun({ f: () => 1, t0: 0, y0: 0, end: 1 }, 100, 1e-3)!
    close(nodes.at(-1)!.error, -0.1)
  })
})

describe("Euler de paso variable", () => {
  const blowUp: EulerProblem = { f: (_t, y) => y * y, t0: 0, y0: 1, end: 0.9 }

  test("ningún paso aceptado supera la tolerancia y llega al final", () => {
    const run = adaptiveEuler(blowUp, { tol: 0.01, safety: 0.8, maxSteps: 2000 })
    assert.ok(run.finished)
    assert.equal(run.points.at(-1)!.x, 0.9)
    assert.ok(run.attempts.filter((item) => item.accepted).every((item) => item.estimate <= 0.01))
    assert.equal(run.accepted + run.rejected, run.attempts.length)
    assert.equal(run.evaluations, run.attempts.length + 1)
    // Los pasos se acortan al acercarse a la explosión en t = 1.
    assert.ok(run.attempts.at(-2)!.h < run.attempts[0].h / 5)
  })

  test("el paso inicial es √(TOL/|f₀|) y el máximo de pasos se respeta", () => {
    const run = adaptiveEuler(blowUp, { tol: 0.01, safety: 0.8, maxSteps: 3 })
    close(run.attempts[0].h, 0.1)
    assert.equal(run.accepted, 3)
    assert.ok(!run.finished && run.problem)
  })
})

describe("estabilidad en sistemas", () => {
  // El sistema del ejercicio de los apuntes: autovalores −4 y −1.
  const a: Matrix2 = [[-7, -3], [6, 2]]

  test("autovalores, cociente de rigidez y paso máximo de cada método", () => {
    const values = eigenvalues(a)
    assert.deepEqual(values.map((value) => value.re), [-4, -1])
    assert.equal(stiffnessRatio(values), 4)
    close(maxStableStep("euler", values), 0.5, 1e-6)
    close(maxStableStep("heun", values), 0.5, 1e-6)
    close(maxStableStep("rk4", values), 2.785293563405282 / 4, 1e-6)
    assert.equal(maxStableStep("am1", values), Infinity)
    assert.equal(maxStableStep("am2", values), Infinity)
  })

  test("Euler con N = 4 da (0,316406; −0,632813) en t = 1", () => {
    const end = solveLinear("euler", a, [1, -2], 0.25, 4)!.at(-1)!
    close(end[0], 81 / 256)
    close(end[1], -162 / 256)
  })

  test("la exponencial reproduce la solución exacta", () => {
    const m = exponential(a, 1)
    close(m[0][0] * 1 + m[0][1] * -2, Math.exp(-1), 1e-10)
    close(m[1][0] * 1 + m[1][1] * -2, -2 * Math.exp(-1), 1e-10)
  })

  test("un centro no es estable con Euler para ningún paso", () => {
    const center = eigenvalues([[0, 1], [-1, 0]])
    assert.equal(maxStableStep("euler", center), 0)
    assert.equal(maxStableStep("am2", center), Infinity)
  })
})
