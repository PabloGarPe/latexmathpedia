import assert from "node:assert/strict"
import { test } from "node:test"
import { bend, bestAmount, CENTER, type CurveKey, CURVES, deform, DIGITS, DIRECTION, HALTS, jacobian, look, missOf, newNumber, newProgram, shadow, SIZE, WAVES } from "./same-idea.ts"
import { filled, FILMS, isGap, learn, misses, PEOPLE, placeFor, score } from "./taste.ts"
import { likeness, separate, SIGNAL } from "./tones.ts"

test("de cerca, la suave se endereza y las otras no", () => {
  const crooked = (key: CurveKey, half: number) => bend(look(key, half))
  assert.ok(crooked("suave", 0.001) < 0.01 && crooked("suave", 1) > 0.3)
  for (const half of [1, 0.1, 0.01, 0.001]) { assert.ok(crooked("pico", half) > 0.4, `pico ${half}`); assert.ok(crooked("rugosa", half) > 0.3, `rugosa ${half}`) }
  const { f, at, slope } = CURVES.suave
  assert.ok(Math.abs((f(at + 1e-6) - f(at - 1e-6)) / 2e-6 - slope) < 1e-6)
  const [j, h] = [jacobian(CENTER), 1e-6]
  for (const [k, d] of [{ x: h, y: 0 }, { x: 0, y: h }].entries()) {
    const [p, q] = [deform({ x: CENTER.x + d.x, y: CENTER.y + d.y }), deform({ x: CENTER.x - d.x, y: CENTER.y - d.y })]
    assert.ok(Math.abs((p.x - q.x) / (2 * h) - j[0][k]) < 1e-6 && Math.abs((p.y - q.y) / (2 * h) - j[1][k]) < 1e-6)
  }
})
test("la sombra es lo más cerca que se puede estar", () => {
  assert.ok(Math.abs(Math.hypot(DIRECTION.x, DIRECTION.y) - 1) < 1e-12)
  const point = { x: 1.2, y: 2.1 }
  const foot = shadow(point)
  const far = (t: number) => Math.hypot(point.x - t * DIRECTION.x, point.y - t * DIRECTION.y)
  for (let t = -2; t < 4; t += 0.05) assert.ok(far(t) >= far(foot) - 1e-12)
  const best = Array.from({ length: WAVES }, (_, i) => bestAmount(i + 1))
  for (let i = 0; i < WAVES; i++) for (const d of [-0.05, 0.05]) assert.ok(missOf(best.with(i, best[i] + d)) > missOf(best))
})
test("la fila nueva no está en la tabla", () => {
  assert.ok(DIGITS.length === SIZE && HALTS.length === SIZE)
  for (let i = 0; i < SIZE; i++) { assert.notEqual(DIGITS[i][i], newNumber[i]); assert.notEqual(HALTS[i][i], newProgram[i]) }
})
test("los huecos se rellenan bien sin haberlos visto", () => {
  for (let f = 0; f < FILMS.length; f++) assert.ok(PEOPLE.filter((_, p) => !isGap(p, f)).length >= 3)
  const [first, last] = [misses(filled(learn(0))), misses(filled(learn(20)))]
  assert.ok(last.known < 0.4 && last.gaps < 0.7 && first.gaps > 1, JSON.stringify({ first, last }))
  const me = placeFor(FILMS.slice(0, 4).map((at) => ({ at, mark: score(PEOPLE[0], at) })))
  assert.ok(Math.hypot(me.x - PEOPLE[0].x, me.y - PEOPLE[0].y) < 0.2)
})
test("separar devuelve lo que se sumó", () => {
  separate(SIGNAL).forEach((amount, i) => assert.ok(Math.abs(amount - SIGNAL[i]) < 1e-9))
  assert.ok(Math.abs(likeness(SIGNAL, 4)) < 1e-9)
})
