// Pruebas de los cálculos contra valores de referencia obtenidos de forma independiente (suma exacta
// con fracciones y `statistics.NormalDist` de Python). Se ejecutan con `npm test` (node:test, sin
// dependencias): los módulos usan imports relativos con extensión para poder cargarse tal cual.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { binomialMean, binomialPmf, binomialQuery, binomialRange, binomialVariance } from "./binomial.ts"
import { describe, percentile } from "./descriptive.ts"
import { normalCdf, normalPdf, normalQuantile, normalQuery, normalRange, standardNormalQuantile } from "./normal.ts"
import { poissonPmf, poissonQuery, poissonRange } from "./poisson.ts"
import { erfc, standardNormalCdf } from "./special.ts"

function close(actual: number, expected: number, relative = 1e-11) {
  const tolerance = Math.abs(expected) * relative
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} no es ${expected} (±${tolerance})`)
}

suite("binomial", () => {
  test("pmf y acumuladas conocidas", () => {
    close(binomialPmf(10, 0.3, 3), 0.266827932)
    close(binomialQuery(10, 0.3, { type: "le", k: 3 }), 0.6496107184)
    close(binomialQuery(10, 0.25, { type: "ge", k: 5 }), 0.07812690734863281)
    close(binomialPmf(10, 0.25, 2), 0.2815675735473633)
    close(binomialQuery(100, 0.5, { type: "between", a: 40, b: 60 }), 0.9647997997822952)
  })
  test("cola derecha pequeña y n grande", () => {
    close(binomialQuery(1000, 0.01, { type: "ge", k: 20 }), 0.003288359787727439, 1e-10)
    close(binomialRange(5000, 0.4, 0, 2050), 0.927408621586337, 1e-10)
    close(binomialPmf(5000, 0.4, 2000), 0.011515863851307213, 1e-10)
  })
  test("las cinco comparaciones se complementan", () => {
    const eq = binomialQuery(12, 0.4, { type: "eq", k: 5 })
    close(binomialQuery(12, 0.4, { type: "lt", k: 5 }) + eq + binomialQuery(12, 0.4, { type: "gt", k: 5 }), 1)
    close(binomialQuery(12, 0.4, { type: "le", k: 5 }), binomialQuery(12, 0.4, { type: "lt", k: 5 }) + eq)
    close(binomialQuery(12, 0.4, { type: "ge", k: 5 }), binomialQuery(12, 0.4, { type: "gt", k: 5 }) + eq)
  })
  test("casos límite", () => {
    assert.equal(binomialPmf(10, 0, 0), 1)
    assert.equal(binomialPmf(10, 1, 10), 1)
    assert.equal(binomialPmf(10, 0.5, 11), 0)
    assert.equal(binomialPmf(10, 0.5, -1), 0)
    assert.equal(binomialQuery(10, 0.5, { type: "ge", k: 11 }), 0)
    close(binomialQuery(10, 0.5, { type: "ge", k: 0 }), 1)
  })
  test("media y varianza", () => {
    assert.equal(binomialMean(10, 0.25), 2.5)
    close(binomialVariance(10, 0.25), 1.875)
  })
})

suite("poisson", () => {
  test("pmf y acumuladas conocidas", () => {
    close(poissonPmf(3, 2), 0.22404180765538775)
    close(poissonQuery(3, { type: "le", k: 2 }), 0.42319008112684353)
    close(poissonQuery(3, { type: "ge", k: 5 }), 0.18473675547622792)
  })
  test("colas lejanas", () => {
    close(poissonQuery(50, { type: "ge", k: 70 }), 0.0043345998528667995, 1e-10)
    close(poissonQuery(0.5, { type: "ge", k: 10 }), 1.7096700293489033e-10, 1e-8)
  })
  test("el total es 1", () => {
    close(poissonRange(7.5, 0, Infinity), 1, 1e-12)
    close(poissonQuery(7.5, { type: "gt", k: 3 }) + poissonQuery(7.5, { type: "le", k: 3 }), 1, 1e-12)
  })
})

suite("normal", () => {
  test("función de distribución estándar", () => {
    close(standardNormalCdf(1), 0.8413447460685429)
    close(standardNormalCdf(-1), 0.15865525393145707)
    close(standardNormalCdf(1.96), 0.9750021048517795)
    close(standardNormalCdf(0.5), 0.6914624612740131)
    close(standardNormalCdf(2.5), 0.9937903346742238)
    assert.equal(standardNormalCdf(0), 0.5)
  })
  test("colas", () => {
    close(standardNormalCdf(-3), 0.0013498980316300957)
    close(standardNormalCdf(-8), 6.22096057427182e-16, 1e-9)
    close(standardNormalCdf(-10), 7.619853024160595e-24, 1e-9)
    close(standardNormalCdf(-37), 5.725571222525139e-300, 1e-8)
    assert.equal(standardNormalCdf(-40), 0)
    assert.equal(standardNormalCdf(40), 1)
  })
  test("erfc a ambos lados del cambio de método (x = 2,5)", () => {
    close(erfc(2.4999999), 0.00040695223527343607)
    close(erfc(2.5), 0.0004069520174449589)
    close(erfc(2.5000001), 0.00040695179961659073)
    close(erfc(3), 2.209049699858544e-05)
    close(erfc(5), 1.537459794428035e-12)
    close(erfc(10), 2.088487583762545e-45, 1e-9)
    close(erfc(-1) + erfc(1), 2)
  })
  test("densidad", () => {
    close(normalPdf(0, 1, 0), 0.3989422804014327)
    close(normalPdf(0, 1, 1.5), 0.12951759566589174)
    close(normalPdf(10, 2, 10), 0.3989422804014327 / 2)
  })
  test("cuantiles", () => {
    close(standardNormalQuantile(0.975), 1.9599639845400536)
    close(standardNormalQuantile(0.9), 1.2815515655446008)
    close(standardNormalQuantile(0.001), -3.090232306167813)
    close(standardNormalQuantile(1e-10), -6.361340902404056)
    close(standardNormalQuantile(0.999999), 4.753424308817089)
    assert.equal(standardNormalQuantile(0.5), 0)
    assert.ok(Number.isNaN(standardNormalQuantile(1.5)))
    assert.equal(standardNormalQuantile(0), -Infinity)
  })
  test("la inversa deshace a Φ", () => {
    for (const p of [1e-12, 0.01, 0.2, 0.5, 0.77, 0.999]) close(standardNormalCdf(standardNormalQuantile(p)), p, 1e-9)
  })
  test("N(6,5; 1,5)", () => {
    close(normalQuery(6.5, 1.5, { type: "ge", x: 8 }), 0.15865525393145707)
    close(normalQuery(6.5, 1.5, { type: "between", a: 5, b: 8 }), 0.6826894921370859)
    close(normalQuantile(6.5, 1.5, 0.9), 8.422327348316902)
    close(normalCdf(6.5, 1.5, 6.5), 0.5)
    close(normalRange(0, 1, 6, 7) + normalRange(0, 1, -Infinity, 6), standardNormalCdf(7))
  })
})

suite("estadística descriptiva", () => {
  const data = describe([4, 8, 6, 5, 3, 7, 9, 5])!
  test("medidas de posición", () => {
    assert.equal(data.n, 8)
    assert.equal(data.sum, 47)
    assert.equal(data.mean, 5.875)
    assert.equal(data.median, 5.5)
    assert.deepEqual(data.modes, [5])
    assert.equal(data.min, 3)
    assert.equal(data.max, 9)
    assert.equal(data.range, 6)
  })
  test("dispersión y cuartiles (método inclusivo)", () => {
    close(data.populationVariance, 3.609375)
    close(data.sampleVariance!, 4.125)
    close(data.populationSd, 1.899835519196333)
    close(data.sampleSd!, 2.03100960115899)
    assert.equal(data.q1, 4.75)
    assert.equal(data.q3, 7.25)
    assert.equal(data.iqr, 2.5)
  })
  test("casos especiales", () => {
    assert.equal(describe([]), null)
    const one = describe([4])!
    assert.equal(one.sampleVariance, null)
    assert.equal(one.populationVariance, 0)
    assert.deepEqual(describe([1, 2, 3])!.modes, [])
    assert.deepEqual(describe([1, 1, 2, 2, 3])!.modes, [1, 2])
    assert.equal(describe([-1, 1])!.coefficientOfVariation, null)
    assert.equal(percentile([1, 2, 3, 4], 0.5), 2.5)
  })
})
