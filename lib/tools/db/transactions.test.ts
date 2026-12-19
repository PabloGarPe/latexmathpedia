import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { anomalies, conflicts, findCycle, parseSchedule, precedenceGraph, recovery, serialOrders, type Op } from "./transactions.ts"

function ops(text: string): Op[] {
  const parsed = parseSchedule(text)
  assert.ok(parsed.ok, parsed.ok ? "" : parsed.error)
  return parsed.value
}
const graph = (text: string) => precedenceGraph(ops(text))
const serializable = (text: string) => {
  const g = graph(text)
  return findCycle(g.txns, g.edges) == null
}

describe("serializabilidad", () => {
  test("planificación serializable: T1 → T2", () => {
    const g = graph("R1(A) W1(A) R2(A) W2(A) R1(B) W1(B) R2(B) W2(B)")
    assert.deepEqual(g.edges.map((e) => `${e.from}>${e.to}`), ["1>2"])
    assert.deepEqual(serialOrders(g.txns, g.edges).orders, [[1, 2]])
  })

  test("ciclo T1 ↔ T2: no serializable por conflictos", () => {
    const g = graph("R1(A) W2(A) W1(A)")
    assert.deepEqual(findCycle(g.txns, g.edges), [1, 2, 1])
    assert.equal(serialOrders(g.txns, g.edges).total, 0)
  })

  test("varios órdenes seriales: tres transacciones sin conflictos", () => {
    const g = graph("R1(A) R2(B) R3(C)")
    assert.equal(serialOrders(g.txns, g.edges).total, 6)
  })

  test("conflictos: solo entre transacciones distintas y con una escritura", () => {
    assert.equal(conflicts(ops("R1(A) R2(A) W1(B) R1(B)")).length, 0)
    assert.deepEqual(conflicts(ops("R1(A) W2(A)")).map((c) => `${c.first}${c.second}`), ["RW"])
  })

  test("un abort retira a la transacción del grafo", () => {
    assert.equal(serializable("R1(A) W2(A) W1(A) A1"), true)
  })

  test("la serializabilidad por grafo coincide con probar todos los órdenes seriales (planificaciones al azar)", () => {
    let seed = 987
    const rand = (max: number) => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) % max)
    const perms = (items: number[]): number[][] => (items.length <= 1 ? [items] : items.flatMap((x, i) => perms([...items.slice(0, i), ...items.slice(i + 1)]).map((p) => [x, ...p])))
    for (let round = 0; round < 200; round++) {
      const n = 2 + rand(3)
      const text = Array.from({ length: 4 + rand(7) }, () => `${rand(2) ? "R" : "W"}${1 + rand(n)}(${"ABC"[rand(3)]})`).join(" ")
      const schedule = ops(text)
      const cs = conflicts(schedule)
      const txns = [...new Set(schedule.map((o) => o.txn))]
      // ¿Existe un orden total de transacciones que respete todos los conflictos?
      const brute = perms(txns).some((order) => cs.every((c) => order.indexOf(c.from) < order.indexOf(c.to)))
      assert.equal(serializable(text), brute, text)
    }
  })

  test("anomalías: lectura sucia, no repetible y actualización perdida", () => {
    assert.deepEqual(anomalies(ops("W1(A) R2(A) A1")).map((a) => a.kind), ["dirty-read"])
    assert.deepEqual(anomalies(ops("W1(A) C1 R2(A)")).map((a) => a.kind), [])
    assert.deepEqual(anomalies(ops("R1(A) W2(A) C2 R1(A)")).map((a) => a.kind), ["non-repeatable-read"])
    assert.deepEqual(anomalies(ops("R1(A) W2(A) W1(A)")).map((a) => a.kind), ["lost-update"])
  })

  test("recuperabilidad: lectura sucia con commit antes → irrecuperable", () => {
    const r = recovery(ops("W1(A) R2(A) C2 A1"))
    assert.equal(r.recoverable, false)
    assert.equal(r.problems.length, 1)
  })
  test("recuperable pero no evita abortos en cascada", () => {
    const r = recovery(ops("W1(A) R2(A) C1 C2"))
    assert.deepEqual([r.recoverable, r.avoidsCascadingAborts, r.strict], [true, false, false])
  })
  test("estricta: nadie toca lo escrito hasta que el escritor termina", () => {
    const r = recovery(ops("W1(A) C1 R2(A) W2(A) C2"))
    assert.deepEqual([r.recoverable, r.avoidsCascadingAborts, r.strict], [true, true, true])
  })
  test("evita cascadas pero no es estricta: escribir sobre un dato sin confirmar", () => {
    const r = recovery(ops("W1(A) W2(A) C1 C2"))
    assert.deepEqual([r.recoverable, r.avoidsCascadingAborts, r.strict], [true, true, false])
  })
  test("sin commits no se puede decidir", () => assert.equal(recovery(ops("R1(A) W2(A)")).decidable, false))

  test("lectura y errores", () => {
    assert.equal(ops("r1(a), w2(a)  c1").length, 3)
    for (const bad of ["", "R1(A", "X1(A)", "R(A)", "C1 R1(A)"]) assert.equal(parseSchedule(bad).ok, false, bad)
  })
})
