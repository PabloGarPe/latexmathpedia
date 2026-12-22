import assert from "node:assert/strict"
import { test } from "node:test"
import { clipLine, H_MIN, SECANT_FUNCTIONS, secantSlope } from "./secant.ts"

test("la pendiente de la secante se acerca a la derivada escrita a mano", () => {
  for (const { f, derivative } of SECANT_FUNCTIONS) {
    for (const a of [-2, -0.5, 0, 1, 2.3]) {
      assert.ok(Math.abs(secantSlope(f, a, 1e-6) - derivative(a)) < 1e-5)
      assert.ok(Math.abs(secantSlope(f, a, H_MIN) - derivative(a)) < 0.03)
    }
  }
})

test("la recta se corta en el borde de la ventana y pasa por el punto", () => {
  assert.deepEqual(clipLine(1, 0.5, 2, [-3, 4], [-1.5, 6]), [[0, -1.5], [3.75, 6]])
  assert.deepEqual(clipLine(1, 0.5, 0, [-3, 4], [-1.5, 6]), [[-3, 0.5], [4, 0.5]])
  assert.deepEqual(clipLine(0, 0, -1, [-2, 2], [-5, 5]), [[-2, 2], [2, -2]])
})
