// Método gráfico: vértices de Wyndor Glass (Hillier-Lieberman) y de casos especiales, calculados a mano.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { fractionText } from "../algebra/fraction.ts"
import { analyzeGraphical, clipLine, pointText } from "./graphical.ts"
import { parseProgram } from "./lp.ts"

const model = (sense: "max" | "min", objective: string, constraints: string) => {
  const parsed = parseProgram(sense, objective, constraints)
  assert.ok(parsed.ok, parsed.ok ? "" : parsed.error)
  return analyzeGraphical(parsed.value)
}
const points = (m: ReturnType<typeof model>) => m.vertices.map(pointText).sort()

suite("método gráfico", () => {
  test("Wyndor Glass: cinco vértices y óptimo en (2, 6)", () => {
    const m = model("max", "3x1 + 5x2", "x1 <= 4\n2x2 <= 12\n3x1 + 2x2 <= 18")
    assert.deepEqual(points(m), ["(0, 0)", "(0, 6)", "(2, 6)", "(4, 0)", "(4, 3)"])
    assert.equal(m.bounded, true)
    assert.deepEqual(m.optimum.map(pointText), ["(2, 6)"])
    assert.equal(fractionText(m.objective!), "36")
    assert.ok(m.polygon.length >= 5)
  })

  test("óptimos múltiples: dos vértices sobre la arista", () => {
    const m = model("max", "2x1 + 4x2", "x1 + 2x2 <= 8\nx1 <= 6")
    assert.deepEqual(m.optimum.map(pointText).sort(), ["(0, 4)", "(6, 1)"])
  })

  test("región no acotada con óptimo (mín) y sin óptimo (máx)", () => {
    const min = model("min", "x1 + x2", "x1 + 2x2 >= 4\n3x1 + x2 >= 6")
    assert.equal(min.bounded, false)
    assert.equal(min.status, "optimal")
    assert.deepEqual(min.optimum.map(pointText), ["(8/5, 6/5)"])
    const max = model("max", "x1 + x2", "x1 + 2x2 >= 4\n3x1 + x2 >= 6")
    assert.equal(max.status, "unbounded")
    assert.deepEqual(max.optimum, [])
  })

  test("infactible: sin vértices ni polígono", () => {
    const m = model("max", "x1 + x2", "x1 + x2 <= 1\nx1 + x2 >= 3")
    assert.equal(m.status, "infeasible")
    assert.equal(m.vertices.length, 0)
    assert.equal(m.polygon.length, 0)
  })

  test("una igualdad deja un segmento", () => {
    const m = model("max", "x1 + 3x2", "x1 + x2 = 4")
    assert.deepEqual(points(m), ["(0, 4)", "(4, 0)"])
    assert.deepEqual(m.optimum.map(pointText), ["(0, 4)"])
  })

  test("recta recortada a la ventana", () => {
    const [p, q] = clipLine(1, 1, 4, 10, 10)!
    assert.deepEqual([p, q].map((point) => point.map(Math.round)).sort(), [[0, 4], [4, 0]])
    assert.equal(clipLine(1, 1, 40, 10, 10), null)
  })
})
