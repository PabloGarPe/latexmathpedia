import assert from "node:assert/strict"
import { describe as suite, it as test } from "node:test"
import { parseGraph } from "./graph.ts"

suite("aristas con más de un número (capacidad y coste)", () => {
  test("`A-B 5 2` guarda el primer número como peso y el resto en `extra`", () => {
    const result = parseGraph("A-B 5 2\nB C 7, 3\nC-A 4 -1", { format: "aristas", directed: true, weighted: true, weightCount: 2 })
    assert.ok(result.ok)
    assert.deepEqual(result.value.edges.map((e) => [e.weight, e.extra]), [[5, [2]], [7, [3]], [4, [-1]]])
  })

  test("avisa si faltan o sobran números", () => {
    assert.equal(parseGraph("A-B 5", { format: "aristas", directed: true, weighted: true, weightCount: 2 }).ok, false)
    assert.equal(parseGraph("A-B 5 2 1", { format: "aristas", directed: true, weighted: true, weightCount: 2 }).ok, false)
    assert.equal(parseGraph("A-B 5 2", { format: "aristas", directed: true, weighted: true }).ok, false)
  })

  test("con un solo peso la coma sigue siendo decimal", () => {
    const result = parseGraph("A-B 2,5", { format: "aristas", directed: false, weighted: true })
    assert.ok(result.ok)
    assert.equal(result.value.edges[0].weight, 2.5)
    assert.equal(result.value.edges[0].extra, undefined)
  })
})
