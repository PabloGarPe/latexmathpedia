import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { analyze, parsePiece } from "./differentiability.ts"
import { cauchy, inverseDerivative, lagrange, parseFn } from "./mean-value.ts"
import { behaviour, cauchyN, epsilonN, extremes, limsupLiminf, monotony, parseSequence } from "./sequences.ts"

const seq = (text: string) => {
  const r = parseSequence(text)
  assert.ok(r.ok, text)
  return r.value
}
const fn = (text: string) => {
  const r = parseFn(text)
  assert.ok(r.ok, text)
  return r.value
}
const piece = (text: string) => {
  const r = parsePiece(text)
  assert.ok(r.ok, text)
  return r.value
}

suite("sucesiones", () => {
  test("carácter", () => {
    const b = behaviour(seq("(2n+1)/(n+3)"))
    assert.equal(b.kind, "convergente")
    assert.ok(b.kind === "convergente" && Math.abs(b.limit - 2) < 1e-4)
    assert.equal(behaviour(seq("n^2")).kind, "diverge a +∞")
    assert.equal(behaviour(seq("-n")).kind, "diverge a −∞")
    assert.equal(behaviour(seq("(-1)^n")).kind, "oscila")
    const e = behaviour(seq("(1+1/n)^n"))
    assert.ok(e.kind === "convergente" && Math.abs(e.limit - Math.E) < 1e-3)
  })
  test("ε–N: 1/n tiende a 0 y N = ⌊1/ε⌋ + 1", () => {
    assert.equal(epsilonN(seq("1/n"), 0, 0.01).n, 101)
    assert.equal(epsilonN(seq("1/n"), 0, 0.5).n, 3)
    assert.equal(epsilonN(seq("1/n"), 1, 0.01).n, null)
    // (2n+1)/(n+3) − 2 = −5/(n+3): |…| < ε ⇔ n > 5/ε − 3
    assert.equal(epsilonN(seq("(2n+1)/(n+3)"), 2, 0.1).n, 48)
  })
  test("monotonía y cotas", () => {
    assert.equal(monotony(seq("n/(n+1)")).kind, "estrictamente creciente")
    assert.equal(monotony(seq("1/n")).kind, "estrictamente decreciente")
    assert.equal(monotony(seq("(-1)^n/n")).kind, "no monótona")
    const e = extremes(seq("(-1)^n+1/n"))
    assert.equal(e.argMax, 2)
    assert.ok(Math.abs(e.max - 1.5) < 1e-12)
  })
  test("límites superior e inferior", () => {
    const { limsup, liminf } = limsupLiminf(seq("(-1)^n*(1+1/n)"))
    assert.ok(Math.abs(limsup - 1) < 1e-3 && Math.abs(liminf + 1) < 1e-3)
  })
  test("Cauchy", () => {
    const n = cauchyN(seq("1/n"), 0.01)
    assert.ok(n !== null && n >= 100 && n <= 101)
    assert.equal(cauchyN(seq("(-1)^n"), 0.5), null)
  })
})

suite("teorema del valor medio", () => {
  test("Rolle con x³ − x en [−1, 1]: c = ±1/√3", () => {
    const r = lagrange(fn("x^3 - x"), -1, 1)
    assert.equal(r.rolle, true)
    assert.equal(r.points.length, 2)
    assert.ok(Math.abs(r.points[0] + 1 / Math.sqrt(3)) < 1e-9 && Math.abs(r.points[1] - 1 / Math.sqrt(3)) < 1e-9)
  })
  test("Lagrange con x² en [1, 3]: c = 2", () => {
    const r = lagrange(fn("x^2"), 1, 3)
    assert.equal(r.slope, 4)
    assert.ok(Math.abs(r.points[0] - 2) < 1e-9)
  })
  test("hipótesis: |x| no es derivable en 0 y 1/x no es continua", () => {
    assert.equal(lagrange(fn("abs(x)"), -1, 1).hypotheses.differentiable, false)
    assert.equal(lagrange(fn("1/x"), -1, 1).hypotheses.continuous, false)
    assert.equal(lagrange(fn("x^2"), -1, 1).hypotheses.continuous, true)
  })
  test("Cauchy con x² y x³ en [0, 1]: c = 2/3", () => {
    const r = cauchy(fn("x^2"), fn("x^3"), 0, 1)
    assert.ok(Math.abs(r.points[0] - 2 / 3) < 1e-9)
  })
  test("función inversa: (ln)′(e) = 1/e usando exp en x = 1", () => {
    const r = inverseDerivative(fn("exp(x)"), 1)
    assert.ok(Math.abs(r.y0 - Math.E) < 1e-12 && Math.abs(r.inverseSlope! - 1 / Math.E) < 1e-12)
    assert.equal(inverseDerivative(fn("x^3"), 0).invertible, false)
  })
})

suite("derivabilidad a trozos", () => {
  test("|x| en 0: continua y anguloso", () => {
    const a = analyze(piece("-x"), piece("x"), 0)
    assert.equal(a.continuous, true)
    assert.equal(a.differentiable, false)
    assert.ok(Math.abs((a.left.derivative as number) + 1) < 1e-3 && Math.abs((a.right.derivative as number) - 1) < 1e-3)
  })
  test("x² a la derecha y 0 a la izquierda es derivable en 0", () => {
    const a = analyze(piece("0"), piece("x^2"), 0)
    assert.equal(a.differentiable, true)
  })
  test("salto", () => {
    assert.equal(analyze(piece("0"), piece("1"), 0).continuous, false)
  })
  test("raíz cúbica: tangente vertical", () => {
    const a = analyze(piece("cbrt(x)"), piece("cbrt(x)"), 0)
    assert.equal(a.differentiable, false)
    assert.equal(a.right.derivative, "+∞")
  })
})
