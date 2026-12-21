// Sucesiones y series de matrices (tema 4 de ANM). Referencias: formas cerradas de f(A) para matrices diagonales,
// nilpotentes y de rotación.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { parseMatrix, type Matrix } from "../algebra/matrix.ts"
import { convergenceConditions, coefficient, estimateLimit, matrixSeries, neumannTable, parseSequence, powerTable, sequenceAt, seriesChecks, termsForTolerance, type SeriesFunction } from "./matrix-series.ts"
import { spectralRadius } from "./iterative.ts"
import { toReal } from "./vector-norms.ts"

const matrix = (text: string): Matrix => {
  const parsed = parseMatrix(text)
  if (!parsed.ok) throw new Error(parsed.error)
  return parsed.value
}

function close(actual: number, expected: number, relative = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= Math.max(Math.abs(expected) * relative, 1e-12), `${actual} no es ${expected}`)
}

suite("potencias y Aᵏ → 0", () => {
  const a = matrix("0,5 10\n0 0,5")
  test("la joroba: ‖A‖∞ > 1 pero ρ = 0,5", () => {
    const { rows, radius } = powerTable(a, [1, 2, 5, 10, 40])
    close(radius, 0.5, 1e-7)
    close(rows[0].infinity, 10.5)
    // A^k = (0,5^k, 10k·0,5^{k−1}; 0, 0,5^k)
    for (const row of rows) close(row.infinity, 0.5 ** row.k + 10 * row.k * 0.5 ** (row.k - 1), 1e-9)
    assert.ok(rows[2].infinity > 1 && rows[3].infinity < 1 && rows[4].infinity < 1e-5)
    close(rows[4].radiusPower, 0.5 ** 40, 1e-6)
  })
  test("condiciones equivalentes", () => {
    const report = convergenceConditions(a)
    assert.ok(report.radiusBelowOne)
    assert.ok(!report.anyInducedBelowOne)
    assert.ok(!report.below.one && !report.below.two && !report.below.infinity && !report.below.frobenius)
    assert.ok(report.firstBelowOne! >= 7 && report.firstBelowOne! <= 9, String(report.firstBelowOne))
    assert.ok(report.atLimit < 1e-30)
    const good = convergenceConditions(matrix("0,5 0,1\n0 0,25"))
    assert.ok(good.anyInducedBelowOne && good.below.infinity && good.below.one && good.radiusBelowOne)
    const bad = convergenceConditions(matrix("1 1\n0 1"))
    assert.ok(!bad.radiusBelowOne)
    assert.ok(bad.atLimit > 1)
  })
})

suite("sucesiones con entradas en función de k", () => {
  test("el ejemplo (1/2)ᵏ·I", () => {
    const parsed = parseSequence("(1/2)^k; 0\n0; (1/2)^k")
    assert.ok(parsed.ok)
    if (!parsed.ok) return
    assert.deepEqual(sequenceAt(parsed.entries, 3), [[0.125, 0], [0, 0.125]])
    const { limit, converges } = estimateLimit(parsed.entries)
    assert.ok(converges)
    assert.ok(limit!.flat().every((value) => Math.abs(value) < 1e-9))
  })
  test("límite con e y entradas que no convergen", () => {
    const parsed = parseSequence("(1+1/k)^k; 1/k\n0; 2^(-k)")
    assert.ok(parsed.ok)
    if (!parsed.ok) return
    const { limit, converges } = estimateLimit(parsed.entries)
    assert.ok(converges)
    close(limit![0][0], Math.E, 1e-5)
    assert.ok(Math.abs(limit![0][1]) < 1e-5)
    const diverging = parseSequence("k; 0\n0; 1")
    assert.ok(diverging.ok)
    if (diverging.ok) assert.ok(!estimateLimit(diverging.entries).converges)
    const oscillating = parseSequence("(-1)^k; 0\n0; 1")
    assert.ok(oscillating.ok)
    if (oscillating.ok) assert.ok(!estimateLimit(oscillating.entries).converges)
  })
  test("la variable k va pegada a números y no toca las funciones", () => {
    const parsed = parseSequence("2k; sin(k)\n0; 1")
    assert.ok(parsed.ok)
    if (!parsed.ok) return
    close(sequenceAt(parsed.entries, 3)[0][0], 6)
    close(sequenceAt(parsed.entries, 2)[0][1], Math.sin(2))
    assert.ok(!parseSequence("1; 2\n3").ok)
    assert.ok(!parseSequence("1; $").ok)
  })
})

