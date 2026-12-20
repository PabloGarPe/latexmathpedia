import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { buildConditions, entropy, fittsIndex, fittsTime, hickEqual, hickWeighted, parseKlm, parseProbabilities, practiceTime, summarize, throughput, trialsToReach, type Trial } from "./laws.ts"

const near = (value: number, expected: number, tolerance = 1e-9) => assert.ok(Math.abs(value - expected) < tolerance, `${value} ≠ ${expected}`)

suite("Fitts", () => {
  test("índice de dificultad en las tres formulaciones", () => {
    near(fittsIndex(256, 32), Math.log2(9))
    near(fittsIndex(256, 32), 3.169925001442312)
    near(fittsIndex(256, 32, "fitts"), 4)
    near(fittsIndex(256, 32, "welford"), Math.log2(8.5))
    // Objetivo igual a la distancia: Shannon da 1 bit.
    near(fittsIndex(64, 64), 1)
  })
  test("tiempo previsto y throughput", () => {
    near(fittsTime(50, 150, fittsIndex(256, 32)), 50 + 150 * 3.169925001442312)
    near(throughput(3, 600), 5)
  })
  test("duplicar la anchura quita casi un bit", () => {
    assert.ok(fittsIndex(300, 20) - fittsIndex(300, 40) > 0.9)
  })
})

suite("Hick y la práctica", () => {
  test("Hick equiprobable", () => {
    near(hickEqual(7), 3)
    near(hickEqual(1), 1)
    near(hickEqual(15), 4)
  })
  test("Hick con probabilidades", () => {
    // 0,5·log₂3 + 2·0,25·log₂5 calculado aparte.
    near(hickWeighted([0.5, 0.25, 0.25]), 0.5 * Math.log2(3) + 0.5 * Math.log2(5))
    near(hickWeighted([0.5, 0.25, 0.25]), 1.9534, 1e-4)
    // Equiprobables reduce a log₂(n+1).
    near(hickWeighted([0.25, 0.25, 0.25, 0.25]), Math.log2(5))
    near(entropy([0.5, 0.25, 0.25]), 1.5)
    near(entropy([0.25, 0.25, 0.25, 0.25]), 2)
  })
  test("probabilidades válidas", () => {
    assert.ok(parseProbabilities([0.5, 0.5]).ok)
    const percent = parseProbabilities([50, 30, 20])
    assert.ok(percent.ok && percent.value[0] === 0.5)
    assert.equal(parseProbabilities([0.5, 0.4]).ok, false)
    assert.equal(parseProbabilities([1]).ok, false)
    assert.equal(parseProbabilities([1.5, -0.5]).ok, false)
  })
  test("ley de la práctica", () => {
    near(practiceTime(10, 0.4, 1), 10)
    near(practiceTime(10, 0.5, 4), 5)
    near(trialsToReach(10, 0.5, 5), 4)
    near(practiceTime(10, 0.4, trialsToReach(10, 0.4, 3)), 3)
  })
})

suite("KLM", () => {
  test("suma de operadores", () => {
    // Ejemplo de manual: M (1,35) + P (1,10) + BB (0,20) + H (0,40) + 5 K (5 · 0,28) = 4,45 s.
    const result = parseKlm("M P BB H 5K", 0.28)
    assert.ok(result.ok)
    if (!result.ok) return
    near(result.value.total, 1.35 + 1.1 + 0.2 + 0.4 + 5 * 0.28)
    assert.equal(result.value.operators, 9)
    assert.deepEqual(result.value.lines.map((l) => [l.operator, l.count]), [["M", 1], ["P", 1], ["BB", 1], ["H", 1], ["K", 5]])
  })
  test("velocidad de tecleo y esperas del sistema", () => {
    const result = parseKlm("2K R2,5 R(0.5) K", 0.2)
    assert.ok(result.ok)
    if (result.ok) near(result.value.total, 3 * 0.2 + 2.5 + 0.5)
  })
  test("errores", () => {
    for (const text of ["", "X", "M Q", "0K", "K-"]) assert.equal(parseKlm(text, 0.28).ok, false, text)
  })
})

suite("experimento de Fitts", () => {
  test("condiciones que caben en el área", () => {
    for (const width of [200, 320, 600, 900]) {
      const conditions = buildConditions(width)
      assert.equal(conditions.length, 6)
      for (const { d, w } of conditions) assert.ok(d + w <= Math.max(160, width), `${width}: ${d}+${w}`)
    }
  })
  test("la regresión recupera la recta con la que se generaron los tiempos", () => {
    const trials: Trial[] = []
    for (const { d, w } of buildConditions(500)) {
      for (let i = 0; i < 8; i++) trials.push({ d, w, ms: fittsTime(120, 180, fittsIndex(d, w)), hit: true })
    }
    const summary = summarize(trials)
    assert.ok(summary.fit)
    near(summary.fit!.intercept, 120, 1e-6)
    near(summary.fit!.slope, 180, 1e-6)
    near(summary.fit!.r2 ?? 0, 1, 1e-9)
    assert.equal(summary.rows.length, 6)
    assert.equal(summary.errorRate, 0)
    // Throughput de cada condición: ID/MT; la media está entre el mínimo y el máximo.
    const all = summary.rows.map((r) => r.throughput as number)
    assert.ok(summary.throughput! >= Math.min(...all) && summary.throughput! <= Math.max(...all))
  })
  test("los fallos no entran en el tiempo pero sí en la tasa de error", () => {
    const trials: Trial[] = [
      { d: 200, w: 32, ms: 500, hit: true },
      { d: 200, w: 32, ms: 700, hit: true },
      { d: 200, w: 32, ms: 5000, hit: false },
      { d: 100, w: 64, ms: 400, hit: true },
    ]
    const summary = summarize(trials)
    const row = summary.rows.find((r) => r.d === 200)!
    near(row.meanMs!, 600)
    assert.equal(row.errors, 1)
    near(summary.errorRate, 0.25)
  })
})
