import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { need, parseState, requestResources, safety, type BankerState } from "./banker.ts"

// Ejemplo de Silberschatz, «Operating System Concepts»: 5 procesos y los recursos A, B y C.
const book = (): BankerState => {
  const parsed = parseState("0 1 0\n2 0 0\n3 0 2\n2 1 1\n0 0 2", "7 5 3\n3 2 2\n9 0 2\n2 2 2\n4 3 3", "3 3 2")
  assert.ok(parsed.ok)
  return parsed.value
}

// Todas las permutaciones de los procesos, comprobando a mano si cada una es una secuencia segura.
function bruteForceCount(state: BankerState) {
  const n = state.allocation.length
  const needs = need(state)
  let count = 0
  const walk = (done: boolean[], work: number[], depth: number) => {
    if (depth === n) {
      count++
      return
    }
    for (let i = 0; i < n; i++) {
      if (done[i] || !needs[i].every((value, j) => value <= work[j])) continue
      done[i] = true
      walk(done, work.map((value, j) => value + state.allocation[i][j]), depth + 1)
      done[i] = false
    }
  }
  walk(new Array(n).fill(false), state.available, 0)
  return count
}

describe("algoritmo del banquero", () => {
  test("necesidad = máximo − asignación", () => {
    assert.deepEqual(need(book()), [[7, 4, 3], [1, 2, 2], [6, 0, 0], [0, 1, 1], [4, 3, 1]])
  })

  test("el estado del libro es seguro y la secuencia es válida", () => {
    const result = safety(book())
    assert.equal(result.safe, true)
    assert.deepEqual(result.sequence, [1, 3, 0, 2, 4])
    assert.deepEqual(result.steps[0], { process: 1, workBefore: [3, 3, 2], workAfter: [5, 3, 2] })
  })

  test("el recuento de secuencias seguras coincide con enumerar todas las permutaciones", () => {
    const state = book()
    assert.equal(safety(state).sequenceCount, bruteForceCount(state))
    const small = parseState("1 0\n0 1\n1 1", "2 1\n1 2\n2 2", "1 1")
    assert.ok(small.ok)
    assert.equal(safety(small.value).sequenceCount, bruteForceCount(small.value))
  })

  test("peticiones del libro: P1 (1,0,2) se concede; después P4 (3,3,0) espera y P0 (0,2,0) deja un estado inseguro", () => {
    const granted = requestResources(book(), 1, [1, 0, 2])
    assert.ok(granted.kind === "granted")
    assert.deepEqual(granted.after.available, [2, 3, 0])
    assert.equal(requestResources(granted.after, 4, [3, 3, 0]).kind, "wait")
    assert.equal(requestResources(granted.after, 0, [0, 2, 0]).kind, "unsafe")
  })

  test("una petición que pasa del máximo declarado", () => {
    assert.equal(requestResources(book(), 3, [1, 0, 0]).kind, "exceeds-need")
  })

  test("estado inseguro: los procesos atascados", () => {
    const parsed = parseState("1 0\n0 1", "2 1\n1 2", "0 0")
    assert.ok(parsed.ok)
    const result = safety(parsed.value)
    assert.equal(result.safe, false)
    assert.deepEqual(result.stuck, [0, 1])
    assert.equal(result.sequenceCount, 0)
  })

  test("errores de formato", () => {
    assert.equal(parseState("1 0", "0 0", "1 1").ok, false)
    assert.equal(parseState("1 0\n2 2", "2 2", "1 1").ok, false)
    assert.equal(parseState("1 0", "2 2", "1 1 1").ok, false)
    assert.equal(parseState("a b", "2 2", "1 1").ok, false)
  })
})
