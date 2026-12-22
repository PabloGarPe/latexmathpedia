import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { compileField } from "../numeric/expression.ts"
import { checkFirstIntegral, independent, levelsAt } from "./first-integral.ts"

const f = (text: string) => {
  const r = compileField(text)
  assert.ok(r.ok, text)
  return r.value
}
const window = { x: [-2, 2] as [number, number], y: [-2, 2] as [number, number] }

suite("integrales primeras", () => {
  test("oscilador armónico: x² + y² es integral de (y, −x)", () => {
    const r = checkFirstIntegral(f("x^2 + y^2"), f("y"), f("-x"), window, [{ x: 1, y: 0 }])
    assert.equal(r.verdict, "yes")
    assert.ok(r.symbolicZero)
    assert.ok(r.drift < 1e-5)
  })
  test("péndulo: H = y²/2 − cos x es integral de (y, −sin x)", () => {
    assert.equal(checkFirstIntegral(f("y^2/2 - cos(x)"), f("y"), f("-sin(x)"), window).verdict, "yes")
  })
  test("Lotka–Volterra: H = x − ln x + y − ln y para x′ = x(1 − y), y′ = y(x − 1)", () => {
    const w = { x: [0.2, 3] as [number, number], y: [0.2, 3] as [number, number] }
    assert.equal(checkFirstIntegral(f("x - ln(x) + y - ln(y)"), f("x(1 - y)"), f("y(x - 1)"), w, [{ x: 2, y: 1 }]).verdict, "yes")
  })
  test("no es integral: H = x + y en (y, −x)", () => {
    const r = checkFirstIntegral(f("x + y"), f("y"), f("-x"), window)
    assert.equal(r.verdict, "no")
    assert.ok(!r.symbolicZero)
  })
  test("la energía decae en un sistema con rozamiento", () => {
    assert.equal(checkFirstIntegral(f("x^2 + y^2"), f("y"), f("-x - y"), window, [{ x: 1, y: 0 }]).verdict, "no")
  })
  test("independencia funcional", () => {
    assert.equal(independent(f("x^2 + y^2"), f("x"), window).verdict, "yes")
    assert.equal(independent(f("x^2 + y^2"), f("(x^2 + y^2)^2"), window).verdict, "no")
  })
  test("niveles", () => {
    assert.deepEqual(levelsAt(f("x^2 + y^2"), [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 2, y: 0 }]), [1, 4])
  })
})
