// Geométrica, binomial negativa, hipergeométrica, exponencial, uniforme, F y aproximaciones.
// Valores de referencia obtenidos aparte con SciPy.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { approximations, normalLimits } from "./approximations.ts"
import { exponential, fisher, probabilityBetween, uniform } from "./continuous.ts"
import {
  hypergeometricPmf,
  hypergeometricRange,
  hypergeometricSupport,
  negativeBinomialMean,
  negativeBinomialPmf,
  negativeBinomialRange,
} from "./discrete-more.ts"

function close(actual: number, expected: number, relative = 1e-10) {
  const tolerance = Math.abs(expected) * relative
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} no es ${expected} (±${tolerance})`)
}

suite("geométrica y binomial negativa", () => {
  test("contando fracasos", () => {
    close(negativeBinomialPmf(1, 0.2, 3, "fracasos"), 0.1024)
    close(negativeBinomialRange(1, 0.2, 2, 5, "fracasos"), 0.377856)
    close(negativeBinomialRange(1, 0.2, 100, Infinity, "fracasos"), 2.037035976334481e-10)
    close(negativeBinomialPmf(3, 0.4, 4, "fracasos"), 0.124416)
    close(negativeBinomialRange(3, 0.4, 0, 4, "fracasos"), 0.580096)
    close(negativeBinomialRange(3, 0.4, 40, Infinity, "fracasos"), 1.981062690656639e-7)
  })
  test("contando ensayos se desplaza en r", () => {
    close(negativeBinomialPmf(1, 0.2, 4, "ensayos"), 0.1024)
    close(negativeBinomialPmf(3, 0.4, 7, "ensayos"), 0.124416)
    assert.equal(negativeBinomialPmf(3, 0.4, 2, "ensayos"), 0)
    close(negativeBinomialMean(3, 0.4, "ensayos"), 7.5)
  })
  test("p = 1", () => {
    assert.equal(negativeBinomialPmf(2, 1, 2, "ensayos"), 1)
    assert.equal(negativeBinomialRange(2, 1, 3, Infinity, "ensayos"), 0)
  })
})

suite("hipergeométrica", () => {
  test("probabilidades", () => {
    close(hypergeometricPmf(50, 5, 10, 1), 0.43133719722856756)
    close(hypergeometricRange(50, 5, 10, 0, 2), 0.9517396968037909)
  })
  test("soporte cuando la muestra no cabe en los fracasos", () => {
    assert.deepEqual(hypergeometricSupport(10, 8, 5), [3, 5])
    assert.equal(hypergeometricPmf(10, 8, 5, 2), 0)
    close(hypergeometricRange(10, 8, 5, 0, 10), 1)
  })
})

suite("continuas", () => {
  test("exponencial", () => {
    const d = exponential(0.5)
    close(d.cdf(3), 0.7768698398515702)
    close(d.quantile(0.9), 4.605170185988092)
    close(d.upper(100), 1.9287498479639178e-22)
    assert.equal(d.cdf(-1), 0)
  })
  test("uniforme", () => {
    const d = uniform(2, 10)
    assert.equal(d.cdf(4), 0.25)
    assert.equal(d.upper(4), 0.75)
    assert.equal(d.cdf(20), 1)
    assert.equal(d.quantile(0.5), 6)
    assert.equal(probabilityBetween(d, 0, 4), 0.25)
  })
  test("F de Fisher", () => {
    const d = fisher(5, 10)
    close(d.cdf(3), 0.9344424379061559, 1e-9)
    close(d.upper(3), 0.06555756209384411, 1e-9)
    close(d.upper(1000), 3.7071680987086947e-13, 1e-8)
    close(d.quantile(0.95), 3.3258345304130104, 1e-9)
    close(d.quantile(0.05), 0.21119042878234487, 1e-9)
    close(d.pdf(1), 0.4954797834866395, 1e-9)
    assert.equal(d.mean, 1.25)
    assert.equal(fisher(5, 4).variance, null)
  })
})

suite("aproximaciones de la binomial", () => {
  test("extremos con y sin corrección", () => {
    assert.deepEqual(normalLimits({ type: "le", k: 10 }, true), [-Infinity, 10.5])
    assert.deepEqual(normalLimits({ type: "lt", k: 10 }, true), [-Infinity, 9.5])
    assert.deepEqual(normalLimits({ type: "gt", k: 15 }, true), [15.5, Infinity])
    assert.deepEqual(normalLimits({ type: "gt", k: 15 }, false), [15, Infinity])
    assert.deepEqual(normalLimits({ type: "eq", k: 12 }, true), [11.5, 12.5])
    assert.deepEqual(normalLimits({ type: "lt", k: 10 }, false), [-Infinity, 10])
  })
  test("valores", () => {
    const le = approximations(40, 0.3, { type: "le", k: 10 })
    close(le.exact, 0.30874272539198855, 1e-9)
    close(le.corrected.value, 0.3023864272429501, 1e-9)
    close(le.uncorrected.value, 0.24507648020791245, 1e-9)
    close(le.poisson.value, 0.3472294175541719, 1e-9)
    close(approximations(40, 0.3, { type: "eq", k: 12 }).corrected.value, 0.1369684226944583, 1e-9)
    close(approximations(40, 0.3, { type: "gt", k: 15 }).corrected.value, 0.1135977455500321, 1e-9)
  })
})
