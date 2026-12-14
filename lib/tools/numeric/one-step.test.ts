import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { compileTimeField } from "./expression.ts"
import { fixedPoint, implicitEuler, increments, solveOneStep, totalDerivatives } from "./one-step.ts"

const close = (actual: number, expected: number, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`)
const field = (text: string) => {
  const parsed = compileTimeField(text)
  assert.ok(parsed.ok, text)
  return parsed.value
}

describe("Euler implícito", () => {
  test("en y' = y da y_n/(1 − h) y en y' = −y, y_n/(1 + h)", () => {
    for (const [text, h, factor] of [["y", 0.5, 2], ["-y", 0.5, 1 / 1.5]] as const) {
      const f = field(text)
      const { nodes } = implicitEuler(f, { f: f.value, t0: 0, y0: 1, end: 2 * h }, 2)
      close(nodes[1].y, factor)
      close(nodes[2].y, factor ** 2)
      assert.ok(nodes[1].iterations! > 1)
    }
  })

  test("con hL > 1 el punto fijo diverge, pero el método sigue bien definido", () => {
    const f = field("-y")
    assert.equal(fixedPoint(f.value, 2, 1, 2).converged, false)
    const { nodes, finished } = implicitEuler(f, { f: f.value, t0: 0, y0: 1, end: 4 }, 2)
    assert.ok(finished)
    close(nodes[1].y, 1 / 3)
    assert.equal(nodes[1].iterations, null)
    close(nodes[1].contraction!, 2)
  })

  test("sin solución del paso se para", () => {
    // z = 1 + z² no tiene raíz real.
    const f = field("y^2")
    assert.equal(implicitEuler(f, { f: f.value, t0: 0, y0: 1, end: 2 }, 2).finished, false)
  })
})

describe("métodos de Taylor y de un paso", () => {
  const f = field("y - t^2 + 1")
  // Solución exacta: (t+1)² − e^t/2.
  const problem = { f: f.value, t0: 0, y0: 0.5, end: 2 }

  test("las derivadas totales son f' = f_t + f_y·f", () => {
    const [, d1] = totalDerivatives(field("t + y").node, 2)
    // f' = 1 + t + y
    const value = increments(field("t + y")).taylor2(1, 2, 0.1)
    close(value, 3 + 0.05 * 4)
    assert.ok(d1)
  })

  test("cada método alcanza su orden y φ(t, y, 0) = f", () => {
    const phi = increments(f)
    for (const [id, order] of [["euler", 1], ["modificado", 2], ["heun", 2], ["taylor2", 2], ["taylor3", 3]] as const) {
      close(phi[id](0.5, 1, 0), f.value(0.5, 1))
      const coarse = solveOneStep(phi[id], problem, 80)!
      const fine = solveOneStep(phi[id], problem, 160)!
      close(Math.log2(coarse.maxError / fine.maxError), order, 0.08)
      assert.ok(fine.localSum < coarse.localSum)
    }
    close(solveOneStep(phi.taylor3, problem, 160)!.end, 9 - Math.exp(2) / 2, 1e-5)
  })
})
