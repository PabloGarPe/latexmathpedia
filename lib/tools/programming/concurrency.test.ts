import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { amdahlLimit, amdahlSpeedup, coresFor, efficiency, gustafsonSpeedup, karpFlatt } from "./parallel-speedup.ts"
import { explore, parseInitial, parseThreads, semaphoreNames, type ThreadProgram } from "./semaphores.ts"

const run = (text: string, init = "") => {
  const t = parseThreads(text)
  assert.ok(t.ok)
  const i = parseInitial(init, semaphoreNames(t.value))
  assert.ok(i.ok)
  return { threads: t.value, result: explore(t.value, i.value) }
}

// Búsqueda en profundidad independiente: cuenta estados alcanzables y bloqueos.
function dfs(threads: ThreadProgram[], init: Map<string, number>) {
  const names = semaphoreNames(threads)
  const seen = new Set<string>()
  let deadlocks = 0
  const go = (pcs: number[], sems: number[]) => {
    const k = `${pcs}|${sems}`
    if (seen.has(k)) return
    seen.add(k)
    if (pcs.every((p, i) => p === threads[i].ops.length)) return
    let moved = false
    threads.forEach((t, i) => {
      const op = t.ops[pcs[i]]
      if (!op) return
      const j = names.indexOf(op.sem)
      if (op.kind === "P" && sems[j] <= 0) return
      moved = true
      const np = [...pcs]
      np[i]++
      const ns = [...sems]
      if (op.kind === "P") ns[j]--
      if (op.kind === "V") ns[j]++
      go(np, ns)
    })
    if (!moved) deadlocks++
  }
  go(threads.map(() => 0), names.map((n) => init.get(n) ?? 1))
  return { states: seen.size, deadlocks }
}

suite("semáforos y interbloqueos", () => {
  test("orden contrario en dos cerrojos: interbloqueo con ciclo", () => {
    const { result } = run("T1: P(a) P(b) V(b) V(a)\nT2: P(b) P(a) V(a) V(b)")
    assert.equal(result.deadlocks.length, 1)
    assert.deepEqual([...result.deadlocks[0].cycle!].sort(), ["T1", "T2"])
    assert.equal(result.deadlocks[0].trace.length, 2)
    assert.ok(result.canFinish)
  })
  test("mismo orden: sin interbloqueo y exclusión mutua", () => {
    const { result } = run("T1: P(a) P(b) V(b) V(a)\nT2: P(a) P(b) V(b) V(a)")
    assert.equal(result.deadlocks.length, 0)
    assert.equal(result.maxInside.a, 1)
  })
  test("tres filósofos: todos izquierda-derecha se bloquean; invertir uno lo evita", () => {
    assert.ok(run("F1: P(t1) P(t2) V(t2) V(t1)\nF2: P(t2) P(t3) V(t3) V(t2)\nF3: P(t3) P(t1) V(t1) V(t3)").result.deadlocks.length > 0)
    assert.equal(run("F1: P(t1) P(t2) V(t2) V(t1)\nF2: P(t2) P(t3) V(t3) V(t2)\nF3: P(t1) P(t3) V(t3) V(t1)").result.deadlocks.length, 0)
  })
  test("contra una búsqueda en profundidad independiente", () => {
    const sources = ["T1: P(a) P(b) V(b) V(a)\nT2: P(b) P(a) V(a) V(b)\nT3: P(a) V(a)", "T1: P(s) work V(s)\nT2: P(s) work V(s)", "P: P(vacio) work V(lleno)\nC: P(lleno) work V(vacio)"]
    for (const text of sources) {
      const t = parseThreads(text)
      assert.ok(t.ok)
      const init = new Map<string, number>(semaphoreNames(t.value).map((n) => [n, n === "lleno" ? 0 : 1]))
      const mine = explore(t.value, init)
      const other = dfs(t.value, init)
      assert.equal(mine.states, other.states)
      assert.equal(mine.deadlocks.length, other.deadlocks)
    }
  })
  test("semáforo contador: 2 permisos dejan pasar a 2 hilos", () => {
    assert.equal(run("A: P(s) V(s)\nB: P(s) V(s)\nC: P(s) V(s)", "s=2").result.maxInside.s, 2)
  })
  test("un hilo que espera un V que nunca llega se bloquea", () => {
    const { result } = run("T1: P(x)", "x=0")
    assert.equal(result.deadlocks.length, 1)
    assert.equal(result.canFinish, false)
  })
})

suite("aceleración paralela", () => {
  test("Amdahl: 90 % paralelo con 8 núcleos, límite 10", () => {
    assert.ok(Math.abs(amdahlSpeedup(0.9, 8) - 1 / (0.1 + 0.9 / 8)) < 1e-12)
    assert.ok(Math.abs(amdahlSpeedup(0.9, 8) - 4.7058823529) < 1e-9)
    assert.equal(amdahlLimit(0.9).toFixed(6), "10.000000")
    assert.equal(amdahlLimit(1), Infinity)
  })
  test("Gustafson", () => {
    assert.equal(gustafsonSpeedup(0.1, 8), 8 - 0.1 * 7)
  })
  test("Karp-Flatt devuelve la fracción secuencial de Amdahl", () => {
    for (const p of [0.5, 0.8, 0.95]) for (const n of [2, 4, 16]) assert.ok(Math.abs(karpFlatt(amdahlSpeedup(p, n), n) - (1 - p)) < 1e-12)
  })
  test("núcleos para una aceleración objetivo", () => {
    const n = coresFor(0.95, 10)!
    assert.ok(Math.abs(amdahlSpeedup(0.95, n) - 10) < 1e-9)
    assert.equal(coresFor(0.9, 10), null)
    assert.ok(efficiency(4, 8) === 0.5)
  })
})
