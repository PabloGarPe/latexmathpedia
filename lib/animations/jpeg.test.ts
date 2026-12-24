import assert from "node:assert/strict"
import { test } from "node:test"
import { blockAt, BLOCKS, compress, firstWaves, fromWaves, HEIGHT, photo, pixelsOf, roundings, shrink, stretch, TOTAL, toWaves, WIDTH, ZIGZAG } from "./jpeg.ts"

const picture = photo()
const error = (a: number[], b: number[]) => Math.sqrt(a.reduce((sum, value, i) => sum + (value - b[i]) ** 2, 0) / a.length)
test("las 64 ondas devuelven el bloque y conservan la energía", () => {
  for (const { at } of BLOCKS) {
    const block = blockAt(picture[0], at[0], at[1])
    const waves = toWaves(block)
    assert.ok(error(fromWaves(waves), block) < 1e-9)
    assert.ok(Math.abs(waves.reduce((s, v) => s + v * v, 0) - block.reduce((s, v) => s + v * v, 0)) < 1e-6 * waves[0] ** 2)
    const errors = [1, 6, 20, 40, 64].map((count) => error(fromWaves(firstWaves(waves, count)), block))
    errors.slice(1).forEach((value, i) => assert.ok(value <= errors[i] + 1e-9))
  }
  // El cielo casi no necesita ondas y la ventana, sí.
  const left = BLOCKS.map(({ at }) => { const block = blockAt(picture[0], at[0], at[1]); return error(fromWaves(firstWaves(toWaves(block), 6)), block) })
  assert.ok(left[0] < 1 && left[1] > 5 && left[2] > 5, left.join())
})
test("el zigzag de la norma", () => assert.deepEqual(ZIGZAG.slice(0, 12), [0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25]))
test("la calidad 50 usa la tabla tal cual y la 100 no redondea", () => {
  assert.deepEqual(roundings(50, false).slice(0, 4), [16, 11, 10, 16])
  assert.ok(roundings(100, true).every((value) => value === 1))
})
test("menos calidad son menos números y más error", () => {
  const results = [95, 75, 50, 20, 5].map((quality) => compress(picture, quality))
  results.slice(1).forEach(({ kept, photo: [bright] }, i) => {
    assert.ok(kept < results[i].kept)
    assert.ok(error(bright.values, picture[0].values) > error(results[i].photo[0].values, picture[0].values))
  })
  assert.ok(results[1].kept < TOTAL / 10)
  assert.equal(pixelsOf(results[0].photo).length, WIDTH * HEIGHT * 4)
})
test("encoger y estirar conserva la media", () => {
  const back = stretch(shrink(picture[1], 8), 8)
  assert.equal(back.values.length, WIDTH * HEIGHT)
  const mean = (values: number[]) => values.reduce((s, v) => s + v, 0) / values.length
  assert.ok(Math.abs(mean(back.values) - mean(picture[1].values)) < 1e-9)
})
