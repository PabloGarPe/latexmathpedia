import assert from "node:assert/strict"
import { test } from "node:test"
import { allSay, fence, GROUPS, mistakes, ramps, region, says, SPAN, sumOf, target, worstGap } from "./neurons.ts"

const best = (id: keyof typeof GROUPS) => {
  let least = Infinity
  for (let a = 0; a < 360; a += 5) for (let shift = -4; shift <= 4; shift += 0.1) least = Math.min(least, mistakes(GROUPS[id], (dot) => says({ angle: (a * Math.PI) / 180, shift }, dot)))
  return least
}
test("una raya separa dos grupos, pero ni la cruz ni la mancha", () => {
  assert.equal(best("dos"), 0)
  assert.ok(best("cruz") >= 8, String(best("cruz")))
  assert.ok(best("mancha") >= 15, String(best("mancha")))
})
test("varias rayas rodean la mancha, y el trozo dibujado es el de las cuentas", () => {
  const errors = [1, 2, 3, 4, 6, 8].map((count) => mistakes(GROUPS.mancha, (dot) => allSay(fence(count), dot)))
  assert.ok(errors[0] > 15 && errors[3] === 0 && errors[5] === 0, errors.join())
  for (const count of [1, 2, 3, 5, 8]) {
    const shape = region(fence(count))
    for (const { x, y } of shape) assert.ok(allSay(fence(count).map((line) => ({ ...line, shift: line.shift - 1e-9 })), { x, y }))
    assert.ok(shape.length >= Math.max(count, 4) || count === 3)
  }
})
test("la suma de rampas pasa por la curva en cada quiebro y mejora con más neuronas", () => {
  for (const count of [1, 3, 8]) for (let k = 0; k <= count; k++) assert.ok(Math.abs(sumOf(ramps(count), (SPAN * k) / count) - target((SPAN * k) / count)) < 1e-9)
  assert.ok(worstGap(ramps(12)) < 0.15 && worstGap(ramps(12)) < worstGap(ramps(6)) && worstGap(ramps(6)) < worstGap(ramps(3)))
})
