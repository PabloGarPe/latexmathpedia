import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { bisectionIterationsNeeded, efficiencyIndex, errorAfterBudget, fixedPointContraction, METHOD_EFFICIENCY, newtonGlobal, newtonStartSet, parseFunction, regulaFalsi, signOn } from "./root-conditions.ts"

const pack = (text: string) => {
  const parsed = parseFunction(text)
  assert.ok(parsed.ok, text)
  return parsed.value
}

suite("Newton global (teorema 3.9)", () => {
  test("x² − 2 en [1, 2] cumple las tres hipótesis", () => {
    const result = newtonGlobal(pack("x^2 - 2"), 1, 2)
    assert.equal(result.conclusion, "cumple")
    assert.ok(result.checks.every((c) => c.ok))
  })
  test("x³ − x en [−2, 2]: f′ se anula y f″ cambia de signo", () => {
    const result = newtonGlobal(pack("x^3 - x"), -2, 2)
    assert.equal(result.conclusion, "no cumple")
    assert.equal(result.checks[0].ok, true) // f(−2)·f(2) = (−6)(6) < 0
    assert.equal(result.checks[1].ok, false)
    assert.equal(result.checks[2].ok, false)
  })
  test("sen x en [1, 4]: f(a)f(b) < 0 pero f′ cambia de signo", () => {
    const result = newtonGlobal(pack("sin(x)"), 1, 4)
    assert.equal(result.checks[0].ok, true)
    assert.equal(result.checks[1].ok, false)
  })
  test("los puntos de partida válidos son los de f·f″ > 0", () => {
    // f = x² − 2 en [1, 2]: f(1)f″ < 0 y f(2)f″ > 0: solo vale la derecha, hasta donde f > 0 (x > √2).
    const set = newtonStartSet(pack("x^2 - 2"), 1, 2)
    assert.equal(set.ends.a, false)
    assert.equal(set.ends.b, true)
    const share = set.good / set.total
    assert.ok(Math.abs(share - (2 - Math.SQRT2)) < 0.01, String(share))
  })
})

suite("Regula falsi (Fourier)", () => {
  test("convexa con f(a) < 0 < f(b) cumple; cambia de concavidad no", () => {
    assert.equal(regulaFalsi(pack("x^2 - 2"), 1, 2).conclusion, "cumple")
    assert.equal(regulaFalsi(pack("x^3 - x"), -0.5, 2).conclusion, "no cumple")
    assert.equal(regulaFalsi(pack("2 - x^2"), 1, 2).conclusion, "cumple") // f(a) > 0 > f(b), cóncava: caso simétrico
  })
})

suite("Punto fijo", () => {
  test("cos x en [0, 1]: aplica [0, 1] en sí mismo y L = sen 1 < 1", () => {
    const report = fixedPointContraction(pack("cos(x)"), 0, 1, 0.5, 1e-6)
    assert.equal(report.theorem.conclusion, "cumple")
    assert.ok(Math.abs(report.lipschitz - Math.sin(1)) < 1e-4)
    assert.match(report.theorem.text, /bastan \d+ iteraciones/)
  })
  test("2x en [0, 1] no es contracción", () => {
    const report = fixedPointContraction(pack("2*x"), 0, 1, null, 1e-6)
    assert.equal(report.theorem.conclusion, "no cumple")
  })
  test("la cota a priori cumple: tras n iteraciones el error real es menor que la tolerancia", () => {
    const phi = pack("cos(x)")
    const report = fixedPointContraction(phi, 0, 1, 0.5, 1e-6)
    const n = Number(/bastan (\d+)/.exec(report.theorem.text)![1])
    let x = 0.5
    for (let i = 0; i < n; i++) x = Math.cos(x)
    assert.ok(Math.abs(x - 0.7390851332151607) < 1e-6)
  })
})

suite("Utilidades", () => {
  test("signos", () => {
    assert.equal(signOn(pack("x").f, 1, 2).kind, "+")
    assert.equal(signOn(pack("-x").f, 1, 2).kind, "-")
    assert.equal(signOn(pack("x").f, -1, 1).kind, "cambia")
    assert.equal(signOn(pack("ln(x)").f, -1, 1).kind, "no definida")
  })
  test("índice de eficiencia: secante > Newton > punto fijo", () => {
    const [fixed, secant, newton] = METHOD_EFFICIENCY
    assert.equal(fixed.index, 1)
    assert.ok(Math.abs(secant.index - 1.618) < 1e-3)
    assert.ok(Math.abs(newton.index - Math.SQRT2) < 1e-12)
    assert.ok(secant.index > newton.index)
    assert.equal(efficiencyIndex(8, 3), 2)
  })
  test("con el mismo presupuesto la secante llega más cerca que Newton", () => {
    assert.ok(errorAfterBudget(METHOD_EFFICIENCY[1].order, 1, 0.5, 6) < errorAfterBudget(2, 2, 0.5, 6))
  })
  test("bisección: iteraciones por tolerancia", () => {
    assert.equal(bisectionIterationsNeeded(1, 2, 1e-3), 10)
    assert.equal(bisectionIterationsNeeded(0, 1, 0.5), 1)
  })
})
