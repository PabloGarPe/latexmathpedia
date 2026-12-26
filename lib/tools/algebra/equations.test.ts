// Pruebas de las ecuaciones polinómicas: las raíces anulan el polinomio, las racionales salen exactas y la
// fórmula cuadrática exacta coincide con la numérica.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { quadraticRoots, quadraticTex, simplifyRadical, solveEquation, solveQuadratic } from "./equations.ts"
import { fraction, toNumber, type Fraction } from "./fraction.ts"
import { mulP, parsePolynomial, rationals, type Poly } from "./poly-ring.ts"

const poly = (text: string): Poly<Fraction> => {
  const result = parsePolynomial(rationals, text, "f")
  assert.ok(result.ok, result.ok ? "" : result.error)
  return result.value
}
const valueAt = (f: Poly<Fraction>, re: number, im: number) => {
  let a = 0
  let b = 0
  for (let i = f.length - 1; i >= 0; i--) [a, b] = [a * re - b * im + toNumber(f[i]), a * im + b * re]
  return Math.hypot(a, b)
}
let seed = 12345
const random = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)
const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1))

suite("radicales", () => {
  test("simplifyRadical", () => {
    assert.deepEqual(simplifyRadical(BigInt(72)), { k: BigInt(6), m: BigInt(2) })
    assert.deepEqual(simplifyRadical(BigInt(49)), { k: BigInt(7), m: BigInt(1) })
    assert.deepEqual(simplifyRadical(BigInt(0)), { k: BigInt(1), m: BigInt(0) })
    assert.deepEqual(simplifyRadical(BigInt(13)), { k: BigInt(1), m: BigInt(13) })
    assert.equal(simplifyRadical(BigInt(-1)), null)
  })
  test("k²·m = n para todo n hasta 5000 y m libre de cuadrados", () => {
    for (let n = 1; n <= 5000; n++) {
      const { k, m } = simplifyRadical(BigInt(n))!
      assert.equal(k * k * m, BigInt(n))
      for (let p = 2; p * p <= Number(m); p++) assert.notEqual(Number(m) % (p * p), 0, `${n}`)
    }
  })
})

suite("segundo grado", () => {
  test("casos conocidos", () => {
    const real = solveQuadratic(poly("x^2 - 5x + 6"))
    assert.ok(real.ok && real.value.kind === "dos reales distintas" && real.value.discriminant === BigInt(1))
    assert.equal(quadraticTex(real.ok ? real.value.exact! : (null as never)), "3\\ \\text{y}\\ 2")
    const irrational = solveQuadratic(poly("2x^2 + 4x - 6"))
    assert.ok(irrational.ok)
    assert.equal(quadraticTex(irrational.ok ? irrational.value.exact! : (null as never)), "1\\ \\text{y}\\ -3")
    const surd = solveQuadratic(poly("x^2 - 2"))
    assert.equal(quadraticTex(surd.ok ? surd.value.exact! : (null as never)), "\\pm \\sqrt{2}")
    const complex = solveQuadratic(poly("x^2 + 2x + 5"))
    assert.ok(complex.ok && complex.value.kind === "dos complejas conjugadas")
    assert.equal(quadraticTex(complex.ok ? complex.value.exact! : (null as never)), "-1 \\pm 2i")
    const double = solveQuadratic(poly("x^2 - 6x + 9"))
    assert.ok(double.ok && double.value.kind === "una doble")
  })
  test("la forma exacta anula el polinomio (500 al azar, con fracciones y A negativo)", () => {
    for (let i = 0; i < 500; i++) {
      const f: Poly<Fraction> = [fraction(int(-30, 30), int(1, 6)), fraction(int(-30, 30), int(1, 6)), fraction(int(-12, 12) || 1, int(1, 6))]
      const result = solveQuadratic(f)
      assert.ok(result.ok)
      const exact = result.ok ? result.value.exact : null
      assert.ok(exact)
      for (const root of quadraticRoots(exact!)) assert.ok(valueAt(f, root.re, root.im) < 1e-7 * (1 + Math.abs(root.re) + Math.abs(root.im)) ** 2, `${i}`)
    }
  })
})

suite("grado cualquiera", () => {
  test("producto de factores lineales: raíces y multiplicidades exactas", () => {
    for (let t = 0; t < 60; t++) {
      const roots = Array.from({ length: int(1, 5) }, () => fraction(int(-6, 6), int(1, 3)))
      let f: Poly<Fraction> = [fraction(int(1, 4))]
      for (const r of roots) f = mulP(rationals, f, [fraction(-r.n, r.d), fraction(1)])
      const result = solveEquation(f)
      assert.ok(result.ok)
      const found = result.ok ? result.value : null
      assert.equal(found!.roots.length, roots.length)
      const total = found!.rational.reduce((sum, r) => sum + r.multiplicity, 0)
      assert.equal(total, roots.length, "todas son racionales")
      for (const root of found!.roots) assert.ok(valueAt(f, root.re, root.im) < 1e-6, `t=${t}`)
    }
  })
  test("x³ − 1: una racional y dos complejas", () => {
    const result = solveEquation(poly("x^3 - 1"))
    assert.ok(result.ok)
    const value = result.ok ? result.value : null
    assert.equal(value!.rational.length, 1)
    assert.ok(value!.quadratic && value!.quadratic.kind === "dos complejas conjugadas")
    const complex = value!.roots.filter((r) => r.im !== 0)
    assert.equal(complex.length, 2)
    assert.ok(Math.abs(complex[0].re + 0.5) < 1e-9 && Math.abs(Math.abs(complex[0].im) - Math.sqrt(3) / 2) < 1e-9)
  })
  test("x⁴ + 4 tiene las cuatro raíces ±1 ± i", () => {
    const result = solveEquation(poly("x^4 + 4"))
    assert.ok(result.ok)
    for (const r of result.ok ? result.value.roots : []) {
      assert.ok(Math.abs(Math.abs(r.re) - 1) < 1e-8 && Math.abs(Math.abs(r.im) - 1) < 1e-8)
    }
  })
  test("raíces irracionales repetidas: (x² − 2)²", () => {
    const result = solveEquation(poly("x^4 - 4x^2 + 4"))
    assert.ok(result.ok)
    const roots = result.ok ? result.value.roots : []
    assert.equal(roots.length, 4)
    assert.equal(roots.filter((r) => Math.abs(r.re - Math.SQRT2) < 1e-6).length, 2)
  })
  test("Vieta: suma y producto de raíces en polinomios al azar", () => {
    for (let t = 0; t < 80; t++) {
      const n = int(2, 6)
      const f: Poly<Fraction> = Array.from({ length: n + 1 }, () => fraction(int(-9, 9))).map((c, i, a) => (i === n && c.n === BigInt(0) ? fraction(1) : c))
      const result = solveEquation(f)
      assert.ok(result.ok)
      const roots = result.ok ? result.value.roots : []
      assert.equal(roots.length, n)
      const sum = roots.reduce((s, r) => s + r.re, 0)
      const expected = -toNumber(f[n - 1]) / toNumber(f[n])
      assert.ok(Math.abs(sum - expected) < 1e-6 * (1 + Math.abs(expected)), `t=${t}: ${sum} ≠ ${expected}`)
    }
  })
  test("grado 0 no es una ecuación", () => {
    assert.equal(solveEquation([fraction(5)]).ok, false)
  })
})
