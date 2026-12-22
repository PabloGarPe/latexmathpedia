import assert from "node:assert/strict"
import { test } from "node:test"
import { oneWayAnova } from "../tools/stats/anova.ts"
import { power } from "../tools/stats/power.ts"
import { byRatio, CELLS, COIN, coinLikelihood, cutFor, F_CRITICAL, FAMILIES, fExperiments, fTail, groupsOf, intervals, likelihood, maxDistance, meanSquares, normals, plausible, RESIDUALS, spend, TARGETS, TOSSES, typeOne, typeTwo } from "./inference.ts"

const near = (a: number, b: number, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ≠ ${b}`)

test("de muchos intervalos aciertan los que dice la confianza, y no depende de n", () => {
  const zs = normals(1, 20000)
  for (const confidence of [0.8, 0.95, 0.99]) {
    const some = intervals(zs, 4, confidence)
    near(some.filter(({ hit }) => hit).length / zs.length, confidence, 0.008)
    assert.deepEqual(some.map(({ hit }) => hit), intervals(zs, 100, confidence).map(({ hit }) => hit))
  }
  const [{ low, high }] = intervals([0], 16, 0.95)
  near(high - low, 2 * 1.959964 * 0.5, 1e-5)
})

test("ningún parámetro explica los datos mejor que el estimador", () => {
  for (const family of FAMILIES) {
    const best = likelihood(family, family.mle)
    for (let i = 0; i <= 400; i++) assert.ok(likelihood(family, family.theta[0] + ((family.theta[1] - family.theta[0]) * i) / 400) <= best * (1 + 1e-12), family.id)
    near(family.ungrip(family.grip(family.mle)), family.mle)
  }
})

test("con más tiradas el pico se estrecha y rodea al valor real", () => {
  const heads = (n: number) => TOSSES.slice(0, n).filter(Boolean).length
  assert.equal(heads(5), 0)
  near(coinLikelihood(5, 0, 0.25), 243 / 1024)
  const widths = [5, 50, 500].map((n) => plausible(n, heads(n))).map(([a, b]) => b - a)
  assert.ok(widths[1] < 0.2 && widths[2] < widths[1])
  near(heads(1000) / 1000, COIN, 0.03)
  near(coinLikelihood(50, heads(50), plausible(50, heads(50))[1]), 0.5, 1e-9)
})

test("errores del contraste, contra la herramienta de potencia", () => {
  for (const n of [1, 4, 16]) {
    const cut = cutFor(0.05, n)
    near(typeOne(cut, n), 0.05, 1e-9)
    near(1 - typeTwo(cut, n, 1), power({ mu0: 0, mu1: 1, sigma: 1, n, alpha: 0.05, alternative: "greater" }).power, 1e-9)
  }
})

test("comprar por cociente da la cola derecha, y ninguna otra compra da más", () => {
  near(CELLS.reduce((sum, { cost }) => sum + cost, 0), 1)
  const best = byRatio(0.05)
  assert.deepEqual(best, [8, 9, 10, 11])
  const { cost, gain } = spend(best)
  near(cost, 0.05, 1e-9)
  for (let mask = 0; mask < 1 << CELLS.length; mask++) {
    const other = spend(CELLS.map((_, i) => i).filter((i) => mask & (1 << i)))
    if (other.cost <= 0.05 + 1e-9) assert.ok(other.gain <= gain + 1e-9)
  }
})

test("la ojiva se acerca a F si los datos son suyos", () => {
  const { F } = TARGETS[1]
  const zs = normals(3, 2000)
  assert.ok(maxDistance(zs.map((z) => 2.5 + 0.7 * z), F).distance < 0.04)
  assert.ok(maxDistance(zs.map((z) => 3 + 0.7 * z), F).distance > 0.2)
  near(maxDistance([2.5], F).distance, 0.5)
})

test("F deshace lo que hace su inversa", () => {
  for (const target of TARGETS.filter(({ pdf }) => pdf)) for (const u of [0.01, 0.3, 0.77, 0.99]) near(target.F(target.inverse(u)), u, 1e-9)
  assert.deepEqual([0.1, 0.2, 0.69, 0.71].map(TARGETS[2].inverse), [1, 2, 2, 3])
})

test("ANOVA contra la herramienta, y la F sin diferencias se pasa del límite un 5 %", () => {
  for (const residuals of RESIDUALS) near(residuals.reduce((sum, x) => sum + x, 0), 0)
  const groups = groupsOf([3, 6, 6.6], 1.3)
  const expected = oneWayAnova(groups, 0.05)
  assert.ok(!("error" in expected))
  const { factor, error, f } = meanSquares(groups)
  near(factor, expected.msBetween)
  near(error, expected.msWithin)
  near(fTail(f), expected.pValue, 1e-9)
  near(F_CRITICAL, expected.fCritical, 1e-6)
  const over = (means: number[]) => fExperiments(5, 4000, means).filter((value) => value > F_CRITICAL).length / 4000
  near(over([0, 0, 0]), 0.05, 0.01)
  assert.ok(over([0, 0, 1.5]) > 0.4)
})
