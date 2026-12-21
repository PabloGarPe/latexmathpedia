import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { analyseSequence, envelopeIntegral, trend, type SequenceReport } from "./function-sequences.ts"
import { parsePieces } from "./piecewise.ts"
import { approximate, darbouxSums, levelSets, simpleIntegral, simpleValue, type SimpleReport } from "./simple-functions.ts"

const near = (actual: number, expected: number, tolerance = 1e-9) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected}`)

suite("funciones simples", () => {
  test("x² en [0, 1]: medidas e integral contra la fórmula de los niveles", () => {
    for (const n of [1, 2, 4, 6]) {
      const sets = levelSets((x) => x * x, 0, 1, n)
      // {i/2ⁿ ≤ x² < (i+1)/2ⁿ} mide √((i+1)/2ⁿ) − √(i/2ⁿ).
      let sum = 0
      for (let i = 0; i < 2 ** n; i++) sum += (i / 2 ** n) * (Math.sqrt((i + 1) / 2 ** n) - Math.sqrt(i / 2 ** n))
      near(simpleIntegral(sets), sum, 1e-8)
      near(sets.reduce((total, { measure }) => total + measure, 0), 1, 1e-12)
    }
  })

  test("s_n crece, no pasa de f y dista menos de 2⁻ⁿ si f < n", () => {
    for (const value of [0, 0.3, 1.7, 2.999, 5.4]) {
      for (let n = 1; n < 9; n++) {
        const s = simpleValue(value, n)
        assert.ok(s <= value && s <= simpleValue(value, n + 1))
        if (value < n) assert.ok(value - s < 2 ** -n)
      }
    }
  })

  test("1/√x: no acotada, y aun así las integrales tienden a 2", () => {
    const report = approximate((x) => 1 / Math.sqrt(x), 0, 1, 7) as SimpleReport
    assert.equal(report.uniform, Infinity)
    report.steps.forEach(({ value }, i) => assert.ok(value < 2 && (i === 0 || value > report.steps[i - 1].value)))
    // {f ≥ n} mide 1/n²: con n = 7 falta ∫_0^{1/49} (f − 7) = 1/7 y menos de 2⁻⁷ del resto.
    near(report.integral, 2 - 1 / 7, 2 ** -7)
    near(report.exact.value, 2, 1e-7)
  })

  test("sumas de Darboux y f negativa", () => {
    const { lower, upper } = darbouxSums((x) => x, 0, 1, 10)
    near(lower, 0.45)
    near(upper, 0.55)
    assert.ok("error" in approximate((x) => x - 0.5, 0, 1, 3))
  })
})

const analyse = (f: string, limit: string): SequenceReport => {
  const pieces = parsePieces(f, "n", [1, 2, 10])
  const target = parsePieces(limit)
  assert.ok(pieces.ok && target.ok)
  const report = analyseSequence({ pieces: pieces.value, limit: target.value })
  assert.ok(!("error" in report), "error" in report ? report.error : "")
  return report as SequenceReport
}

suite("límite bajo la integral", () => {
  test("trend", () => {
    assert.equal(trend([1, 0.1, 0.01, 0.001]).kind, "cero")
    assert.deepEqual(trend([0.9, 0.99, 0.999, 0.9999]), { kind: "valor", value: 1 })
    assert.equal(trend([10, 100, 1000]).kind, "infinito")
  })

  test("∫ de la envolvente de n·χ_[1/n, 2/n]", () => {
    // g = máx f_n vale n en [1/n, 2/n] salvo donde hay uno mayor: con N = 2, 2 en [1/2, 1) y 1 en [1, 2).
    const pieces = parsePieces("de 1/n a 2/n: n", "n", [1])
    assert.ok(pieces.ok)
    near(envelopeIntegral(pieces.value, 2), 2, 1e-9)
  })

  // Los cuatro casos del ejercicio 5 y otros conocidos.
  const cases: [string, string, string, Partial<{ monotone: string; uniform: string; dominated: string; exchange: string; limit: number }>][] = [
    ["χ_[0,n]", "de 0 a n: 1", "de 0 a inf: 1", { monotone: "creciente", uniform: "valor", dominated: "no", exchange: "si", limit: Infinity }],
    ["(1/n)·χ_[0,∞): la integral es ∞ para todo n y el límite no pasa", "de 0 a inf: 1/n", "de 0 a inf: 0", { monotone: "decreciente", uniform: "cero", dominated: "no", exchange: "no", limit: Infinity }],
    ["(1/n)·χ_[0,n]", "de 0 a n: 1/n", "de 0 a inf: 0", { monotone: "no", uniform: "cero", dominated: "no", exchange: "no", limit: 1 }],
    ["n·χ_[1/n,2/n]", "de 1/n a 2/n: n", "de 0 a 2: 0", { monotone: "no", uniform: "infinito", dominated: "no", exchange: "no", limit: 1 }],
    ["xⁿ", "de 0 a 1: x^n", "de 0 a 1: 0", { monotone: "decreciente", dominated: "si", exchange: "si", limit: 0 }],
    ["x^(−1−1/n)", "de 1 a inf: x^(-1-1/n)", "de 1 a inf: 1/x", { monotone: "creciente", uniform: "cero", dominated: "no", exchange: "si", limit: Infinity }],
    ["(1 + x/n)⁻ⁿ", "de 0 a 1: (1+x/n)^(-n)", "de 0 a 1: exp(-x)", { monotone: "decreciente", uniform: "cero", dominated: "si", exchange: "si" }],
    ["n·x·e^(−n·x²)", "de 0 a 1: n*x*exp(-n*x^2)", "de 0 a 1: 0", { monotone: "no", uniform: "infinito", dominated: "no", exchange: "no", limit: 0.5 }],
    ["sen(x)/(1 + n·x)", "de 0 a 1: sin(x)/(1+n*x)", "de 0 a 1: 0", { monotone: "decreciente", uniform: "cero", dominated: "si", exchange: "si", limit: 0 }],
  ]
  for (const [name, f, limit, expected] of cases) {
    test(name, () => {
      const report = analyse(f, limit)
      if (expected.monotone) assert.equal(report.monotone.kind, expected.monotone)
      if (expected.uniform) assert.equal(report.supTrend!.kind, expected.uniform, JSON.stringify(report.rows.map((row) => row.sup)))
      assert.equal(report.dominated, expected.dominated, JSON.stringify(report.envelope))
      assert.equal(report.exchange, expected.exchange, JSON.stringify([report.integralTrend, report.limitIntegral]))
      if (expected.limit !== undefined) assert.equal(report.integralTrend.value, expected.limit)
      // xⁿ → 0 salvo en x = 1: en casi todo punto.
      assert.equal(report.pointwise!.holds, name === "xⁿ" ? "casi" : "si", JSON.stringify(report.pointwise))
    })
  }

  test("sup |x^(−1−1/n) − 1/x| = nⁿ/(n+1)ⁿ⁺¹", () => {
    for (const { n, sup } of analyse("de 1 a inf: x^(-1-1/n)", "de 1 a inf: 1/x").rows.slice(0, 7)) near(sup! / ((n / (n + 1)) ** n / (n + 1)), 1, 1e-3)
  })

  test("un límite mal puesto se detecta", () => {
    assert.equal(analyse("de 0 a 1: x^n", "de 0 a 1: x").pointwise!.holds, "no")
  })
})
