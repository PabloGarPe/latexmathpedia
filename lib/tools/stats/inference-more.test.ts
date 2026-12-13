// Pruebas de la χ², el intervalo de la varianza, la comparación de dos medias y el tamaño de muestra.
// Valores de referencia obtenidos aparte en Python: fórmulas cerradas de la χ² con grados pares,
// integración numérica de la densidad (χ² con grados impares y t de Student), bisección para los
// cuantiles y `statistics.NormalDist`.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { chiSquareCdf, chiSquarePdf, chiSquareQuantile, chiSquareQuery, chiSquareRange, chiSquareUpper } from "./chi-square.ts"
import { meanSampleSize, proportionSampleSize } from "./sample-size.ts"
import { twoMeans, welchDf } from "./two-means.ts"
import { varianceInterval } from "./variance.ts"

function close(actual: number, expected: number, relative = 1e-10) {
  const tolerance = Math.abs(expected) * relative
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} no es ${expected} (±${tolerance})`)
}

suite("χ²", () => {
  test("grados pares: fórmula cerrada", () => {
    close(chiSquareCdf(2, 3), 1 - Math.exp(-1.5), 1e-13)
    close(chiSquareCdf(4, 3), 0.44217459962892547, 1e-12)
    close(chiSquareUpper(4, 12), 0.01735126523666451, 1e-12)
  })
  test("la cola derecha conserva las cifras lejos de la media", () => {
    close(chiSquareUpper(10, 100), 5.4497019829205295e-17, 1e-10)
    assert.ok(chiSquareUpper(10, 100) > 0)
  })
  test("grados impares: integración numérica", () => {
    close(chiSquareCdf(3, 5), 0.8282028557032669, 1e-12) // erf(√(x/2)) − √(2x/π)·e^(−x/2)
    close(chiSquarePdf(3, 2), 0.20755374871029741, 1e-12)
    close(chiSquarePdf(5, 1), 0.08065690817304773, 1e-12)
  })
  test("cuantiles de las tablas", () => {
    close(chiSquareQuantile(10, 0.95), 18.307038053275143, 1e-10)
    close(chiSquareQuantile(24, 0.975), 39.364077026603894, 1e-10)
    close(chiSquareQuantile(24, 0.025), 12.401150217444432, 1e-10)
    close(chiSquareQuantile(6, 0.5), 5.34812062744712, 1e-10)
  })
  test("el cuantil invierte la función de distribución", () => {
    for (const df of [1, 3, 7, 20, 150]) for (const p of [0.01, 0.3, 0.5, 0.9, 0.999]) close(chiSquareCdf(df, chiSquareQuantile(df, p)), p, 1e-9)
  })
  test("consultas y rangos", () => {
    close(chiSquareRange(4, 2, 6), 0.5366106088714289, 1e-12)
    close(chiSquareQuery(4, { type: "between", a: 2, b: 6 }), 0.5366106088714289, 1e-12)
    close(chiSquareQuery(4, { type: "le", x: 3 }) + chiSquareQuery(4, { type: "ge", x: 3 }), 1, 1e-14)
    assert.equal(chiSquareCdf(5, 0), 0)
    assert.equal(chiSquareUpper(5, -1), 1)
    assert.equal(chiSquarePdf(5, -1), 0)
  })
})

suite("Intervalo de confianza de la varianza", () => {
  test("n = 25, s² = 16, 95 %", () => {
    const ic = varianceInterval({ variance: 16, n: 25, confidence: 0.95 })
    assert.equal(ic.df, 24)
    close(ic.chiLower, 12.401150217444432, 1e-10)
    close(ic.chiUpper, 39.364077026603894, 1e-10)
    close(ic.varianceLower, 9.755087099856976, 1e-10)
    close(ic.varianceUpper, 30.964869650545435, 1e-10)
    close(ic.sdLower, 3.123313480881638, 1e-10)
    close(ic.sdUpper, 5.5646086700275195, 1e-10)
  })
  test("n = 11, s² = 9, 90 %", () => {
    const ic = varianceInterval({ variance: 9, n: 11, confidence: 0.9 })
    close(ic.varianceLower, 4.916142072687664, 1e-10)
    close(ic.varianceUpper, 22.840905446748433, 1e-10)
  })
  test("el intervalo contiene a s² y es asimétrico", () => {
    const ic = varianceInterval({ variance: 16, n: 25, confidence: 0.95 })
    assert.ok(ic.varianceLower < 16 && 16 < ic.varianceUpper)
    assert.ok(ic.varianceUpper - 16 > 16 - ic.varianceLower)
  })
})

const a = { mean: 52, sd: 8, n: 36 }
const b = { mean: 48, sd: 10, n: 40 }
const base = { confidence: 0.95, hypothesizedDifference: 0, alternative: "two" as const }

suite("Comparación de dos medias", () => {
  test("Welch", () => {
    const r = twoMeans({ a, b, method: "welch", ...base })
    close(welchDf(a, b), 73.03503262311504, 1e-12)
    close(r.difference, 4)
    close(r.standardError, 2.068278940998476, 1e-12)
    close(r.df ?? NaN, 73.03503262311504, 1e-12)
    close(r.intervalCritical, 1.9929810206105505, 1e-8)
    close(r.lower, -0.12204067473845104, 1e-7)
    close(r.upper, 8.12204067473845, 1e-8)
    close(r.statistic, 1.933975113660913, 1e-12)
    close(r.pValue, 0.05699102025807512, 1e-8)
    assert.equal(r.reject, false)
    assert.equal(r.kind, "t")
  })
  test("varianzas iguales (combinada)", () => {
    const r = twoMeans({ a, b, method: "pooled", ...base })
    assert.equal(r.df, 74)
    close(r.pooledSd ?? NaN, Math.sqrt(((35 * 64) + 39 * 100) / 74), 1e-12)
    close(r.standardError, 2.092636884203547, 1e-12)
    close(r.lower, -0.16967001139553606, 1e-7)
    close(r.upper, 8.169670011395535, 1e-8)
    close(r.pValue, 0.05981739741424319, 1e-8)
  })
  test("σ conocidas (normal): se rechaza donde la t no", () => {
    const r = twoMeans({ a, b, method: "z", ...base })
    assert.equal(r.kind, "z")
    assert.equal(r.df, null)
    close(r.lower, -0.05375223433965548, 1e-9)
    close(r.upper, 8.053752234339655, 1e-9)
    close(r.pValue, 0.05311618772243041, 1e-9)
    assert.equal(r.reject, false)
  })
  test("muestras pequeñas con varianza combinada y cola izquierda", () => {
    const r = twoMeans({ a: { mean: 20.5, sd: 4, n: 12 }, b: { mean: 23, sd: 5, n: 15 }, method: "pooled", ...base, alternative: "less" })
    assert.equal(r.df, 25)
    close(r.statistic, -1.4072508232701173, 1e-12)
    close(r.pValue, 0.085832466995309, 1e-8)
    close(r.testCritical, -1.7081407612519026, 1e-7)
    assert.deepEqual(r.rejection, [[-Infinity, r.testCritical]])
    assert.equal(r.reject, false)
  })
  test("cola derecha y diferencia bajo H₀ distinta de 0", () => {
    const right = twoMeans({ a, b, method: "welch", ...base, alternative: "greater" })
    close(right.pValue, 0.02849551012903756, 1e-8)
    close(right.testCritical, 1.6659859521111726, 1e-8)
    assert.equal(right.reject, true)
    const shifted = twoMeans({ a, b, method: "welch", ...base, hypothesizedDifference: 1 })
    close(shifted.statistic, 1.4504813352456847, 1e-12)
    close(shifted.pValue, 0.1512056647053709, 1e-8)
  })
  test("la región de rechazo y el p-valor dan la misma decisión", () => {
    for (const method of ["welch", "pooled", "z"] as const)
      for (const alternative of ["two", "less", "greater"] as const)
        for (const mean of [40, 49, 50, 52, 60]) {
          const r = twoMeans({ a: { mean, sd: 8, n: 36 }, b, method, confidence: 0.95, hypothesizedDifference: 0, alternative })
          const inRegion = r.rejection.some(([from, to]) => r.statistic > from && r.statistic < to)
          assert.equal(inRegion, r.reject, `${method} ${alternative} ${mean}`)
        }
  })
  test("el IC no contiene 0 exactamente cuando el contraste bilateral rechaza", () => {
    for (const mean of [45, 48.5, 50, 53, 56]) {
      const r = twoMeans({ a: { mean, sd: 8, n: 36 }, b, method: "welch", ...base })
      assert.equal(r.reject, !(r.lower <= 0 && 0 <= r.upper))
    }
  })
})

suite("Tamaño de muestra", () => {
  test("media", () => {
    const r = meanSampleSize({ sigma: 15, error: 2, confidence: 0.95, population: null })
    close(r.exact, 216.08205866404444, 1e-10)
    assert.equal(r.n, 217)
    assert.equal(r.adjusted, null)
  })
  test("proporción en el peor caso (p = 0,5)", () => {
    const r = proportionSampleSize({ p: 0.5, error: 0.03, confidence: 0.95, population: null })
    close(r.exact, 1067.0718946372565, 1e-10)
    assert.equal(r.n, 1068)
    assert.equal(proportionSampleSize({ p: 0.5, error: 0.03, confidence: 0.99, population: null }).n, 1844)
  })
  test("proporción con p conocida y otro nivel", () => {
    const r = proportionSampleSize({ p: 0.2, error: 0.04, confidence: 0.9, population: null })
    close(r.exact, 270.5543454095411, 1e-10)
    assert.equal(r.n, 271)
  })
  test("población finita", () => {
    const r = proportionSampleSize({ p: 0.5, error: 0.03, confidence: 0.95, population: 5000 })
    assert.equal(r.n, 1068)
    assert.equal(r.adjusted, 880)
  })
  test("el mínimo es 1", () => {
    assert.equal(meanSampleSize({ sigma: 1e-6, error: 1, confidence: 0.95, population: null }).n, 1)
  })
})
