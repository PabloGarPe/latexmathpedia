import assert from "node:assert/strict"
import { test } from "node:test"
import { BUG, CASES, COPIES, draw, FALSE_PROOF, halves, ORDERS, sameLook } from "./guides.ts"

test("cada función cumple o rompe justo lo que se dice", () => {
  const end = (key: keyof typeof CASES) => halves(CASES[key].f, 40).at(-1)!
  assert.ok(Math.abs(end("nada")[0] - Math.SQRT2) < 1e-9)
  assert.ok(Math.abs(end("continua")[0] - 1.3) < 1e-9)
  assert.equal(halves(CASES.signos.f, 5).length, 1)
  for (let x = 0; x <= 2; x += 0.001) { assert.ok(CASES.signos.f(x) > 0); assert.ok(Math.abs(CASES.continua.f(x)) > 0.1) }
})
test("la demostración falsa se rompe en el paso marcado", () => {
  FALSE_PROOF.forEach(({ sides: [left, right] }, i) => assert.equal(left === right, i < BUG))
})
test("las fórmulas se dibujan y copiar no depende de los espacios", () => {
  for (const { code } of [...ORDERS, ...COPIES]) assert.equal(draw(code).error, null, code)
  assert.ok(sameLook("\\frac{ x^2 + 1 }{2}", COPIES[0].code) && sameLook("\\frac{x^{2}+1}2", COPIES[0].code))
  assert.ok(!sameLook("\\frac{x^3+1}{2}", COPIES[0].code))
  assert.ok(draw("\\frac{1").error)
})