suite("serie de Neumann", () => {
  test("el ejemplo con ‖A‖ = 0,5", () => {
    const a = matrix("1/2 0\n0 1/2")
    const { rows, exact, normA } = neumannTable(a, "infinity", [0, 1, 2, 5, 10])
    close(normA, 0.5)
    close(exact![0][0], 2)
    for (const row of rows) {
      // Σ_{k≤p} (0,5)^k = 2 − 2·0,5^{p+1}: el error es 2·0,5^{p+1} y la cota 0,5^{p+1}/0,5 = 2·0,5^{p+1}.
      close(row.error, 2 * 0.5 ** (row.p + 1), 1e-9)
      close(row.bound!, 2 * 0.5 ** (row.p + 1), 1e-9)
    }
  })
  test("la cota nunca es menor que el error", () => {
    const a = matrix("0,2 0,3\n-0,1 0,4")
    for (const norm of ["one", "two", "infinity", "frobenius"] as const) {
      const { rows, normA } = neumannTable(a, norm, [0, 1, 2, 3, 5, 8, 15])
      if (normA >= 1) continue
      for (const row of rows) assert.ok(row.error <= row.bound! * (1 + 1e-9) + 1e-15, `${norm} p = ${row.p}`)
    }
  })
  test("p necesario para ε", () => {
    // ‖A‖ = 0,5: 0,5^{p}·2·0,5 < ε.
    const p = termsForTolerance(0.5, 1e-6)!
    assert.ok(0.5 ** (p + 1) / 0.5 < 1e-6)
    assert.ok(p === 0 || 0.5 ** p / 0.5 >= 1e-6)
    assert.equal(termsForTolerance(1.2, 1e-3), null)
    assert.equal(termsForTolerance(0, 1e-3), 0)
  })
  test("sin inversa de I − A: error NaN, sin cota", () => {
    const { exact } = neumannTable(matrix("1 0\n0 0"), "infinity", [0, 1])
    assert.equal(exact, null)
  })
})

suite("f(A) = Σ aₖAᵏ", () => {
  const rho = (m: string) => spectralRadius(matrix(m))
  test("coeficientes", () => {
    assert.deepEqual([0, 1, 2, 3].map((k) => coefficient("geometrica", k)), [1, 1, 1, 1])
    close(coefficient("exp", 4), 1 / 24)
    assert.deepEqual([0, 1, 2, 3, 4, 5].map((k) => coefficient("sin", k)), [0, 1, 0, -1 / 6, 0, 1 / 120])
    assert.deepEqual([0, 1, 2, 3, 4].map((k) => coefficient("cos", k)), [1, 0, -0.5, 0, 1 / 24])
    assert.deepEqual([0, 1, 2, 3].map((k) => coefficient("ln", k)), [0, 1, -0.5, 1 / 3])
  })
  test("exponencial de una nilpotente y de una rotación", () => {
    const nilpotent = matrixSeries([[0, 1], [0, 0]], "exp", 0)
    assert.deepEqual(nilpotent.value, [[1, 1], [0, 1]])
    const t = 0.7
    const rotation = matrixSeries([[0, -t], [t, 0]], "exp", t)
    close(rotation.value[0][0], Math.cos(t))
    close(rotation.value[1][0], Math.sin(t))
    assert.ok(rotation.converges)
  })
  test("seno y coseno de una diagonal", () => {
    const sin = matrixSeries([[1, 0], [0, 2]], "sin", 2)
    close(sin.value[0][0], Math.sin(1))
    close(sin.value[1][1], Math.sin(2))
    const cos = matrixSeries([[1, 0], [0, 2]], "cos", 2)
    close(cos.value[1][1], Math.cos(2))
  })
  test("geometrica y logaritmo dentro y fuera del radio de convergencia", () => {
    const inside = matrixSeries([[0.5, 0], [0, 0.25]], "geometrica", 0.5)
    assert.ok(inside.converges)
    close(inside.value[0][0], 2)
    close(inside.value[1][1], 4 / 3)
    const ln = matrixSeries([[0.5, 0.1], [0, -0.3]], "ln", rho("1/2 1/10\n0 -3/10"))
    close(ln.value[0][0], Math.log(1.5))
    close(ln.value[1][1], Math.log(0.7))
    const outside = matrixSeries([[1.5, 0], [0, 0.5]], "geometrica", 1.5, 100)
    assert.ok(!outside.converges)
  })
  test("las identidades de cada serie se cumplen", () => {
    const a = toReal(matrix("0,3 0,2\n-0,1 0,4"))
    const radius = spectralRadius(matrix("0,3 0,2\n-0,1 0,4"))
    for (const f of ["exp", "sin", "cos", "geometrica", "ln"] as SeriesFunction[]) {
      const { value } = matrixSeries(a, f, radius)
      for (const check of seriesChecks(a, f, value)) assert.ok(check.error < 1e-10, `${f}: ${check.label} → ${check.error}`)
    }
  })
})
