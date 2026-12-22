import assert from "node:assert/strict"
import { test } from "node:test"
import { chance, conditioned, DENSITIES, DIE, excess, gapToNormal, grains, hits, lastExit, manyExcess, meanSquare, piles, SEQUENCES, sumLaw, total, URN, urnColumns } from "./probability.ts"
import { bayes } from "../tools/stats/probability.ts"
import { normalCdf } from "../tools/stats/normal.ts"

const near = (value: number, expected: number, tolerance = 1e-9) => assert.ok(Math.abs(value - expected) <= tolerance, `${value} no es ${expected}`)

test("condicionar es quedarse con B y volver a medir", () => {
  const columns = [{ weight: 0.01, hit: 0.95 }, { weight: 0.99, hit: 0.05 }]
  near(total(columns), 0.059)
  const report = bayes({ labels: ["E", "S"], priors: [0.01, 0.99], likelihoods: [0.95, 0.05] })
  const pieces = conditioned(columns, 1)
  pieces.forEach(({ width, height, share }, i) => {
    near(width, report.posteriors[i])
    near(share, width)
    near(height, 1)
  })
  near(pieces[0].share, 0.161, 5e-4)
  for (const t of [0, 0.3, 0.7, 1]) near(conditioned(columns, t).reduce((sum, { width }) => sum + width, 0), 1)
  conditioned(columns, 0).forEach(({ width, height }, i) => assert.deepEqual([width, height], [columns[i].weight, columns[i].hit]))
})

test("la urna de los apuntes, contando todos los pares de bolas", () => {
  const balls = URN.flatMap((count, color) => Array<number>(count).fill(color))
  const pairs = balls.flatMap((first, i) => balls.flatMap((second, j) => (i === j ? [] : [[first, second]])))
  for (const second of [0, 1, 2]) {
    const good = pairs.filter((pair) => pair[1] === second)
    const columns = urnColumns(second)
    near(total(columns), good.length / pairs.length)
    conditioned(columns, 1).forEach(({ share }, first) => near(share, good.filter((pair) => pair[0] === first).length / good.length))
  }
  near(total(urnColumns(2)), 1 / 6)
  near(conditioned(urnColumns(2), 1)[1].share, 2 / 5)
})

test("la suma se aleja, la media se acerca y con raíz de n se queda igual", () => {
  const paths = manyExcess(100, 400, 400)
  const spread = (n: number, by: number) => Math.sqrt(paths.reduce((sum, path) => sum + (path[n - 1] / by) ** 2, 0) / paths.length)
  for (const n of [25, 100, 400]) near(spread(n, Math.sqrt(n)), DIE.sigma, 0.2)
  assert.ok(spread(400, 1) > 3 * spread(25, 1))
  assert.ok(spread(400, 400) < spread(25, 25) / 3)
})

test("la última salida de la banda", () => {
  const path = excess(3, 500)
  const last = lastExit(path, 0.2)
  assert.ok(last > 0 && last < 500)
  assert.ok(Math.abs(path[last - 1]) / last > 0.2)
  for (let n = last + 1; n <= 500; n++) assert.ok(Math.abs(path[n - 1]) / n <= 0.2)
  assert.equal(lastExit(path, 3), 0)
})

test("sumar copias da una distribución con su media y su varianza, y cada vez más normal", () => {
  const cdf = (z: number) => normalCdf(0, 1, z)
  near(sumLaw([1, 1, 1, 1, 1, 1], 2).p[5], 6 / 36)
  for (const weights of [[1, 1, 1, 1, 1, 1], [1, 0.3, 0.12, 0.08, 0.08, 0.08], [1, 0.08, 0.08, 0.08, 0.08, 1]]) {
    const one = sumLaw(weights, 1)
    for (const n of [2, 5, 30]) {
      const law = sumLaw(weights, n)
      near(law.p.reduce((sum, value) => sum + value, 0), 1)
      near(law.mean, n * one.mean, 1e-8)
      near(law.sd, Math.sqrt(n) * one.sd, 1e-8)
    }
    assert.ok(gapToNormal(sumLaw(weights, 30), cdf) < 0.03)
    assert.ok(gapToNormal(one, cdf) > 2 * gapToNormal(sumLaw(weights, 30), cdf))
  }
})

test("las densidades suman 1 y sus marginales salen de integrar los cortes", () => {
  const integral = (f: (x: number) => number, from: number, to: number, count = 2000) => {
    const h = (to - from) / count
    return Array.from({ length: count }, (_, i) => f(from + (i + 0.5) * h)).reduce((sum, value) => sum + value, 0) * h
  }
  for (const { id, f, f1, f2, x, y, edges, peak, cut } of DENSITIES) {
    near(integral(f2, ...y), 1, 0.004)
    near(integral(f1, ...x), 1, 0.004)
    for (const t of [0.1, 0.35, 0.6, 0.9]) {
      const [at, across] = [cut[0] + t * (cut[1] - cut[0]), x[0] + t * (x[1] - x[0])]
      near(integral((value) => f(value, at), ...edges(at)), f2(at), 0.01)
      near(integral((value) => f(across, value), ...y), f1(across), 0.02)
      assert.ok(f(across, at) <= peak + 1e-9)
    }
    const points = grains(id, 5, 4000)
    near(points.reduce((sum, [value]) => sum + value, 0) / 4000, integral((value) => value * f1(value), ...x), 0.05)
    near(points.reduce((sum, [, value]) => sum + value, 0) / 4000, integral((value) => value * f2(value), ...y), 0.05)
  }
})

test("los montones cuentan cada grano una vez", () => {
  const values = [0.1, 0.12, 0.6, 0.11, 1.4, -0.2]
  assert.deepEqual(piles(values, [0, 1], 4), [{ bin: 0, level: 0 }, { bin: 0, level: 1 }, { bin: 2, level: 0 }, { bin: 0, level: 2 }, { bin: -1, level: 0 }, { bin: -1, level: 0 }])
})

test("las cuatro convergencias de cada sucesión", () => {
  const [shrinks, grows, sweeps] = SEQUENCES
  assert.deepEqual([1, 2, 3, 4, 7].map((n) => sweeps.at(n)), [
    { from: 0, to: 1, value: 1 },
    { from: 0, to: 0.5, value: 2 },
    { from: 0.5, to: 1, value: 2 },
    { from: 0, to: 0.25, value: 3 },
    { from: 0.75, to: 1, value: 3 },
  ])
  for (const sequence of SEQUENCES) {
    const far = sequence.at(2 ** 40)
    assert.equal(chance(far) < 1e-9, sequence.holds.p)
    assert.equal(meanSquare(far) < 1e-6, sequence.holds.mc)
  }
  // Una vuelta por cada potencia de 2 en la que barre, y ni una más pasada la primera en las otras dos.
  for (const omega of [0.07, 0.3, 0.55, 0.98]) {
    assert.equal(hits(sweeps, omega, 63).length, 6)
    assert.equal(hits(sweeps, omega, 1023).length, 10)
    for (const sequence of [shrinks, grows]) assert.equal(hits(sequence, omega, 1023).at(-1), Math.floor(1 / omega))
  }
})
