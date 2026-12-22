import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { ISOLATION_LEVELS, runLocking } from "./locking.ts"
import { runJob } from "./mapreduce.ts"
import { availability, binomial, grid, quorum } from "./replication.ts"
import { parseSchedule } from "./transactions.ts"

const sched = (t: string) => {
  const p = parseSchedule(t)
  assert.ok(p.ok)
  return p.value
}

suite("bloqueos 2PL estricto", () => {
  test("lecturas compartidas no esperan", () => {
    const r = runLocking(sched("R1(A) R2(A) C1 C2"))
    assert.ok(r.ok && r.value.waits === 0 && r.value.deadlock === null && r.value.blocked.length === 0)
  })
  test("una escritura bloquea a otra transacción hasta el commit", () => {
    const r = runLocking(sched("W1(A) R2(A) C1 C2"))
    assert.ok(r.ok)
    assert.equal(r.value.waits, 1)
    const order = r.value.executed.map((o) => `${o.kind}${o.txn}`)
    assert.deepEqual(order, ["W1", "C1", "R2", "C2"])
  })
  test("el interbloqueo se detecta con su ciclo", () => {
    const r = runLocking(sched("W1(A) W2(B) W1(B) W2(A) C1 C2"))
    assert.ok(r.ok)
    assert.deepEqual([...r.value.deadlock!].sort(), [1, 2])
    assert.deepEqual([...r.value.blocked].sort(), [1, 2])
  })
  test("el resultado es serializable por orden de fin: sin interbloqueo cada dato se toca en orden de commit", () => {
    let seed = 7
    const rnd = (k: number) => (seed = (seed * 1103515245 + 12345) % 2147483648) % k
    for (let t = 0; t < 80; t++) {
      const tokens: string[] = []
      const n = 2 + rnd(2)
      const per = Array.from({ length: n }, () => Array.from({ length: 1 + rnd(3) }, () => `${rnd(2) ? "W" : "R"}#(${"AB"[rnd(2)]})`))
      let alive = per.map((_, i) => i)
      const idx = per.map(() => 0)
      while (alive.length) {
        const i = alive[rnd(alive.length)]
        if (idx[i] < per[i].length) tokens.push(per[i][idx[i]++].replace("#", String(i + 1)))
        else (tokens.push(`C${i + 1}`), (alive = alive.filter((x) => x !== i)))
      }
      const r = runLocking(sched(tokens.join(" ")))
      assert.ok(r.ok)
      if (r.value.deadlock) continue
      assert.equal(r.value.blocked.length, 0)
      // Dos operaciones conflictivas de transacciones distintas se ejecutan en el orden de commit de las dos.
      const ex = r.value.executed
      const commitAt = new Map(ex.filter((o) => o.kind === "C").map((o, k) => [o.txn, k]))
      for (let a = 0; a < ex.length; a++) for (let b = a + 1; b < ex.length; b++) {
        const x = ex[a], y = ex[b]
        if (x.item && x.item === y.item && x.txn !== y.txn && (x.kind === "W" || y.kind === "W")) assert.ok(commitAt.get(x.txn)! < commitAt.get(y.txn)!, tokens.join(" "))
      }
    }
  })
  test("niveles de aislamiento: cada nivel permite menos anomalías", () => {
    const count = (l: (typeof ISOLATION_LEVELS)[number]) => [l.dirty, l.unrepeatable, l.phantom].filter(Boolean).length
    assert.deepEqual(ISOLATION_LEVELS.map(count), [3, 2, 1, 0])
  })
})

suite("quórums", () => {
  test("R + W > N garantiza leer lo último: contraste con enumeración de subconjuntos", () => {
    for (let n = 1; n <= 7; n++) for (let w = 1; w <= n; w++) for (let r = 1; r <= n; r++) {
      const q = quorum(n, r, w, 0.9)
      assert.ok(q.ok)
      // Enumeración: la escritura va a los w primeros nodos; se lee cada subconjunto de r nodos.
      let stale = 0, total = 0
      for (let mask = 0; mask < 1 << n; mask++) {
        let bits = 0
        for (let i = 0; i < n; i++) if (mask & (1 << i)) bits++
        if (bits !== r) continue
        total++
        let seen = false
        for (let i = 0; i < w; i++) if (mask & (1 << i)) seen = true
        if (!seen) stale++
      }
      assert.ok(Math.abs(q.value.staleProbability - stale / total) < 1e-12, `${n} ${r} ${w}`)
      assert.equal(q.value.staleProbability === 0, r + w > n)
    }
  })
  test("disponibilidad y tolerancia", () => {
    assert.equal(binomial(5, 2), 10)
    assert.ok(Math.abs(availability(3, 2, 0.9) - (3 * 0.81 * 0.1 + 0.729)) < 1e-12)
    const q = quorum(5, 3, 3, 0.99)
    assert.ok(q.ok && q.value.strongReads && q.value.writeConflicts && q.value.toleratedWriteFailures === 2)
    assert.ok(!quorum(5, 6, 1, 0.9).ok)
    assert.equal(grid(3, 0.9).length, 9)
  })
})

suite("Map/Reduce", () => {
  const lines = ["el gato y el perro", "el perro corre", "un gato duerme"]
  test("WordCount coincide con el recuento directo, con y sin combinador", () => {
    const direct = new Map<string, number>()
    for (const w of lines.join(" ").split(" ")) direct.set(w, (direct.get(w) ?? 0) + 1)
    for (const comb of [false, true]) {
      const r = runJob(lines, "wordcount", 2, 2, comb)
      assert.ok(r.ok)
      assert.deepEqual(Object.fromEntries(r.value.result.map((x) => [x.key, x.value])), Object.fromEntries(direct))
    }
    const a = runJob(lines, "wordcount", 2, 2, false)
    const b = runJob(lines, "wordcount", 2, 2, true)
    assert.ok(a.ok && b.ok && b.value.shipped < a.value.shipped && a.value.emitted === 11)
  })
  test("suma, máximo y media por clave", () => {
    const data = ["a 3", "b 5", "a 7", "b 1"]
    const get = (job: "sum" | "max" | "average") => {
      const r = runJob(data, job, 2, 1, true)
      assert.ok(r.ok)
      return Object.fromEntries(r.value.result.map((x) => [x.key, x.value]))
    }
    assert.deepEqual(get("sum"), { a: 10, b: 6 })
    assert.deepEqual(get("max"), { a: 7, b: 5 })
    assert.deepEqual(get("average"), { a: 5, b: 3 })
    assert.ok(!runJob(["sin valor"], "sum", 1, 1, false).ok)
  })
  test("índice invertido", () => {
    const r = runJob(["gato perro", "perro"], "index", 1, 1, false)
    assert.ok(r.ok)
    assert.deepEqual(Object.fromEntries(r.value.result.map((x) => [x.key, x.value])), { gato: "L1", perro: "L1, L2" })
  })
})
