// Referencias: los ejemplos de los apuntes de RNEDO (Tema 2): en y′ = t + y las isoclinas son las rectas
// y = c − t; en y′ = t² + y², circunferencias de radio √c.
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { directionField, levelCurve, solutionThrough, type Window } from "./isoclines.ts"

const window: Window = { t: [-3, 3], y: [-3, 3] }
const finite = (points: { x: number; y: number }[]) => points.filter((point) => Number.isFinite(point.x))

describe("curvas de nivel", () => {
  test("rectas y circunferencias", () => {
    for (const point of finite(levelCurve((t, y) => t + y, 1, window))) assert.ok(Math.abs(point.y - (1 - point.x)) < 1e-9)
    const circle = finite(levelCurve((t, y) => t * t + y * y, 4, window))
    assert.ok(circle.length > 100)
    for (const point of circle) assert.ok(Math.abs(Math.hypot(point.x, point.y) - 2) < 1e-3)
  })
  test("una discontinuidad no es una curva de nivel", () => {
    assert.equal(finite(levelCurve((_, y) => 1 / y, 0, window, 101)).length, 0)
  })
})

describe("campo y solución", () => {
  test("los segmentos tienen la pendiente de f", () => {
    const points = directionField((t, y) => t + y, window)
    for (let i = 0; i < points.length; i += 3) {
      const [a, b] = [points[i], points[i + 1]]
      assert.ok(Math.abs((b.y - a.y) / (b.x - a.x) - (a.x + a.y + b.x + b.y) / 2) < 1e-6)
    }
  })
  test("la solución de y′ = t + y por el origen es eᵗ − t − 1, hacia los dos lados", () => {
    for (const point of solutionThrough((t, y) => t + y, 0, 0, window)) assert.ok(Math.abs(point.y - (Math.exp(point.x) - point.x - 1)) < 1e-6)
  })
})
