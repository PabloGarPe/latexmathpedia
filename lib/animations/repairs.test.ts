import assert from "node:assert/strict"
import { test } from "node:test"
import { answers, broken, complete, culprit, extraBits, letterOf, LETTER_LIST, missed, pointed, remainderOf, slips, START_TILES } from "./repairs.ts"
import { seededRandom } from "../random.ts"

const digits = (text: string) => [...text].map(Number)
test("la letra es el resto entre 23", () => {
  assert.equal(letterOf(digits("12345678")), "Z")
  assert.equal(letterOf(digits("00000000")), "T")
  assert.equal(new Set(LETTER_LIST).size, 23)
  assert.equal(remainderOf(digits("12345678"), 23), 12345678 % 23)
})
test("con 23 no se escapa ningún despiste de una cifra ni de dos vecinas; con 10 y 9, sí", () => {
  const random = seededRandom(2)
  for (let k = 0; k < 200; k++) {
    const number = Array.from({ length: 8 }, () => Math.floor(random() * 10))
    assert.equal(missed(number, 23).length, 0)
    assert.equal(missed(number, 11).length, 0)
    assert.equal(slips(number).filter(({ kind }) => kind === "cifra").length, 72)
  }
  const number = digits("12345678")
  assert.equal(missed(number, 10).filter(({ kind }) => kind === "cifra").length, 63)
  assert.equal(missed(number, 9).filter(({ kind }) => kind === "vecinas").length, 7)
})
test("los círculos señalan siempre el bit cambiado", () => {
  for (let m = 0; m < 16; m++) {
    const bits = complete([m & 1, (m >> 1) & 1, (m >> 2) & 1, m >> 3])
    assert.deepEqual(broken(bits), [false, false, false])
    assert.equal(culprit(bits), null)
    for (let i = 0; i < 7; i++) assert.equal(culprit(bits.map((bit, k) => (k === i ? 1 - bit : bit))), i)
  }
})
test("las cuatro preguntas dan el número de la casilla en binario", () => {
  assert.deepEqual(answers(START_TILES), [false, false, false, false])
  for (let i = 1; i < 16; i++) assert.equal(pointed(START_TILES.map((bit, k) => (k === i ? 1 - bit : bit))), i)
  assert.deepEqual([1, 4, 11, 26, 57, 120].map(extraBits), [2, 3, 4, 5, 6, 7])
})
