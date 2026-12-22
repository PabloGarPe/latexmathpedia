import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { factorFp } from "../algebra/poly-ring.ts"
import { codeOf, digitsOf, elementText, firstPrimitive, galoisField, irreducibles, isIrreducible, orderOfX } from "./gf.ts"

const phi = (n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((a) => {
  let [x, y] = [a, n]
  while (y) [x, y] = [y, x % y]
  return x === 1
}).length
const mobius = (n: number): number => {
  let sign = 1
  for (let p = 2; p <= n; p++) {
    if (n % p) continue
    n /= p
    if (n % p === 0) return 0
    sign = -sign
  }
  return sign
}

suite("cuerpos finitos", () => {
  test("los irreducibles son tantos como dice la fórmula de Gauss y los primitivos, φ(pⁿ − 1)/n", () => {
    for (const [p, n] of [[2, 1], [2, 2], [2, 3], [2, 4], [2, 5], [2, 6], [2, 8], [3, 2], [3, 3], [3, 4], [5, 2], [5, 3], [7, 2]]) {
      const list = irreducibles(p, n)
      const gauss = Array.from({ length: n }, (_, i) => i + 1).filter((d) => n % d === 0).reduce((t, d) => t + mobius(d) * p ** (n / d), 0) / n
      assert.equal(list.length, gauss, `${p}^${n}`)
      assert.equal(list.filter((f) => f.primitive).length, phi(p ** n - 1) / n, `${p}^${n}`)
    }
  })
  test("el test de Rabin coincide con la factorización por fuerza bruta", () => {
    for (const [p, n] of [[2, 6], [3, 4]]) {
      for (let low = 0; low < p ** n; low++) {
        const poly = [...Array.from({ length: n }, (_, i) => digitsOf(low, p)[i] ?? 0), 1]
        const brute = factorFp(poly, p)
        assert.ok(brute.ok)
        assert.equal(isIrreducible(poly, p), brute.value.factors.length === 1 && brute.value.factors[0].multiplicity === 1, poly.join())
      }
    }
  })
  test("ejemplos de los apuntes: x⁴+x³+x²+x+1 tiene orden 5, x⁴+x³+1 es primitivo y el del AES no", () => {
    assert.equal(orderOfX([1, 1, 1, 1, 1], 2), 5)
    assert.equal(orderOfX([1, 0, 0, 1, 1], 2), 15)
    assert.equal(orderOfX([1, 1, 0, 1, 1, 0, 0, 0, 1], 2), 51)
    assert.deepEqual(firstPrimitive(2, 3), [1, 1, 0, 1])
    assert.deepEqual(firstPrimitive(2, 4), [1, 1, 0, 0, 1])
  })
  test("𝔽₈: (x+1)(x²+1) = x² y (x+1)⁻¹ = x²+x", () => {
    const F = galoisField(2, 3)
    assert.equal(F.mul(0b011, 0b101), 0b100)
    assert.equal(F.add(0b011, 0b101), 0b110)
    assert.equal(F.div(1, 0b011), 0b110)
    assert.equal(elementText(0b110, 2, "x"), "x² + x")
  })
  test("axiomas de cuerpo en 𝔽₉, 𝔽₁₆, 𝔽₂₅ y 𝔽₇", () => {
    for (const [p, n] of [[3, 2], [2, 4], [5, 2], [7, 1]]) {
      const F = galoisField(p, n)
      for (let a = 0; a < F.q; a++) {
        assert.equal(F.add(a, F.neg(a)), 0)
        if (a) assert.equal(F.mul(a, F.div(1, a)), 1)
        for (let b = 0; b < F.q; b++) {
          assert.equal(F.sub(F.add(a, b), b), a)
          const c = (a * 7 + b * 3 + 1) % F.q
          assert.equal(F.mul(a, F.add(b, c)), F.add(F.mul(a, b), F.mul(a, c)))
        }
      }
      assert.equal(new Set(F.exp).size, F.q - 1)
    }
    assert.equal(codeOf(digitsOf(77, 3), 3), 77)
  })
})
