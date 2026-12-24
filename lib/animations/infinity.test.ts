import assert from "node:assert/strict"
import { test } from "node:test"
import { DIGITS, FIRST_LIST, missing, partner, snake, withNew } from "./infinity.ts"

test("el número nuevo no está nunca en la lista", () => {
  let list = FIRST_LIST
  for (let round = 0; round < 50; round++) {
    const fresh = missing(list)
    list.forEach((row, i) => assert.notEqual(row[i], fresh[i]))
    assert.equal(list.length, DIGITS)
    assert.ok(fresh.every((digit) => digit === 5 || digit === 6))
    list = withNew(list)
  }
})
test("cada número tiene su pareja y no se repite ninguna", () => {
  for (const kind of ["pares", "enteros"] as const) {
    const list = Array.from({ length: 101 }, (_, n) => partner(kind, n))
    assert.equal(new Set(list).size, 101)
  }
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => Math.abs(partner("enteros", n))), [0, 1, 1, 2, 2])
  for (let k = -50; k <= 50; k++) assert.ok(Array.from({ length: 101 }, (_, n) => partner("enteros", n)).some((value) => value === k || value + k === 0))
})
test("la fila de fracciones pasa por todas una vez y va de vecina en vecina", () => {
  const list = snake(7)
  assert.equal(list.length, 28)
  const numbered = list.filter(({ order }) => order !== null)
  assert.equal(new Set(numbered.map(({ up, down }) => up / down)).size, numbered.length)
  assert.deepEqual(numbered.map(({ order }) => order), numbered.map((_, i) => i + 1))
  list.slice(1).forEach(({ up, down }, i) => assert.ok(Math.abs(up - list[i].up) <= 1 && Math.abs(down - list[i].down) <= 1))
  for (const { up, down } of list) assert.ok(numbered.some((one) => one.up * down === one.down * up))
})
