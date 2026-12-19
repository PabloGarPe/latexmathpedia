import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { memoryStats, parseLayout, parseOps, simulateAllocation, type Fit } from "./contiguous.ts"

// Ejercicio clásico (Silberschatz, «Operating System Concepts»): huecos de 100, 500, 200, 300 y 600 KB
// (separados por zonas ocupadas) y peticiones de 212, 417, 112 y 426 KB.
const layout = parseLayout("100 x10 500 x10 200 x10 300 x10 600")
const ops = parseOps("A 212\nB 417\nC 112\nD 426")

function placements(fit: Fit) {
  assert.ok(layout.ok && ops.ok)
  return simulateAllocation(layout.value, ops.value, fit).map((event) => {
    const block = event.blocks.find((b) => b.name === event.op.name)
    return event.ok && block ? block.start : null
  })
}
// Direcciones de inicio de los huecos: 0, 110 (500), 620 (200), 830 (300), 1140 (600).
describe("asignación contigua", () => {
  test("primer ajuste: 212→500, 417→600, 112→resto del de 500, 426 no cabe", () => {
    assert.deepEqual(placements("first"), [110, 1140, 322, null])
  })
  test("mejor ajuste: 212→300, 417→500, 112→200, 426→600", () => {
    assert.deepEqual(placements("best"), [830, 110, 620, 1140])
  })
  test("peor ajuste: 212→600, 417→500, 112→resto del de 600, 426 no cabe", () => {
    assert.deepEqual(placements("worst"), [1140, 110, 1352, null])
  })

  test("siguiente ajuste sigue por donde terminó la última asignación", () => {
    const l = parseLayout("100 x10 100 x10 100")
    const o = parseOps("A 50\nB 50\nC 50")
    assert.ok(l.ok && o.ok)
    const events = simulateAllocation(l.value, o.value, "next")
    // A (50) va al primer hueco (0-100); B sigue desde 50: el resto del primer hueco; C desde 100 → segundo hueco.
    assert.deepEqual(events.map((e) => e.blocks.find((b) => b.name === e.op.name)?.start), [0, 50, 110])
    const first = simulateAllocation(l.value, o.value, "first")
    assert.deepEqual(first.map((e) => e.blocks.find((b) => b.name === e.op.name)?.start), [0, 50, 110])
  })

  test("al liberar se juntan los huecos vecinos", () => {
    const l = parseLayout("300")
    const o = parseOps("A 100\nB 100\nC 100\nB -\nA -")
    assert.ok(l.ok && o.ok)
    const last = simulateAllocation(l.value, o.value, "first").at(-1)!
    assert.deepEqual(last.blocks.map((b) => [b.name, b.size]), [[null, 200], ["C", 100]])
  })

  test("fragmentación externa: hay memoria libre pero no seguida", () => {
    const l = parseLayout("300")
    const o = parseOps("A 100\nB 100\nC 100\nA -\nC -\nD 150")
    assert.ok(l.ok && o.ok)
    const last = simulateAllocation(l.value, o.value, "first").at(-1)!
    assert.equal(last.ok, false)
    assert.equal(last.blockedByFragmentation, true)
    assert.deepEqual(memoryStats(last.blocks), { total: 300, free: 200, used: 100, largest: 100, holes: 2, external: 100, internal: 0 })
  })

  test("fragmentación interna con unidad de asignación", () => {
    const l = parseLayout("100")
    const o = parseOps("A 30")
    assert.ok(l.ok && o.ok)
    const last = simulateAllocation(l.value, o.value, "first", 16).at(-1)!
    assert.equal(memoryStats(last.blocks).internal, 2)
  })

  test("lectura de operaciones", () => {
    const o = parseOps("P1 +100\nP2 50\n212\nP1 -\nlibera P2")
    assert.ok(o.ok)
    assert.deepEqual(o.value, [
      { kind: "alloc", name: "P1", size: 100 },
      { kind: "alloc", name: "P2", size: 50 },
      { kind: "alloc", name: "P1", size: 212 },
      { kind: "free", name: "P1" },
      { kind: "free", name: "P2" },
    ])
    assert.equal(parseOps("hola").ok, false)
  })
})
