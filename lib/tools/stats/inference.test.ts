// Pruebas de la t de Student, los intervalos de confianza y el contraste de la media. Valores de
// referencia obtenidos aparte: integración numérica de la densidad t y `statistics.NormalDist` en
// Python, fórmulas cerradas de la t con 1, 2 y 3 grados y tablas de la t de Student.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { criticalValue, meanInterval, meanTest, proportionInterval } from "./inference.ts"
import { parseConfidence, parseIntegerIn, parseOpenProbability, parsePositive } from "./inputs.ts"
import { studentCdf, studentPdf, studentQuantile, studentQuery, studentRange } from "./student.ts"

function close(actual: number, expected: number, relative = 1e-10) {
  const tolerance = Math.abs(expected) * relative
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} no es ${expected} (±${tolerance})`)
}

suite("t de Student", () => {
  test("fórmulas cerradas con 1, 2 y 3 grados de libertad", () => {
    for (const t of [-5, -1, 0.3, 2, 12.7]) {
      close(studentCdf(1, t), 0.5 + Math.atan(t) / Math.PI, 1e-12)
      close(studentCdf(2, t), 0.5 + t / (2 * Math.sqrt(2 + t * t)), 1e-12)
      close(studentCdf(3, t), 0.5 + (1 / Math.PI) * ((t / Math.sqrt(3)) / (1 + (t * t) / 3) + Math.atan(t / Math.sqrt(3))), 1e-12)
    }
  })
  test("integración numérica de la densidad", () => {
    close(studentCdf(35, 1.5), 0.9287090778847631)
    close(studentCdf(10, -2.3), 0.02212715664213999)
    close(studentCdf(4, 0.7), 0.7387499172032737)
  })
  test("cuantiles de las tablas", () => {
    close(studentQuantile(5, 0.975), 2.570582, 1e-6)
    close(studentQuantile(10, 0.975), 2.228139, 1e-6)
    close(studentQuantile(20, 0.975), 2.085963, 1e-6)
    close(studentQuantile(30, 0.975), 2.042272, 1e-6)
    close(studentQuantile(120, 0.975), 1.97993, 1e-6)
    close(studentQuantile(10, 0.95), 1.812461, 1e-6)
    close(studentQuantile(10, 0.995), 3.169273, 1e-6)
    close(studentQuantile(1, 0.995), 63.656741, 1e-6)
    close(studentQuantile(24, 0.975), 2.063898561628024, 1e-9)
    close(studentQuantile(14, 0.95), 1.761310135774917, 1e-9)
    close(studentQuantile(7, 0.995), 3.499483297351418, 1e-9)
    assert.equal(studentQuantile(8, 0.5), 0)
  })
  test("el cuantil deshace la función de distribución", () => {
    for (const df of [1, 2, 7, 30, 500]) for (const p of [0.001, 0.2, 0.9, 0.999]) close(studentCdf(df, studentQuantile(df, p)), p, 1e-9)
  })
  test("con muchos grados se parece a la normal", () => {
    close(studentQuantile(1_000_000, 0.975), 1.959964, 1e-5)
  })
  test("consultas, cola derecha y densidad", () => {
    close(studentQuery(35, { type: "ge", x: 1.5 }), 1 - 0.9287090778847631, 1e-9)
    close(studentQuery(10, { type: "le", x: -2.3 }), 0.02212715664213999)
    close(studentRange(10, -1, 1), 1 - 2 * studentCdf(10, -1), 1e-12)
    close(studentRange(10, 2, 3), studentCdf(10, -2) - studentCdf(10, -3), 1e-12)
    close(studentQuery(5, { type: "between", a: -1, b: 1 }) + 2 * studentQuery(5, { type: "ge", x: 1 }), 1, 1e-12)
    // Densidad de la t con 1 grado: 1/(π(1+x²)).
    close(studentPdf(1, 2), 1 / (Math.PI * 5), 1e-12)
  })
})

suite("intervalo de confianza de la media", () => {
  test("σ desconocida (t) y conocida (z)", () => {
    const t = meanInterval({ mean: 50, sd: 10, n: 25, confidence: 0.95, sigmaKnown: false })
    assert.equal(t.kind, "t")
    assert.equal(t.df, 24)
    close(t.standardError, 2)
    close(t.critical, 2.063898561628024, 1e-9)
    close(t.margin, 4.127797123256048, 1e-9)
    close(t.lower, 45.872202876743955, 1e-9)
    close(t.upper, 54.127797123256045, 1e-9)
    const z = meanInterval({ mean: 50, sd: 10, n: 25, confidence: 0.95, sigmaKnown: true })
    assert.equal(z.kind, "z")
    assert.equal(z.df, null)
    close(z.critical, 1.9599639845400536, 1e-10)
    close(z.lower, 46.080072030919894, 1e-10)
    close(z.upper, 53.919927969080106, 1e-10)
  })
  test("más confianza, intervalo más ancho", () => {
    const widths = [0.9, 0.95, 0.99].map((confidence) => meanInterval({ mean: 0, sd: 1, n: 10, confidence, sigmaKnown: false }).margin)
    assert.ok(widths[0] < widths[1] && widths[1] < widths[2])
  })
  test("valores críticos", () => {
    close(criticalValue("z", 0.975, 10), 1.959964, 1e-6)
    close(criticalValue("t", 0.975, 11), 2.228139, 1e-6)
  })
})

suite("intervalo de confianza de la proporción", () => {
  test("Wald y Wilson con 45 de 100", () => {
    const interval = proportionInterval({ successes: 45, n: 100, confidence: 0.95 })
    close(interval.proportion, 0.45)
    close(interval.wald.margin, 0.09750697708993934, 1e-10)
    close(interval.wald.lower, 0.3524930229100607, 1e-10)
    close(interval.wald.upper, 0.5475069770899393, 1e-10)
    assert.equal(interval.wald.clipped, false)
    close(interval.wilson.center, 0.4518496749103492, 1e-10)
    close(interval.wilson.lower, 0.3561453797951198, 1e-10)
    close(interval.wilson.upper, 0.5475539700255786, 1e-10)
    assert.equal(interval.normalApproximationOk, true)
  })
  test("proporción pequeña: Wald se sale de [0, 1] y Wilson no", () => {
    const interval = proportionInterval({ successes: 1, n: 12, confidence: 0.95 })
    assert.equal(interval.wald.lower, 0)
    assert.equal(interval.wald.clipped, true)
    close(interval.wald.upper, 0.23971022075206433, 1e-10)
    close(interval.wilson.lower, 0.014865094404917123, 1e-10)
    close(interval.wilson.upper, 0.3538799111411169, 1e-10)
    assert.equal(interval.normalApproximationOk, false)
  })
  test("0 y n éxitos", () => {
    const none = proportionInterval({ successes: 0, n: 20, confidence: 0.95 })
    assert.equal(none.wald.lower, 0)
    assert.equal(none.wald.upper, 0)
    assert.ok(none.wilson.upper > 0.1 && none.wilson.upper < 0.2)
    const all = proportionInterval({ successes: 20, n: 20, confidence: 0.95 })
    close(all.wilson.upper, 1, 1e-12)
  })
})

suite("contraste de la media", () => {
  test("t bilateral: 52 frente a 50, s = 8, n = 36", () => {
    const test = meanTest({ mean: 52, mu0: 50, sd: 8, n: 36, sigmaKnown: false, alternative: "two", alpha: 0.05 })
    assert.equal(test.kind, "t")
    assert.equal(test.df, 35)
    close(test.statistic, 1.5)
    close(test.pValue, 0.14258184423047382, 1e-9)
    assert.equal(test.reject, false)
    assert.deepEqual(test.rejection, [[-Infinity, -test.critical], [test.critical, Infinity]])
  })
  test("z unilateral derecha: 103 frente a 100, σ = 12, n = 64", () => {
    const right = meanTest({ mean: 103, mu0: 100, sd: 12, n: 64, sigmaKnown: true, alternative: "greater", alpha: 0.05 })
    close(right.statistic, 2)
    close(right.pValue, 0.02275013194817921, 1e-10)
    close(right.critical, 1.6448536269514722, 1e-10)
    assert.equal(right.reject, true)
    const two = meanTest({ mean: 103, mu0: 100, sd: 12, n: 64, sigmaKnown: true, alternative: "two", alpha: 0.05 })
    close(two.pValue, 0.04550026389635842, 1e-10)
    assert.equal(two.reject, true)
    const left = meanTest({ mean: 103, mu0: 100, sd: 12, n: 64, sigmaKnown: true, alternative: "less", alpha: 0.05 })
    close(left.pValue, 0.9772498680518208, 1e-10)
    assert.equal(left.reject, false)
    close(left.critical, -1.6448536269514722, 1e-10)
  })
  test("t unilateral izquierda: 48 frente a 50, s = 6, n = 16", () => {
    const test = meanTest({ mean: 48, mu0: 50, sd: 6, n: 16, sigmaKnown: false, alternative: "less", alpha: 0.05 })
    close(test.statistic, -4 / 3)
    close(test.pValue, 0.10115929173681942, 1e-9)
    close(test.critical, -1.7530503556925705, 1e-9)
    assert.equal(test.reject, false)
    assert.deepEqual(test.rejection, [[-Infinity, test.critical]])
    const two = meanTest({ mean: 48, mu0: 50, sd: 6, n: 16, sigmaKnown: false, alternative: "two", alpha: 0.05 })
    close(two.pValue, 0.20231858347363885, 1e-9)
    close(two.critical, 2.13144954555983, 1e-9)
  })
  test("rechazar equivale a que el estadístico caiga en la región crítica", () => {
    for (const mean of [45, 49, 50.5, 53, 57]) {
      for (const alternative of ["two", "less", "greater"] as const) {
        const result = meanTest({ mean, mu0: 50, sd: 5, n: 20, sigmaKnown: false, alternative, alpha: 0.05 })
        const inRegion = result.rejection.some(([from, to]) => result.statistic > from && result.statistic < to)
        assert.equal(result.reject, inRegion, `${mean} ${alternative}`)
      }
    }
  })
  test("si la media coincide, p = 1 en el bilateral", () => {
    close(meanTest({ mean: 50, mu0: 50, sd: 5, n: 20, sigmaKnown: false, alternative: "two", alpha: 0.05 }).pValue, 1)
  })
})

suite("validación de campos", () => {
  test("nivel de confianza", () => {
    assert.deepEqual(parseConfidence("95"), { ok: true, value: 0.95 })
    assert.deepEqual(parseConfidence("0,99"), { ok: true, value: 0.99 })
    assert.deepEqual(parseConfidence("95/100"), { ok: true, value: 0.95 })
    for (const text of ["", "0", "100", "-5", "abc", "150"]) assert.equal(parseConfidence(text).ok, false, text)
  })
  test("enteros, positivos y probabilidades", () => {
    assert.deepEqual(parseIntegerIn("25", "n", 2, 1000), { ok: true, value: 25 })
    assert.equal(parseIntegerIn("1", "n", 2, 1000).ok, false)
    assert.equal(parseIntegerIn("2,5", "n", 2, 1000).ok, false)
    assert.equal(parseIntegerIn("5000", "n", 2, 1000).ok, false)
    assert.equal(parsePositive("0", "s").ok, false)
    assert.equal(parsePositive("1,5", "s").ok, true)
    assert.equal(parseOpenProbability("0,05", "α").ok, true)
    assert.equal(parseOpenProbability("1", "α").ok, false)
  })
})
