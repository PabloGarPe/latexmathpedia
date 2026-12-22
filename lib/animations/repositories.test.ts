import assert from "node:assert/strict"
import { test } from "node:test"
import {
  allowed, ANOMALIES, available, book, EMPTY_HOTEL, EMPTY_JPA, holders, inheritanceTables, jpaStep, LEVELS, PAYMENTS, pendingSql, queriesNeeded, runAnomaly, SERVERS, shardOf, STRATEGIES, toggleNetwork, travelling, valueAt, type Jpa, type JpaAction,
} from "./repositories.ts"

test("cada nivel evita justo lo que dice la tabla del estándar", () => {
  const table = LEVELS.map((level) => ANOMALIES.map((anomaly) => runAnomaly(anomaly, level).broken))
  assert.deepEqual(table, [[true, true, true, true], [false, true, true, true], [false, false, true, false], [false, false, false, false]])
})

test("la actualización perdida: o se pierden los 10 o T1 se deshace", () => {
  const lost = ANOMALIES[3]
  assert.equal(runAnomaly(lost, "READ COMMITTED").committed, 50)
  const safe = runAnomaly(lost, "REPEATABLE READ")
  assert.equal(safe.committed, 90)
  assert.equal(safe.timeline.at(-1)!.aborted, true)
  assert.equal(runAnomaly(ANOMALIES[0], "READ UNCOMMITTED").committed, 100)
})

const play = (...actions: JpaAction[]) => actions.reduce<Jpa>((jpa, action) => { assert.ok(allowed(jpa, action), action.type); return jpaStep(jpa, action) }, EMPTY_JPA)
const c = "c"

test("JPA: lo persistente se guarda solo y lo desvinculado no", () => {
  const saved = play({ type: "new" }, { type: "persist", variable: c }, { type: "set", variable: c }, { type: "commit" })
  assert.deepEqual(saved.log, ["INSERT INTO Category VALUES (1, 'Plata')"])
  const changed = jpaStep(saved, { type: "set", variable: c })
  assert.equal(pendingSql(changed), "UPDATE Category SET name = 'Bronce' WHERE id = 1")
  assert.equal(pendingSql(saved), null)
  const detached = jpaStep(jpaStep(saved, { type: "close" }), { type: "set", variable: c })
  assert.equal(detached.entities[0].state, "detached")
  assert.equal(pendingSql(detached), null)
  assert.equal(detached.row, "Plata")
})

test("JPA: merge devuelve otro objeto y el que tenías sigue desvinculado", () => {
  const merged = play({ type: "new" }, { type: "persist", variable: c }, { type: "commit" }, { type: "close" }, { type: "set", variable: c }, { type: "merge", variable: c })
  assert.deepEqual(merged.entities.map(({ variable, state }) => [variable, state]), [["c", "detached"], ["m", "persistent"]])
  assert.equal(pendingSql(jpaStep(merged, { type: "set", variable: c })), pendingSql(merged))
  assert.notEqual(pendingSql(jpaStep(merged, { type: "set", variable: "m" })), pendingSql(merged))
  const removed = jpaStep(jpaStep(merged, { type: "remove", variable: "m" }), { type: "commit" })
  assert.equal(removed.row, null)
  assert.equal(removed.entities[1].state, "transient")
  const again = jpaStep(jpaStep(merged, { type: "close" }), { type: "merge", variable: "m" })
  assert.deepEqual(again.entities.map(({ variable, state }) => [variable, state]), [["c", "detached"], ["m", "persistent"]])
  const copy = play({ type: "new" }, { type: "merge", variable: c })
  assert.deepEqual(copy.entities.map(({ state }) => state), ["transient", "persistent"])
})

test("las tres estrategias guardan los mismos datos; solo una deja huecos", () => {
  for (const strategy of STRATEGIES) {
    const tables = inheritanceTables(strategy)
    const cells = tables.flatMap((table) => table.rows.flatMap((row) => { assert.equal(row.cells.length, table.columns.length); return row.cells }))
    const fields = cells.flatMap((cell) => (cell ? [cell.field] : []))
    assert.equal(new Set(fields).size, fields.length)
    for (const { id } of PAYMENTS) for (const field of ["id", "owner", "first", "second"]) assert.ok(fields.includes(`${id}-${field}`))
    assert.equal(cells.filter((cell) => cell === null).length, strategy === "SINGLE_TABLE" ? 2 * PAYMENTS.length : 0)
  }
  assert.deepEqual([queriesNeeded(100, 100, false), queriesNeeded(100, 0, false), queriesNeeded(100, 100, true)], [101, 1, 1])
})

test("con k copias, un dato aguanta la caída de k − 1 servidores cualesquiera", () => {
  const keys = ["ana", "luis", "eva", "pablo", "sara", "iván", "marta", "hugo"]
  for (const key of keys) {
    assert.ok(shardOf(key) >= 0 && shardOf(key) < SERVERS)
    for (const copies of [1, 2, 3]) {
      assert.equal(new Set(holders(key, copies)).size, copies)
      assert.equal(available(key, copies, holders(key, copies)), false)
      assert.equal(available(key, copies, holders(key, copies).slice(1)), true)
    }
  }
})

test("los esclavos van por detrás del maestro y acaban igual", () => {
  assert.deepEqual([0, 1, 2].map((node) => valueAt(node, 2.6, 1)), [80, 80, 100])
  assert.deepEqual([0, 1, 2].map((node) => valueAt(node, 9.9, 1.5)), [30, 30, 30])
  assert.deepEqual(travelling(2, 1).map(({ node, value }) => [node, value]), [[1, 80], [2, 80]])
  assert.deepEqual(travelling(2, 0), [])
})

test("CAP: con la red cortada, o alguien se queda sin reservar o hay dos dueños", () => {
  const cut = toggleNetwork(EMPTY_HOTEL)
  const both = (policy: Parameters<typeof book>[3]) => book(book(cut, 0, "Ana", policy), 1, "Luis", policy).rooms
  assert.deepEqual(both("consistencia"), [null, null])
  assert.deepEqual(both("maestro"), ["Ana", null])
  assert.deepEqual(both("disponibilidad"), ["Ana", "Luis"])
  assert.equal(toggleNetwork(book(book(cut, 0, "Ana", "disponibilidad"), 1, "Luis", "disponibilidad")).tone, "bad")
  assert.deepEqual(toggleNetwork(book(cut, 0, "Ana", "maestro")).rooms, ["Ana", "Ana"])
  assert.deepEqual(book(book(EMPTY_HOTEL, 0, "Ana", "consistencia"), 1, "Luis", "consistencia").rooms, ["Ana", "Ana"])
})
