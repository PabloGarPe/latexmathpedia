// Montículo: trazas a mano y propiedades con operaciones aleatorias frente a un array ordenado.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { isHeap, runHeap, type HeapOp } from "./heap.ts"

const insert = (...keys: number[]): HeapOp[] => keys.map((key) => ({ type: "insert", key }))

suite("montículo", () => {
  test("insertar 5, 3, 8, 1 en un montículo de mínimos", () => {
    const steps = runHeap("min", [], insert(5, 3, 8, 1))
    assert.deepEqual(steps.map((step) => step.array), [[], [5], [3, 5], [3, 5, 8], [1, 3, 8, 5]])
    // Insertar 3 intercambia una vez (con 5) y insertar 1 dos veces (con 5 y con 3).
    assert.equal(steps[2].swaps, 1)
    assert.equal(steps[4].swaps, 3)
  })
  test("extraer el mínimo baja el último elemento", () => {
    const steps = runHeap("min", [], [...insert(1, 3, 8, 5), { type: "extract", key: 0 }])
    assert.deepEqual(steps.at(-1)!.array, [3, 5, 8])
    assert.ok(steps.at(-1)!.events[0].includes("raíz 1"))
  })
  test("máximos", () => {
    assert.deepEqual(runHeap("max", [], insert(5, 3, 8, 1)).at(-1)!.array, [8, 3, 5, 1])
  })
  test("heapify (Floyd) de un array de libro", () => {
    // [4, 10, 3, 5, 1] → [1, 4, 3, 5, 10] como montículo de mínimos.
    const steps = runHeap("min", [4, 10, 3, 5, 1], [])
    assert.deepEqual(steps.at(-1)!.array, [1, 4, 3, 5, 10])
    assert.equal(steps.length, 1 + 2)
  })
  test("extraer de un montículo vacío avisa", () => {
    const step = runHeap("min", [], [{ type: "extract", key: 0 }]).at(-1)!
    assert.ok(step.events[0].includes("vacío"))
  })
  test("500 secuencias aleatorias: siempre es montículo y extrae en orden", () => {
    let seed = 31
    const next = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)
    for (let trial = 0; trial < 500; trial++) {
      const mode = next() < 0.5 ? "min" : "max"
      const initial = Array.from({ length: Math.floor(next() * 12) }, () => Math.floor(next() * 40))
      const ops: HeapOp[] = Array.from({ length: 30 }, () => (next() < 0.6 ? { type: "insert", key: Math.floor(next() * 40) } : { type: "extract", key: 0 }))
      const model = [...initial]
      const steps = runHeap(mode, initial, ops)
      const heapifySteps = initial.length > 1 ? initial.length >> 1 : 0
      assert.ok(isHeap(steps[heapifySteps].array, mode) || initial.length <= 1)
      ops.forEach((op, i) => {
        const step = steps[1 + heapifySteps + i]
        if (op.type === "insert") model.push(op.key)
        else if (model.length > 0) {
          model.sort((a, b) => (mode === "min" ? a - b : b - a))
          model.shift()
        }
        assert.ok(isHeap(step.array, mode), `caso ${trial}`)
        assert.deepEqual([...step.array].sort((a, b) => a - b), [...model].sort((a, b) => a - b))
      })
    }
  })
  test("heapify hace menos de 2n comparaciones", () => {
    const array = Array.from({ length: 63 }, (_, i) => (i * 37) % 101)
    const steps = runHeap("min", array, [])
    assert.ok(steps.at(-1)!.comparisons <= 2 * array.length)
  })
})
