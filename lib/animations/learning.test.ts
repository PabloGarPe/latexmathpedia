import assert from "node:assert/strict"
import { test } from "node:test"
import { BEST, BEST_LINE, CURVE, descend, DOTS, fateOf, height, learn, miss, slope } from "./learning.ts"

test("la pendiente es la derivada y el mejor sitio está en el valle hondo", () => {
  for (let x = 0; x <= 10; x += 0.37) assert.ok(Math.abs(slope(x) - (height(x + 1e-5) - height(x - 1e-5)) / 2e-5) < 1e-6)
  const lowest = Array.from({ length: 1001 }, (_, i) => i / 100).reduce((a, b) => (height(b) < height(a) ? b : a))
  assert.ok(Math.abs(lowest - BEST) < 0.1)
})
test("cada paso acaba como dice el texto", () => {
  assert.equal(fateOf(descend(9.5, 0.3)), "bien")
  assert.equal(fateOf(descend(9.5, 0.02)), "corto")
  assert.equal(fateOf(descend(0.6, 0.15)), "valle")
  assert.equal(fateOf(descend(9.5, 0.9)), "salta")
})
test("la recta aprende hasta la de mínimos cuadrados y se dispara con pasos largos", () => {
  assert.ok(Math.abs(DOTS.reduce((sum, { x }) => sum + x, 0)) < 1e-9)
  const last = learn(0.1, 60).at(-1)!
  last.forEach((value, i) => assert.ok(Math.abs(value - BEST_LINE[i]) < 1e-3))
  const errors = learn(0.1, 30).map(miss)
  errors.slice(1).forEach((value, i) => assert.ok(value <= errors[i]))
  assert.ok(miss(learn(1.05 / CURVE, 30).at(-1)!) > miss(learn(0.1, 0)[0]))
  assert.ok(miss([BEST_LINE[0] + 0.1, BEST_LINE[1]]) > miss(BEST_LINE))
})
