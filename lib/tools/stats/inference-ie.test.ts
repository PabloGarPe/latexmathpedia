import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { bonferroni, oneWayAnova, type AnovaResult } from "./anova.ts"
import { estimate, logLikelihood, uniformEstimators, validate } from "./estimation.ts"
import { base, orderCdf, orderMoments, orderPdf } from "./order-statistics.ts"
import { power, powerCurve, pValue, rejectionProbability, sampleSizeForPower } from "./power.ts"

const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`)

suite("ANOVA de un factor", () => {
  // Datos de manual: grupos con medias 5, 7, 9 (n = 4 cada uno).
  const data = [[4, 5, 6, 5], [6, 7, 8, 7], [8, 9, 10, 9]]
  test("descomposición SST = SSB + SSW y F con el cálculo a mano", () => {
    const r = oneWayAnova(data, 0.05) as AnovaResult
    near(r.grandMean, 7)
    near(r.ssBetween, 4 * (4 + 0 + 4))
    near(r.ssWithin, 3 * 3 * (2 / 3))
    near(r.ssTotal, r.ssBetween + r.ssWithin)
    near(r.f, (32 / 2) / (6 / 9))
    assert.equal(r.dfBetween, 2)
    assert.equal(r.dfWithin, 9)
    assert.equal(r.rejects, true)
    assert.ok(r.pValue < 1e-3 && r.pValue > 1e-4)
  })
  test("con k = 2 la F es el cuadrado de la t de Student de varianza combinada", () => {
    const a = [10, 12, 9, 11, 13]
    const b = [8, 9, 7, 10, 8]
    const r = oneWayAnova([a, b], 0.05) as AnovaResult
    const mean = (x: number[]) => x.reduce((s, v) => s + v, 0) / x.length
    const v = (x: number[]) => x.reduce((s, y) => s + (y - mean(x)) ** 2, 0)
    const sp2 = (v(a) + v(b)) / 8
    const t = (mean(a) - mean(b)) / Math.sqrt(sp2 * (1 / 5 + 1 / 5))
    near(r.f, t * t, 1e-9)
  })
  test("Bonferroni marca como significativas las diferencias grandes", () => {
    const r = oneWayAnova(data, 0.05) as AnovaResult
    const c = bonferroni(r, 0.05)
    assert.equal(c.length, 3)
    assert.equal(c.find((x) => x.i === 0 && x.j === 2)!.significant, true)
    assert.equal(c.find((x) => x.i === 0 && x.j === 1)!.significant, true)
  })
  test("sin diferencias no rechaza y los errores se avisan", () => {
    const r = oneWayAnova([[5, 6, 7], [5, 6, 7], [6, 5, 7]], 0.05) as AnovaResult
    assert.equal(r.rejects, false)
    assert.ok("error" in oneWayAnova([[1]], 0.05))
    assert.ok("error" in oneWayAnova([[1], [2]], 0.05))
  })
})

suite("estimación puntual", () => {
  test("el MLE maximiza la logverosimilitud (comparado con perturbaciones)", () => {
    const cases: [Parameters<typeof estimate>[0], number[]][] = [
      ["bernoulli", [1, 0, 1, 1, 0, 1, 0, 1]],
      ["poisson", [2, 3, 1, 4, 2, 0, 3]],
      ["exponencial", [0.5, 1.2, 0.3, 2.2, 0.9]],
      ["geometrica", [1, 3, 2, 5, 1, 2]],
    ]
    for (const [family, data] of cases) {
      const r = estimate(family, data)
      const best = r.estimates[0].mle
      for (const factor of [0.9, 0.95, 1.05, 1.1]) {
        const other = family === "bernoulli" || family === "geometrica" ? Math.min(0.999, best * factor) : best * factor
        assert.ok(logLikelihood(family, data, [other]) <= r.logLikelihood + 1e-12, `${family} ${factor}`)
      }
    }
  })
  test("normal: MLE de σ² divide por n", () => {
    const r = estimate("normal", [2, 4, 4, 4, 5, 5, 7, 9])
    near(r.estimates[0].mle, 5)
    near(r.estimates[1].mle, 4)
    assert.ok(logLikelihood("normal", [2, 4, 4, 4, 5, 5, 7, 9], [5, 4]) > logLikelihood("normal", [2, 4, 4, 4, 5, 5, 7, 9], [5, 4.5]))
  })
  test("uniforme: el MLE es el máximo y supera al de los momentos en verosimilitud", () => {
    const data = [1.2, 3.4, 2.2, 4.1, 0.7]
    const r = estimate("uniforme", data)
    assert.equal(r.estimates[0].mle, 4.1)
    near(r.estimates[0].moments, 2 * (data.reduce((s, x) => s + x, 0) / 5))
    assert.ok(r.logLikelihood >= (r.logLikelihoodMoments as number))
  })
  test("ECM exacto de U(0, θ): con n = 1 el MLE X tiene ECM θ²/3", () => {
    const [moments, mle, fixed] = uniformEstimators(1, 1)
    near(mle.mse, 1 / 3)
    near(moments.mse, 1 / 3)
    near(fixed.mse, 1 / 3)
    // Para n grande el MLE y el corregido ganan al de los momentos.
    const big = uniformEstimators(1, 50)
    assert.ok(big[2].mse < big[0].mse && big[1].mse < big[0].mse)
  })
  test("validación de datos", () => {
    assert.ok(validate("poisson", [1.5, 2]))
    assert.ok(validate("bernoulli", [1, 1, 1]))
    assert.equal(validate("normal", [1, 2, 3]), null)
  })
})

suite("potencia (Neyman-Pearson)", () => {
  const input = { mu0: 0, mu1: 0.5, sigma: 1, n: 25, alpha: 0.05, alternative: "greater" as const }
  test("test unilateral: región X̄ > 0,329 y potencia 0,8037", () => {
    const r = power(input)
    near(r.upper!, 1.6448536269514722 / 5, 1e-9)
    near(r.power, 0.8037, 1e-3)
    near(r.size, 0.05, 1e-9)
    near(r.beta, 1 - r.power, 1e-12)
  })
  test("el tamaño es α y la potencia crece con la distancia", () => {
    for (const alternative of ["greater", "less", "two"] as const) {
      near(rejectionProbability({ ...input, alternative }, 0), 0.05, 1e-9)
    }
    assert.ok(rejectionProbability(input, 1) > rejectionProbability(input, 0.5))
    const curve = powerCurve({ ...input, alternative: "two" }, -1, 1)
    assert.ok(curve[60].y < 0.0501 + 1e-3)
  })
  test("tamaño de muestra: 25 para potencia 0,8 con δ = 0,5σ", () => {
    assert.equal(sampleSizeForPower({ mu0: 0, mu1: 0.5, sigma: 1, alpha: 0.05, alternative: "greater" }, 0.8), 25)
    assert.equal(sampleSizeForPower({ mu0: 0, mu1: 0, sigma: 1, alpha: 0.05, alternative: "two" }, 0.8), null)
  })
  test("p-valor", () => {
    near(pValue(input, 0.329), 0.05, 1e-3)
    near(pValue({ ...input, alternative: "two" }, 0.392), 0.05, 1e-3)
  })
})

suite("estadígrafos de orden", () => {
  test("máximo y mínimo de n uniformes: F^n y 1 − (1 − F)^n", () => {
    const n = 7
    for (const F of [0.1, 0.5, 0.9]) {
      near(orderCdf(n, n, F), F ** n, 1e-12)
      near(orderCdf(n, 1, F), 1 - (1 - F) ** n, 1e-12)
    }
  })
  test("la densidad integra a 1 y deriva de la cdf", () => {
    const b = base("normal", 0, 1)
    let integral = 0
    const steps = 20000
    for (let i = 0; i < steps; i++) {
      const x = -8 + ((i + 0.5) * 16) / steps
      integral += orderPdf(6, 3, b.cdf(x), b.pdf(x)) * (16 / steps)
    }
    near(integral, 1, 1e-6)
    near(orderCdf(6, 3, b.cdf(0)), 42 / 64, 1e-9) // P(B(6, ½) ≥ 3)
  })
  test("esperanzas exactas: uniforme k/(n+1) y exponencial Σ 1/(λ(n−i+1))", () => {
    const u = base("uniforme", 0, 1)
    near(orderMoments(9, 3, u.quantile).mean, 3 / 10, 1e-6)
    const e = base("exponencial", 2, 0)
    const exact = [1, 2, 3, 4].reduce((s, i) => s + 1 / (2 * (6 - i + 1)), 0)
    near(orderMoments(6, 4, e.quantile).mean, exact, 1e-4)
    // Var del k-ésimo uniforme: k(n−k+1)/((n+1)²(n+2)).
    near(orderMoments(9, 3, u.quantile).variance, (3 * 7) / (100 * 11), 1e-6)
  })
})
