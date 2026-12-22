import assert from "node:assert/strict"
import { test } from "node:test"
import { fourierSeries, GIBBS, partialSum } from "../tools/analysis/fourier.ts"
import { dyadicSquares, PLANE_SHAPES, squaresArea } from "../tools/analysis/lebesgue.ts"
import { parsePieces } from "../tools/analysis/piecewise.ts"
import { blocksArea, clippedArea, ESCAPES, fourierStep, GROWING, horizontalSlices, lowestRoof, outerSquares, overshoot, rationals, roof, sliceSum, verticalSlices, WAVE, WAVE_AREA, wave } from "./measure.ts"

const near = (a: number, b: number, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ≠ ${b}`)
const integral = (f: (x: number) => number, from: number, to: number, count = 200000) => {
  const h = (to - from) / count
  let sum = 0
  for (let i = 0; i < count; i++) sum += f(from + (i + 0.5) * h)
  return sum * h
}

test("los dos cortes se quedan por debajo y llegan al área", () => {
  near(integral(wave, WAVE.from, WAVE.to), WAVE_AREA, 1e-6)
  for (const slices of [verticalSlices, horizontalSlices]) {
    const sums = [2, 4, 8, 16, 32, 64].map((count) => sliceSum(slices(count)))
    sums.forEach((sum, i) => assert.ok(sum <= WAVE_AREA && (i === 0 || sum >= sums[i - 1] - 1e-9)))
    assert.ok(WAVE_AREA - sums[5] < 0.15)
    near(slices(9).reduce((sum, { measure }) => sum + measure, 0), 4)
  }
  for (let x = 0; x <= 4; x += 0.01) assert.ok(wave(x) > 0 && wave(x) < WAVE.top)
})

test("los racionales salen una vez cada uno", () => {
  const list = rationals(60)
  assert.deepEqual(list.slice(0, 5).map(({ p, q }) => `${p}/${q}`), ["0/1", "1/1", "1/2", "1/3", "2/3"])
  assert.equal(new Set(list.map(({ p, q }) => p / q)).size, 60)
})

test("cuadrados por dentro y por fuera encierran el área", () => {
  for (const shape of ["disco", "corona", "triangulo"] as const) {
    const { area } = PLANE_SHAPES[shape]
    let before = Infinity
    for (let order = 1; order <= 6; order++) {
      const outer = squaresArea(outerSquares(shape, order))
      assert.ok(squaresArea(dyadicSquares(shape, order)) < area && outer > area && outer <= before, shape)
      before = outer
    }
    assert.ok(before - area < 0.2)
  }
})

test("los bloques miden 1, debajo del techo se van a 0 y el techo justo no tiene área finita", () => {
  near(integral(roof, 0, 1000), 2, 0.01)
  for (const { id, block } of ESCAPES) {
    for (const n of [1, 2, 5, 12]) {
      const { from, to, height } = block(n)
      near((to - from) * height, 1)
      near(clippedArea(block(n)), integral((x) => Math.min(height, roof(x)), from, to), 1e-5)
      const roofs = lowestRoof(id, n)
      for (let k = 1; k <= n; k++) {
        const part = block(k)
        const middle = (part.from + part.to) / 2
        const above = roofs.find((piece) => middle >= piece.from && middle < piece.to)
        assert.ok(above && above.height >= part.height - 1e-9)
      }
    }
    assert.ok(clippedArea(block(4000)) < 0.05)
    assert.ok(blocksArea(lowestRoof(id, 400)) > 6)
  }
  near(blocksArea(lowestRoof("estrecha", 4)), 1 + 1 / 2 + 1 / 3 + 1 / 4)
})

test("las que crecen, con su área", () => {
  for (const { at, area, x } of GROWING) for (const n of [1, 3, 8]) near(integral(at(n), x[0], x[1]), area(n), 2e-3)
})

test("serie del escalón contra la herramienta, y el pico de Gibbs", () => {
  const parsed = parsePieces("de 0 a pi: 0\nde pi a 2pi: 1")
  assert.ok(parsed.ok)
  const series = fourierSeries(parsed.value, 30)
  assert.ok(!("error" in series))
  for (const x of [0.4, 2, 3.3, 5.9]) for (const fejer of [false, true]) near(fourierStep(21, x, fejer), partialSum(series, 21, x, fejer), 1e-6)
  near(fourierStep(33, Math.PI), 0.5)
  near(overshoot(99), GIBBS, 1e-3)
  assert.equal(overshoot(99, true), 0)
})
