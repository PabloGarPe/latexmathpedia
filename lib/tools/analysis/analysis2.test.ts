import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { lagrange } from "./constrained.ts"
import { darbouxSums, integrability, parseIntegrand, riemannSum, uniform } from "./darboux.ts"
import { analyzeFamily, bernstein, bernsteinErrors, parseFamily, parseLimit } from "./uniform-sequences.ts"
import { parseScalar } from "./multivariable.ts"
import { analyzeSeries, parseTerm } from "./series.ts"

const close = (a: number, b: number, tol = 1e-6) => assert.ok(Math.abs(a - b) < tol, `${a} ≉ ${b}`)
const term = (t: string) => {
  const r = parseTerm(t)
  assert.ok(r.ok, t)
  return r.value
}

suite("series", () => {
  test("armónica diverge, 1/n² converge a π²/6", () => {
    assert.equal(analyzeSeries(term("1/n")).overall, "divergente")
    const r = analyzeSeries(term("1/n^2"))
    assert.equal(r.overall, "absolutamente convergente")
    assert.ok(Math.abs(r.estimatedSum! - Math.PI ** 2 / 6) < 1e-3)
  })
  test("armónica alternada: condicionalmente convergente a ln 2", () => {
    const r = analyzeSeries(term("(-1)^(n+1)/n"))
    assert.equal(r.overall, "condicionalmente convergente")
    assert.ok(Math.abs(r.estimatedSum! - Math.LN2) < 1e-3)
  })
  test("cociente y raíz", () => {
    assert.equal(analyzeSeries(term("2^n")).overall, "divergente")
    const geo = analyzeSeries(term("1/2^n"))
    assert.equal(geo.overall, "absolutamente convergente")
    close(geo.estimatedSum!, 1, 1e-6)
    assert.equal(analyzeSeries(term("n/(n+1)")).overall, "divergente") // aₙ → 1
    assert.equal(analyzeSeries(term("n^2/2^n")).overall, "absolutamente convergente")
  })
})

suite("sucesiones de funciones", () => {
  const family = (t: string) => {
    const r = parseFamily(t)
    assert.ok(r.ok, t)
    return r.value
  }
  test("xⁿ en [0, 1/2] es uniforme y en [0, 1) o [0, 1] no", () => {
    assert.equal(analyzeFamily(family("x^n"), 0, 0.5).verdict, "uniforme")
    const r = analyzeFamily(family("x^n"), 0, 1)
    assert.equal(r.verdict, "puntual, no uniforme")
  })
  test("sen(nx)/n → 0 uniformemente; n·x·e^(−nx) no", () => {
    assert.equal(analyzeFamily(family("sin(n*x)/n"), 0, 3).verdict, "uniforme")
    assert.equal(analyzeFamily(family("n*x*exp(-n*x)"), 0, 1).verdict, "puntual, no uniforme")
  })
  test("sin límite puntual", () => {
    assert.equal(analyzeFamily(family("sin(n*x)"), 0, 3).verdict, "no converge puntualmente")
  })
  test("límite dado", () => {
    const lim = parseLimit("0")
    assert.ok(lim.ok)
    assert.equal(analyzeFamily(family("x/n"), 0, 5, lim.value).verdict, "uniforme")
  })
  test("Bernstein reproduce las rectas y converge para |x − 1/2|", () => {
    close(bernstein((x) => 2 * x + 1, 10, 0.3), 1.6, 1e-12)
    const errors = bernsteinErrors((x) => Math.abs(x - 0.5))
    assert.ok(errors[errors.length - 1].sup < errors[0].sup / 3)
    close(bernstein((x) => x * x, 4, 0.5), 0.25 + 0.25 / 4, 1e-12) // B_n(x²) = x² + x(1−x)/n
  })
})

suite("Darboux", () => {
  const f = (t: string) => {
    const r = parseIntegrand(t)
    assert.ok(r.ok, t)
    return r.value
  }
  test("x² en [0, 1] con n = 4: L = 7/32, U = 15/32", () => {
    const s = darbouxSums(f("x^2"), uniform(0, 1, 4))
    close(s.lower, 14 / 64, 1e-9)
    close(s.upper, 30 / 64, 1e-9)
  })
  test("Riemann con distintas etiquetas", () => {
    close(riemannSum(f("x"), uniform(0, 1, 4), "izquierda"), 0.375)
    close(riemannSum(f("x"), uniform(0, 1, 4), "derecha"), 0.625)
    close(riemannSum(f("x"), uniform(0, 1, 4), "centro"), 0.5)
  })
  test("integrabilidad", () => {
    assert.equal(integrability(f("x^2"), 0, 1).integrable, true)
    assert.equal(integrability(f("abs(x - 0.5)"), 0, 1).integrable, true)
    assert.equal(integrability(f("x^3"), -1, 2).integrable, true)
  })
})

suite("extremos condicionados", () => {
  const V = ["x", "y"]
  const p = (t: string, vars = V) => {
    const r = parseScalar(t, vars)
    assert.ok(r.ok, t)
    return r.value
  }
  test("x + y sobre la circunferencia unidad: ±√2", () => {
    const r = lagrange(p("x + y"), p("x^2 + y^2 - 1"), V, 3)
    assert.equal(r.length, 2)
    close(r[0].value, -Math.SQRT2)
    assert.equal(r[0].kind, "mínimo condicionado")
    close(r[1].value, Math.SQRT2)
    assert.equal(r[1].kind, "máximo condicionado")
  })
  test("x·y sobre x + y = 2: máximo 1 en (1, 1)", () => {
    const r = lagrange(p("x*y"), p("x + y - 2"), V, 4)
    assert.equal(r.length, 1)
    close(r[0].value, 1)
    assert.equal(r[0].kind, "máximo condicionado")
  })
  test("tres variables: x + 2y + 3z sobre la esfera de radio 1", () => {
    const W = ["x", "y", "z"]
    const r = lagrange(p("x + 2*y + 3*z", W), p("x^2 + y^2 + z^2 - 1", W), W, 2)
    assert.equal(r.length, 2)
    close(r[1].value, Math.sqrt(14), 1e-6)
    assert.equal(r[1].kind, "máximo condicionado")
  })
})
