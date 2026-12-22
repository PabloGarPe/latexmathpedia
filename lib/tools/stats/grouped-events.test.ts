import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { twoEvents, threeEvents } from "./events.ts"
import { grouped, parseClasses, quantile } from "./grouped.ts"

const near = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} ≠ ${b}`)
const parse = (cell: string) => {
  const v = Number(cell.replace(",", "."))
  return Number.isFinite(v) ? v : null
}

suite("datos agrupados", () => {
  const classes = parseClasses("0 10 5\n10 20 12\n20 30 8\n30 40 5", parse)
  test("media, mediana y moda con el cálculo a mano", () => {
    assert.ok(classes.ok)
    const r = grouped(classes.value)
    assert.equal(r.n, 30)
    near(r.mean, 580 / 30)
    near(r.median, 10 + ((15 - 5) / 12) * 10)
    near(r.mode, 10 + (7 / 11) * 10)
    assert.deepEqual(r.modalClasses, [1])
    near(r.rows[3].cumulativeRelative, 1)
    near(r.rows.reduce((s, x) => s + x.relative, 0), 1)
  })
  test("varianza: Σ nᵢ(xᵢ − x̄)²/n", () => {
    assert.ok(classes.ok)
    const r = grouped(classes.value)
    const expected = (5 * (5 - 580 / 30) ** 2 + 12 * (15 - 580 / 30) ** 2 + 8 * (25 - 580 / 30) ** 2 + 5 * (35 - 580 / 30) ** 2) / 30
    near(r.variance, expected)
    near(r.sampleVariance!, (expected * 30) / 29)
  })
  test("el cuantil 0,25 y 0,75 y la monotonía", () => {
    assert.ok(classes.ok)
    const r = grouped(classes.value)
    near(quantile(r.rows, 0.25), 10 + ((7.5 - 5) / 12) * 10)
    near(quantile(r.rows, 0.75), 20 + ((22.5 - 17) / 8) * 10)
    assert.ok(quantile(r.rows, 0.1) < quantile(r.rows, 0.9))
  })
  test("con amplitudes distintas la moda usa la densidad", () => {
    const c = parseClasses("0 10 10\n10 30 30", parse)
    assert.ok(c.ok)
    const r = grouped(c.value)
    assert.equal(r.equalWidths, false)
    // Densidades 1 y 1,5: la clase modal es la segunda aunque tenga más frecuencia absoluta que la primera.
    assert.deepEqual(r.modalClasses, [1])
  })
  test("errores de lectura", () => {
    assert.ok(!parseClasses("0 10 5", parse).ok)
    assert.ok(!parseClasses("0 10 5\n5 20 3", parse).ok)
    assert.ok(!parseClasses("10 0 5\n10 20 3", parse).ok)
    assert.ok(!parseClasses("0 10 -5\n10 20 3", parse).ok)
  })
})

suite("sucesos", () => {
  test("dos sucesos: inclusión–exclusión y condicionadas", () => {
    const r = twoEvents({ pA: 0.5, pB: 0.4, pAB: 0.2 })
    near(r.union, 0.7)
    near(r.neither, 0.3)
    near(r.aGivenB!, 0.5)
    near(r.bGivenA!, 0.4)
    assert.equal(r.independent, true)
    assert.equal(r.valid, true)
    near(r.exactlyOne, r.onlyA + r.onlyB)
  })
  test("cotas de Fréchet", () => {
    assert.equal(twoEvents({ pA: 0.7, pB: 0.6, pAB: 0.1 }).valid, false)
    assert.equal(twoEvents({ pA: 0.3, pB: 0.6, pAB: 0.4 }).valid, false)
    const r = twoEvents({ pA: 0.7, pB: 0.6, pAB: 0.3 })
    near(r.minAB, 0.3)
    assert.equal(r.valid, true)
    assert.equal(twoEvents({ pA: 0.3, pB: 0.4, pAB: 0 }).incompatible, true)
  })
  test("tres sucesos independientes: las 8 regiones suman 1", () => {
    const [a, b, c] = [0.5, 0.4, 0.2]
    const r = threeEvents({ pA: a, pB: b, pC: c, pAB: a * b, pAC: a * c, pBC: b * c, pABC: a * b * c })
    near(r.atoms.reduce((s, x) => s + x.probability, 0), 1)
    near(r.union, 1 - (1 - a) * (1 - b) * (1 - c))
    assert.equal(r.mutuallyIndependent, true)
    assert.equal(r.valid, true)
  })
  test("independientes dos a dos pero no en conjunto (ejemplo clásico de Bernstein)", () => {
    // Dos monedas: A = 1ª cara, B = 2ª cara, C = ambas iguales.
    const r = threeEvents({ pA: 0.5, pB: 0.5, pC: 0.5, pAB: 0.25, pAC: 0.25, pBC: 0.25, pABC: 0.25 })
    assert.equal(r.pairwiseIndependent, true)
    assert.equal(r.mutuallyIndependent, false)
    assert.equal(r.conditionsMet, 3)
    assert.equal(r.valid, true)
  })
})
