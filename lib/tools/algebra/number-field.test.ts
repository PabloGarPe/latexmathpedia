import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { equals, fraction, fractionText, ZERO, type Fraction } from "./fraction.ts"
import { analyse, characteristicPolynomial, invert, minimalPolynomial, mulMod, reduce } from "./number-field.ts"
import { divmodP, rationals, trimP, type Poly } from "./poly-ring.ts"

const P = (...c: number[]): Poly<Fraction> => c.map((x) => fraction(x))
const text = (p: Fraction[]) => p.map(fractionText).join(",")

suite("ℚ[X]/(f) y cuerpos de números", () => {
  const f = P(-2, 0, 1) // x² − 2
  test("ℚ(√2): traza, norma, mínimo e inverso", () => {
    const a = analyse(P(1, 1), f) // 1 + √2
    assert.equal(fractionText(a.trace), "2")
    assert.equal(fractionText(a.norm), "-1")
    assert.equal(text(a.minimal), "-1,-2,1")
    assert.ok(a.isField)
    assert.ok(a.inverse.exists)
    if (a.inverse.exists) assert.equal(text(a.inverse.inverse), "-1,1")
  })
  test("un racional tiene mínimo de grado 1", () => {
    assert.equal(text(minimalPolynomial(P(3), f)), "-3,1")
  })
  test("anillo con divisores de cero: x² − 1", () => {
    const g = P(-1, 0, 1)
    const r = invert(P(-1, 1), g)
    assert.ok(!r.exists)
    assert.equal(text(r.gcd), "-1,1")
    assert.ok(!analyse(P(0, 1), g).isField)
    // (x − 1)(x + 1) = 0
    assert.equal(mulMod(P(-1, 1), P(1, 1), g).length, 0)
  })
  test("Cayley-Hamilton, mínimo | característico y norma = ±c₀ en cuerpos de grado 3", () => {
    let seed = 13
    const rnd = (k: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % k - Math.floor(k / 2)
    for (let t = 0; t < 40; t++) {
      const fl = P(rnd(9) || 1, rnd(9), rnd(9), 1)
      const alpha = reduce(P(rnd(7), rnd(7), rnd(7)), fl)
      const info = analyse(alpha, fl)
      const eval0 = (poly: Fraction[]) => poly.reduceRight((acc, c) => addConst(mulMod(acc, alpha, fl), c), [] as Fraction[])
      assert.equal(trimP(rationals, eval0(info.characteristic)).length, 0, "Cayley-Hamilton")
      assert.equal(trimP(rationals, eval0(info.minimal)).length, 0, "el mínimo anula a α")
      assert.equal(divmodP(rationals, info.characteristic, info.minimal).remainder.length, 0, "mínimo divide al característico")
      assert.ok(equals(info.trace, fraction(-info.characteristic[2].n, info.characteristic[2].d)))
      const c0 = info.characteristic[0]
      assert.ok(equals(info.norm, fraction(-c0.n, c0.d))) // (−1)³ c₀
      if (info.inverse.exists) assert.equal(text(mulMod(alpha, info.inverse.inverse, fl)), "1")
    }
  })
  test("polinomio característico de una matriz conocida", () => {
    assert.equal(text(characteristicPolynomial([[fraction(2), fraction(1)], [fraction(1), fraction(2)]])), "3,-4,1")
  })
})

function addConst(p: Fraction[], c: Fraction): Fraction[] {
  const out = [...p]
  out[0] = out[0] ? { n: out[0].n * c.d + c.n * out[0].d, d: out[0].d * c.d } : c
  return trimP(rationals, out)
}
