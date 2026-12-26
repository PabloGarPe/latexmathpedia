// Pruebas de las fracciones simples: la suma de las partes vuelve a ser P/Q y la primitiva deriva en P/Q.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { antiderivativeAt, decompose, decompositionTex, integralTex, valueAt, type PartialFractions } from "./partial-fractions.ts"
import { fraction, type Fraction } from "./fraction.ts"
import { mulP, parsePolynomial, rationals, type Poly } from "./poly-ring.ts"

const poly = (text: string): Poly<Fraction> => {
  const r = parsePolynomial(rationals, text, "f")
  assert.ok(r.ok, r.ok ? "" : r.error)
  return r.value
}
const run = (n: string, d: string): PartialFractions => {
  const r = decompose(poly(n), poly(d))
  assert.ok(r.ok, r.ok ? "" : r.error)
  return r.ok ? r.value : (null as never)
}
const num = (f: Fraction) => Number(f.n) / Number(f.d)
const evalPoly = (p: Poly<Fraction>, x: number) => p.reduceRight((a, c) => a * x + num(c), 0)

let seed = 99
const random = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)
const int = (a: number, b: number) => a + Math.floor(random() * (b - a + 1))

suite("casos conocidos", () => {
  test("1/(x²−1) = ½/(x−1) − ½/(x+1)", () => {
    const d = run("1", "x^2 - 1")
    const byRoot = (r: number) => d.linear.find((t) => num(t.root) === r)!
    assert.deepEqual(byRoot(1).coefficient, fraction(1, 2))
    assert.deepEqual(byRoot(-1).coefficient, fraction(-1, 2))
  })
  test("(2x+3)/((x−1)²(x+2)) con raíz doble", () => {
    const d = run("2x + 3", "x^3 - 3x + 2")
    assert.equal(d.linear.length, 3)
    assert.equal(d.linear.filter((t) => num(t.root) === 1).length, 2)
  })
  test("división previa: (x³+1)/(x²−1)", () => {
    const d = run("x^3 + 1", "x^2 - 1")
    assert.equal(d.quotient.length, 2, "cociente x")
    assert.deepEqual(d.quotient[1], fraction(1))
  })
  test("cuadrático irreducible: 1/(x(x²+1)) = 1/x − x/(x²+1)", () => {
    const d = run("1", "x^3 + x")
    assert.ok(d.quadratic)
    assert.deepEqual(d.quadratic!.b, fraction(-1))
    assert.deepEqual(d.quadratic!.c, fraction(0))
    assert.deepEqual(d.linear[0].coefficient, fraction(1))
  })
  test("denominador con factor de grado ≥ 3 sin raíces racionales: error claro", () => {
    assert.equal(decompose(poly("1"), poly("x^3 - 2")).ok, false)
    assert.equal(decompose(poly("1"), poly("x^4 + 1")).ok, false)
  })
  test("denominador constante: error", () => assert.equal(decompose(poly("x"), poly("3")).ok, false))
})

suite("propiedades al azar", () => {
  function randomCase() {
    let D: Poly<Fraction> = [fraction(int(1, 3))]
    const roots = new Set<number>()
    for (let i = 0; i < int(1, 3); i++) roots.add(int(-4, 4))
    for (const r of roots) for (let m = 0; m < int(1, 2); m++) D = mulP(rationals, D, [fraction(-r), fraction(1)])
    if (random() < 0.5) D = mulP(rationals, D, [fraction(int(1, 5), int(1, 2)), fraction(int(-3, 3)), fraction(int(1, 3))].map((c, i) => (i === 1 ? c : c)) as Poly<Fraction>)
    const N: Poly<Fraction> = Array.from({ length: int(1, D.length + 2) }, () => fraction(int(-6, 6), int(1, 3)))
    return { N, D }
  }
  test("la suma de las partes es P/Q en 150 casos (puntos lejos de las raíces)", () => {
    let checked = 0
    for (let t = 0; t < 150; t++) {
      const { N, D } = randomCase()
      const r = decompose(N, D)
      if (!r.ok) continue
      checked++
      for (const x of [0.37, 1.71, -2.53, 5.29, -6.13]) {
        const direct = evalPoly(N, x) / evalPoly(D, x)
        if (!Number.isFinite(direct) || Math.abs(evalPoly(D, x)) < 1e-3) continue
        assert.ok(Math.abs(valueAt(r.value, x) - direct) < 1e-7 * (1 + Math.abs(direct)), `t=${t} x=${x}`)
      }
    }
    assert.ok(checked > 100, `solo ${checked} casos válidos`)
  })
  test("la derivada de la primitiva es P/Q (diferencias centradas)", () => {
    let checked = 0
    for (let t = 0; t < 150; t++) {
      const { N, D } = randomCase()
      const r = decompose(N, D)
      if (!r.ok) continue
      for (const x of [0.37, 1.71, 5.29]) {
        if (Math.abs(evalPoly(D, x)) < 1e-2) continue
        const h = 1e-5
        const slope: number = (antiderivativeAt(r.value, x + h) - antiderivativeAt(r.value, x - h)) / (2 * h)
        const direct = evalPoly(N, x) / evalPoly(D, x)
        // Si x está cerca de una raíz, la diferencia centrada cruza la singularidad: se salta.
        if (r.value.linear.some((l) => Math.abs(x - num(l.root)) < 0.05)) continue
        assert.ok(Math.abs(slope - direct) < 1e-4 * (1 + Math.abs(direct)), `t=${t} x=${x}: ${slope} ≠ ${direct}`)
        checked++
      }
    }
    assert.ok(checked > 100)
  })
})

suite("TeX", () => {
  test("decompositionTex", () => {
    const tex = decompositionTex(run("1", "x^2 - 1"))
    assert.ok(tex.includes("\\frac{\\frac{1}{2}}{(x-1)}") && tex.includes("\\frac{\\frac{1}{2}}{(x+1)}"), tex)
  })
  test("integralTex acaba en +C y no queda vacío", () => {
    assert.ok(integralTex(run("1", "x^3 + x")).endsWith("+C"))
    assert.ok(integralTex(run("3x + 1", "x^2 + 2x + 5")).includes("\\arctan"))
    assert.ok(integralTex(run("1", "x^2 - 2")).includes("\\ln"))
  })
})
