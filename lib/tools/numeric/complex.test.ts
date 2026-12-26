// Pruebas de los números complejos: identidades algebraicas y valores conocidos.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { add, argument, C, clean, conjugate, div, fromPolar, modulus, mul, parseComplex, piMultiple, power, roots, sub, type Complex } from "./complex.ts"

const near = (a: Complex, b: Complex, tol = 1e-9) => assert.ok(Math.hypot(a.re - b.re, a.im - b.im) < tol, `${a.re}+${a.im}i ≠ ${b.re}+${b.im}i`)
const parse = (text: string) => {
  const result = parseComplex(text)
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}

suite("lectura", () => {
  test("formas habituales", () => {
    assert.deepEqual(parse("3+4i"), C(3, 4))
    assert.deepEqual(parse("-2i"), C(0, -2))
    assert.deepEqual(parse("i"), C(0, 1))
    assert.deepEqual(parse("-i"), C(0, -1))
    assert.deepEqual(parse("1/2 - 3i"), C(0.5, -3))
    assert.deepEqual(parse("2,5"), C(2.5, 0))
    assert.deepEqual(parse("4j+1"), C(1, 4))
    assert.deepEqual(parse("1e-3+2e2i"), C(0.001, 200))
    assert.deepEqual(parse("1+2+i+i"), C(3, 2))
    assert.deepEqual(parse("1/2i"), C(0, 0.5))
  })
  test("rechaza lo que no es un complejo", () => {
    for (const bad of ["", "3+", "++2", "abc", "3+4x", "1/0+i"]) assert.equal(parseComplex(bad).ok, false, bad)
  })
})

suite("álgebra", () => {
  test("valores conocidos", () => {
    assert.deepEqual(mul(C(1, 2), C(3, 4)), C(-5, 10))
    assert.deepEqual(add(C(1, 2), C(3, 4)), C(4, 6))
    assert.deepEqual(sub(C(1, 2), C(3, 4)), C(-2, -2))
    near(div(C(1, 2), C(3, 4))!, C(0.44, 0.08))
    assert.equal(div(C(1), C(0)), null)
    assert.equal(modulus(C(3, 4)), 5)
    assert.deepEqual(power(C(0, 1), 2), C(-1, 0))
    assert.deepEqual(power(C(1, 1), 8), C(16, 0))
  })
  test("identidades en una batería de complejos", () => {
    const samples = [C(3, 4), C(-1, 2), C(0.5, -0.25), C(-2, -3), C(0, 5), C(7, 0)]
    for (const z of samples)
      for (const w of samples) {
        near(div(mul(z, w), w)!, z)
        assert.ok(Math.abs(modulus(mul(z, w)) - modulus(z) * modulus(w)) < 1e-9)
        near(conjugate(mul(z, w)), mul(conjugate(z), conjugate(w)))
        near(mul(z, conjugate(z)), C(modulus(z) ** 2, 0))
      }
  })
  test("De Moivre: zⁿ con módulo rⁿ y argumento nθ", () => {
    for (const z of [C(1, 1), C(-2, 1), C(0.5, -1.5)])
      for (let n = -6; n <= 9; n++) {
        const direct = power(z, n)!
        const polar = fromPolar(Math.pow(modulus(z), n), n * argument(z))
        near(direct, polar, 1e-7 * Math.max(1, modulus(polar)))
      }
  })
  test("raíces n-ésimas: n distintas que elevadas a n dan z y suman cero", () => {
    for (const z of [C(8, 0), C(-1, 0), C(1, 1), C(0, -27)])
      for (let n = 1; n <= 12; n++) {
        const list = roots(z, n)!
        assert.equal(list.length, n)
        for (const root of list) near(power(root, n)!, z, 1e-8 * Math.max(1, modulus(z)))
        if (n > 1) near(list.reduce(add), C(0), 1e-8 * Math.max(1, modulus(z)))
      }
    assert.deepEqual(roots(C(0), 5), [C(0)])
  })
  test("raíces cúbicas de la unidad", () => {
    const list = roots(C(1), 3)!.map(clean)
    near(list[0], C(1))
    near(list[1], C(-0.5, Math.sqrt(3) / 2))
    near(list[2], C(-0.5, -Math.sqrt(3) / 2))
  })
})

suite("ayudas", () => {
  test("piMultiple reconoce los ángulos notables", () => {
    assert.deepEqual(piMultiple(Math.PI / 3), { p: 1, q: 3 })
    assert.deepEqual(piMultiple(-3 * Math.PI / 4), { p: -3, q: 4 })
    assert.deepEqual(piMultiple(Math.PI), { p: 1, q: 1 })
    assert.deepEqual(piMultiple(2 * Math.PI / 4), { p: 1, q: 2 })
    assert.equal(piMultiple(1), null)
  })
  test("clean quita el ruido", () => {
    assert.deepEqual(clean(C(1e-16, 2.0000000000000004)), C(0, 2))
  })
})
