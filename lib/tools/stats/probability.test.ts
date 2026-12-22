import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { binomialPmf } from "./binomial.ts"
import { gamma, exponential } from "./continuous.ts"
import { chebyshevBound, chebyshevSampleSize, cltContinuity, cltMean, cltSampleSize, cltSum, exactDeviation, markovBound } from "./limit-theorems.ts"
import { allCompositions, bayes, jointReport, multinomial, parseJoint, sumDistribution } from "./probability.ts"

const near = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`)

suite("Bayes y probabilidad total", () => {
  test("ejemplo clásico: tres máquinas", () => {
    const r = bayes({ labels: ["A", "B", "C"], priors: [0.5, 0.3, 0.2], likelihoods: [0.02, 0.03, 0.05] })
    near(r.total, 0.029)
    near(r.posteriors[0], 0.01 / 0.029)
    near(r.posteriors.reduce((s, x) => s + x, 0), 1)
    assert.equal(r.complete, true)
  })
  test("test médico: prevalencia 1 %, sensibilidad 99 %, falsos positivos 5 %", () => {
    const r = bayes({ labels: ["enfermo", "sano"], priors: [0.01, 0.99], likelihoods: [0.99, 0.05] })
    near(r.posteriors[0], 0.0099 / (0.0099 + 0.0495))
    near(r.posteriorsNot![0] + r.posteriorsNot![1], 1)
  })
})

suite("tabla conjunta", () => {
  const parse = (cell: string) => {
    const v = Number(cell.replace(",", "."))
    return Number.isFinite(v) ? v : null
  }
  test("independientes: P(x, y) = P(x)P(y)", () => {
    const parsed = parseJoint("0 1\n0 0.12 0.28\n1 0.18 0.42", parse)
    assert.ok(parsed.ok)
    const r = jointReport(parsed.value)
    assert.equal(r.independent, true)
    near(r.covariance, 0)
    near(r.total, 1)
  })
  test("dependientes: covarianza y correlación contra el cálculo directo", () => {
    const parsed = parseJoint("0 1\n0 0.4 0.1\n1 0.1 0.4", parse)
    assert.ok(parsed.ok)
    const r = jointReport(parsed.value)
    assert.equal(r.independent, false)
    near(r.covariance, 0.15)
    near(r.correlation!, 0.6)
    near(r.regressionYonX[0]!, 0.2)
    near(r.conditionalYgivenX[1]![1], 0.8)
  })
  test("la suma X + Y reparte toda la probabilidad", () => {
    const parsed = parseJoint("0 1 2\n0 0.1 0.1 0.1\n1 0.2 0.3 0.2", parse)
    assert.ok(parsed.ok)
    const sums = sumDistribution(parsed.value)
    near(sums.reduce((s, x) => s + x.probability, 0), 1)
    assert.equal(sums.length, 4)
  })
  test("errores de lectura", () => {
    assert.ok(!parseJoint("0 1\n0 0.4", parse).ok)
    assert.ok(!parseJoint("0 1\n0 0.4 1.5", parse).ok)
    assert.ok(!parseJoint("0 0\n0 0.4 0.1", parse).ok)
  })
})

suite("multinomial", () => {
  test("P(2, 1, 1) con n = 4 y p = (0,5; 0,3; 0,2)", () => {
    const r = multinomial([2, 1, 1], [0.5, 0.3, 0.2])
    near(r.pmf, 12 * 0.25 * 0.3 * 0.2)
  })
  test("las probabilidades de todos los resultados suman 1 y la marginal es binomial", () => {
    const p = [0.2, 0.5, 0.3]
    const n = 6
    const all = allCompositions(n, 3)
    near(all.reduce((s, c) => s + multinomial(c, p).pmf, 0), 1, 1e-12)
    const marginal = all.filter((c) => c[1] === 2).reduce((s, c) => s + multinomial(c, p).pmf, 0)
    near(marginal, binomialPmf(6, 0.5, 2), 1e-12)
    near(multinomial([1, 2, 3], p).covariance[0][1], -n * 0.2 * 0.5)
  })
})

suite("gamma", () => {
  test("Gamma(1, λ) es exponencial y Gamma(k, λ) cuadra con la suma de exponenciales (Erlang)", () => {
    const g = gamma(1, 0.5)
    const e = exponential(0.5)
    for (const x of [0.3, 1, 4, 9]) {
      near(g.cdf(x), e.cdf(x), 1e-12)
      near(g.pdf(x), e.pdf(x), 1e-12)
    }
    // Erlang(3, 2): P(X ≤ x) = 1 − e^{−2x}(1 + 2x + (2x)²/2).
    const erlang = gamma(3, 2)
    near(erlang.cdf(1.5), 1 - Math.exp(-3) * (1 + 3 + 4.5), 1e-12)
    near(erlang.mean!, 1.5)
    near(erlang.variance!, 0.75)
  })
  test("cuantil inverso de la cdf y densidad integra a la cdf", () => {
    const g = gamma(2.5, 1.3)
    near(g.cdf(g.quantile(0.9)), 0.9, 1e-9)
    let integral = 0
    const n = 20000
    const top = 3
    for (let i = 0; i < n; i++) integral += g.pdf(((i + 0.5) * top) / n) * (top / n)
    near(integral, g.cdf(top), 1e-6)
    near(g.cdf(2) + g.upper(2), 1, 1e-12)
  })
})

suite("desigualdades y TCL", () => {
  test("las cotas siempre son mayores que la probabilidad exacta", () => {
    for (const family of ["normal", "exponencial", "uniforme"] as const) {
      for (const k of [0.5, 1, 1.5, 2, 3]) {
        const sigma = 2
        const exact = exactDeviation(family, 2, sigma, k * sigma)
        assert.ok(exact <= chebyshevBound(sigma * sigma, k * sigma) + 1e-12, `${family} k=${k}`)
      }
    }
    assert.equal(markovBound(2, 1), 1)
    near(markovBound(2, 8), 0.25)
  })
  test("la normal con 2σ deja 4,55 % fuera", () => {
    near(exactDeviation("normal", 0, 1, 2), 0.0455002638963584, 1e-9)
  })
  test("TCL: suma de 100 dados y n necesario para la media", () => {
    const mu = 3.5
    const sigma = Math.sqrt(35 / 12)
    const r = cltSum(100, mu, sigma, 370)
    near(r.mean, 350)
    near(r.sd, 17.07825, 1e-4)
    near(cltMean(100, mu, sigma, 3.5).lower, 0.5)
    assert.equal(cltSampleSize(1, 0.1, 0.05), 385)
    assert.equal(chebyshevSampleSize(1, 0.1, 0.05), 2000)
    assert.ok(cltContinuity(100, mu, sigma, 350) > 0.5)
  })
})
