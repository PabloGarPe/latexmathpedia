// Tablas hash: los ejemplos clásicos de Weiss (tabla de 10 con 89, 18, 49, 58, 69) y propiedades aleatorias.
import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { runHash, tableKeys, type HashOp, type HashStrategy, type HashStep } from "./hash.ts"

const inserts = (...keys: number[]): HashOp[] => keys.map((key) => ({ type: "insert", key }))
const layout = (step: HashStep) => step.table.slots.map((slot) => (slot.kind === "key" ? String(slot.key) : slot.kind === "deleted" ? "†" : "_")).join(" ")
const WEISS = inserts(89, 18, 49, 58, 69)

suite("tablas hash: ejemplos de libro", () => {
  test("exploración lineal", () => {
    assert.equal(layout(runHash("linear", 10, 1, WEISS).at(-1)!), "49 58 69 _ _ _ _ _ 18 89")
  })
  test("exploración cuadrática", () => {
    assert.equal(layout(runHash("quadratic", 10, 1, WEISS).at(-1)!), "49 _ 58 69 _ _ _ _ 18 89")
  })
  test("exploración doble con h₂(k) = 7 − (k mod 7)", () => {
    assert.equal(layout(runHash("double", 10, 1, WEISS).at(-1)!), "69 _ _ 58 _ _ 49 _ 18 89")
  })
  test("encadenamiento: cubetas con las colisiones", () => {
    const step = runHash("chaining", 10, 10, WEISS).at(-1)!
    assert.deepEqual(step.table.buckets[8], [18, 58])
    assert.deepEqual(step.table.buckets[9], [89, 49, 69])
    assert.equal(step.loadFactor, 0.5)
  })
  test("el paso indica el camino de la colisión", () => {
    const step = runHash("linear", 10, 1, WEISS).at(-2)!
    assert.deepEqual(step.probes, [8, 9, 0, 1])
    assert.equal(step.finalIndex, 1)
  })
})

suite("tablas hash: redispersión y borrado", () => {
  test("al superar el umbral la tabla pasa al primo ≥ 2m y reinserta", () => {
    const steps = runHash("linear", 5, 0.7, inserts(1, 2, 3, 4))
    assert.equal(steps[3].table.size, 5)
    const step = steps[4]
    assert.equal(step.table.size, 11)
    assert.equal(step.rehashes, 1)
    assert.ok(step.events.some((event) => event.startsWith("Redispersión")))
    assert.equal(layout(step), "_ 1 2 3 4 _ _ _ _ _ _")
  })
  test("una clave borrada deja † y no corta la búsqueda de las siguientes", () => {
    const steps = runHash("linear", 10, 1, [...inserts(89, 49), { type: "delete", key: 89 }, { type: "search", key: 49 }])
    assert.equal(layout(steps[3]), "49 _ _ _ _ _ _ _ _ †")
    assert.deepEqual(steps[4].probes, [9, 0])
    assert.equal(steps[4].finalIndex, 0)
  })
  test("insertar tras un † reutiliza el hueco", () => {
    const steps = runHash("linear", 10, 1, [...inserts(89, 49), { type: "delete", key: 89 }, ...inserts(79)])
    assert.equal(layout(steps.at(-1)!), "49 _ _ _ _ _ _ _ _ 79")
  })
  test("repetidos, ausentes y búsquedas", () => {
    const steps = runHash("chaining", 7, 5, [...inserts(10, 10), { type: "delete", key: 99 }, { type: "search", key: 3 }])
    assert.equal(steps[2].count, 1)
    assert.equal(steps[3].count, 1)
    assert.ok(steps[4].events.at(-1)!.includes("no está"))
  })
  test("la cuadrática sin hueco redispersa y reintenta", () => {
    // Tamaño 4: 0, 4, 8 colisionan; 0 + i² visita 0, 1, 0, 1: no alcanza las posiciones 2 y 3.
    const steps = runHash("quadratic", 4, 1, inserts(0, 4, 8, 12))
    assert.ok(steps.some((step) => step.events.some((event) => event.includes("ninguna posición libre"))) || steps.at(-1)!.table.size > 4)
    assert.deepEqual([...tableKeys(steps.at(-1)!.table)].sort((a, b) => a - b), [0, 4, 8, 12])
  })
})

suite("tablas hash: propiedades", () => {
  test("300 secuencias aleatorias en las cuatro variantes coinciden con un conjunto", () => {
    let seed = 7
    const next = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296)
    const strategies: HashStrategy[] = ["chaining", "linear", "quadratic", "double"]
    for (let trial = 0; trial < 300; trial++) {
      const strategy = strategies[trial % 4]
      const ops: HashOp[] = Array.from({ length: 40 }, () => ({ type: next() < 0.7 ? "insert" : next() < 0.7 ? "delete" : "search", key: Math.floor(next() * 50) }))
      const steps = runHash(strategy, 2 + Math.floor(next() * 12), 0.5 + next() * 0.4, ops)
      const model = new Set<number>()
      ops.forEach((op, i) => {
        if (op.type === "insert") model.add(op.key)
        if (op.type === "delete") model.delete(op.key)
        const step = steps[i + 1]
        assert.deepEqual([...tableKeys(step.table)].sort((a, b) => a - b), [...model].sort((a, b) => a - b), `${strategy} caso ${trial} paso ${i}`)
        assert.equal(step.count, model.size)
        assert.ok(step.loadFactor <= 1)
      })
    }
  })
})
