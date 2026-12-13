// Contrastes de proporciones, varianza y χ², y regresión lineal. Valores de referencia obtenidos aparte
// con SciPy (`chisquare`, `chi2_contingency`, `linregress`) y `statistics.NormalDist`.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { boxPlot, histogram, sturges } from "./descriptive.ts"
import { goodnessOfFit, independence, proportionTest, twoProportionsTest, varianceTest } from "./hypothesis.ts"
import { linearRegression } from "./regression.ts"

function close(actual: number, expected: number, relative = 1e-9) {
  const tolerance = Math.abs(expected) * relative
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} no es ${expected} (±${tolerance})`)
}

suite("proporciones", () => {
  test("una muestra", () => {
    const two = proportionTest({ successes: 60, n: 100, p0: 0.5, alternative: "two", alpha: 0.05 })
    close(two.statistic, 2)
    close(two.pValue, 0.04550026389635842)
    close(two.critical[1], 1.9599639845400536)
    assert.ok(two.reject)
    close(proportionTest({ successes: 60, n: 100, p0: 0.5, alternative: "greater", alpha: 0.05 }).pValue, 0.02275013194817921)
  })
  test("dos muestras", () => {
    const result = twoProportionsTest({ successes1: 45, n1: 100, successes2: 30, n2: 90, alternative: "two", alpha: 0.05 })
    close(result.statistic, 1.6427266128719296)
    close(result.pValue, 0.10043950997963558)
    assert.ok(!result.reject)
    assert.equal(twoProportionsTest({ successes1: 0, n1: 10, successes2: 0, n2: 10, alternative: "two", alpha: 0.05 }).statistic, 0)
  })
})

suite("χ²", () => {
  test("varianza", () => {
    const input = { variance: 30, sigma0Squared: 20, n: 20, alpha: 0.05 } as const
    const greater = varianceTest({ ...input, alternative: "greater" })
    close(greater.statistic, 28.5)
    close(greater.pValue, 0.07426746400629622)
    const two = varianceTest({ ...input, alternative: "two" })
    close(two.pValue, 0.14853492801259244)
    close(two.critical[0], 8.906516481987971)
    close(two.critical[1], 32.85232686172969)
  })
  test("bondad de ajuste uniforme", () => {
    const result = goodnessOfFit({ observed: [22, 17, 20, 26, 22, 13], weights: [1, 1, 1, 1, 1, 1], estimated: 0, alpha: 0.05 })
    close(result.statistic, 5.1)
    close(result.pValue, 0.4037984571042078)
    close(result.critical[0], 11.070497693516351)
  })
  test("bondad de ajuste con proporciones (Mendel)", () => {
    const result = goodnessOfFit({ observed: [315, 108, 101, 32], weights: [9, 3, 3, 1], estimated: 0, alpha: 0.05 })
    close(result.statistic, 0.4700239808153477)
    close(result.pValue, 0.925425895103616)
    assert.equal(result.df, 3)
  })
  test("independencia", () => {
    const result = independence([[30, 20, 10], [20, 25, 15]], 0.05)
    close(result.statistic, 3.5555555555555554)
    close(result.pValue, 0.16901331540606607)
    close(result.cramer, 0.17213259316477408)
    assert.equal(result.df, 2)
    assert.deepEqual(result.expected[0], [25, 22.5, 12.5])
  })
})

suite("regresión lineal", () => {
  test("coeficientes y contraste de la pendiente", () => {
    const ys = [2.1, 3.9, 6.2, 7.8, 10.1, 12.2]
    const result = linearRegression(ys.map((y, i) => ({ x: i + 1, y })))!
    close(result.slope, 2.02)
    close(result.intercept, -0.02, 1e-7)
    close(result.r!, 0.9991049324808179)
    close(result.slopeTest!.standardError, 0.04276179870599006, 1e-7)
    close(result.slopeTest!.pValue, 1.2013602560217847e-6, 1e-6)
    close(result.slopeTest!.lower, 1.9012742132933, 1e-7)
    close(result.slopeTest!.upper, 2.138725786706699, 1e-7)
  })
  test("casos degenerados", () => {
    assert.equal(linearRegression([{ x: 1, y: 1 }]), null)
    assert.equal(linearRegression([{ x: 1, y: 1 }, { x: 1, y: 2 }]), null)
    const exact = linearRegression([{ x: 0, y: 1 }, { x: 1, y: 3 }, { x: 2, y: 5 }])!
    assert.equal(exact.slope, 2)
    assert.equal(exact.slopeTest, null)
    assert.equal(linearRegression([{ x: 0, y: 4 }, { x: 1, y: 4 }])!.r, null)
  })
})

suite("histograma y caja", () => {
  test("clases de igual anchura que cuentan todos los datos", () => {
    assert.equal(sturges(8), 4)
    assert.deepEqual(histogram([1, 2, 3, 4, 5], 2), [{ from: 1, to: 3, count: 2 }, { from: 3, to: 5, count: 3 }])
    assert.equal(histogram([0, 0.1, 0.2, 0.3], 3).reduce((sum, bin) => sum + bin.count, 0), 4)
    assert.deepEqual(histogram([7, 7], 5), [{ from: 6.5, to: 7.5, count: 2 }])
  })
  test("atípicos fuera de 1,5 RIC", () => {
    const box = boxPlot([1, 2, 3, 4, 5, 6, 7, 40])
    assert.deepEqual(box.outliers, [40])
    assert.equal(box.high, 7)
    assert.equal(box.low, 1)
    assert.equal(box.median, 4.5)
  })
})
