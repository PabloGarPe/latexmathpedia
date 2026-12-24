import assert from "node:assert/strict"
import { test } from "node:test"
import { KEYS, MAP, picard, place, press, room, still, times } from "./fixed-points.ts"

const near = (a: number, b: number, tolerance: number) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ${b}`)
test("el punto quieto cae sobre sí mismo, está dentro del mapa y a él llega cualquiera", () => {
  for (const scale of [0.15, 0.4, 0.6]) for (const angle of [-170, -40, 0, 25, 90, 135]) for (const side of [-1, 1]) {
    const [u, v] = room(scale, angle)
    assert.ok(u >= 0 && v >= 0)
    const placing = { at: [u * side, v] as [number, number], scale, angle }
    const point = still(placing)
    place(placing, point).forEach((value, i) => near(value, point[i], 1e-9))
    point.forEach((value, i) => assert.ok(Math.abs(value) <= MAP[i] / 2 + 1e-9))
    let other: [number, number] = [5, -4]
    for (let k = 0; k < 60; k++) other = place(placing, other)
    other.forEach((value, i) => near(value, point[i], 1e-9))
  }
})
test("las teclas: dos se calman y la otra da vueltas", () => {
  near(press(Math.cos, 0.2, 100).at(-1)!, 0.7390851332, 1e-9)
  near(press(KEYS.raiz.f, 0.3, 40).at(-1)!, 2, 1e-9)
  const loop = press(KEYS.tres.f, 1.1)
  near(loop[16], loop[0], 1e-9)
  assert.ok(Math.abs(loop[1] - loop[0]) > 1)
})
test("Picard llega a la exponencial desde cualquier curva", () => {
  for (const guess of ["recta", "garabato"] as const) {
    const last = picard(guess, 12).at(-1)!
    last.forEach((value, i) => near(value, Math.exp(times[i]), 2e-3))
  }
  picard("recta", 2).at(-1)!.forEach((value, i) => near(value, 1 + times[i] + times[i] ** 2 / 2, 1e-3))
})
