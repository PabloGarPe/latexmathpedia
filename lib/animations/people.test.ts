import assert from "node:assert/strict"
import { test } from "node:test"
import { seededRandom } from "../random.ts"
import { ACRONYMS, choicePoints, fitLine, MENU, menuCost, RING_SIZES, ringPositions, sameAnswer, SPAN, spanItems, spanNext, spanStart, type SpanMode } from "./people.ts"

const near = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`)

test("los botones de Hick están todos igual de lejos y no se pisan", () => {
  for (const n of RING_SIZES) {
    const ring = ringPositions(n, 105)
    for (const { x, y } of ring) near(Math.hypot(x, y), 105, 1)
    ring.forEach((a, i) => ring.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 60)))
  }
})

test("quien tarda 300 ms más 150 por bit recupera su recta", () => {
  const choices = RING_SIZES.flatMap((n) => [-20, 20].map((noise) => ({ n, ms: 300 + 150 * Math.log2(n + 1) + noise })))
  const line = fitLine(choicePoints(choices))!
  near(line.slope, 150, 1e-6)
  near(line.intercept, 300, 1e-6)
  assert.equal(fitLine(choicePoints([{ n: 4, ms: 500 }])), null)
})

test("las secuencias tienen los elementos pedidos, sin repetir y sin siglas escondidas", () => {
  const random = seededRandom(5)
  for (const mode of ["letras", "siglas"] as SpanMode[])
    for (let length = SPAN[mode].from; length <= SPAN[mode].to; length++)
      for (let i = 0; i < 40; i++) {
        const items = spanItems(mode, length, random)
        assert.equal(new Set(items).size, length)
        assert.ok(items.every((item) => item.length === SPAN[mode].letters))
        if (mode === "letras") assert.ok(!ACRONYMS.some((word) => items.join("").includes(word)))
      }
  assert.equal(new Set(ACRONYMS).size, ACRONYMS.length)
})

test("la respuesta vale en minúsculas y con espacios, pero en orden", () => {
  assert.ok(sameAnswer("usb pdf", ["USB", "PDF"]))
  assert.ok(!sameAnswer("pdf usb", ["USB", "PDF"]))
  assert.ok(!sameAnswer("", ["B"]))
})

test("la prueba de memoria acaba con dos fallos seguidos o al llegar arriba", () => {
  for (const mode of ["letras", "siglas"] as SpanMode[])
    for (let real = SPAN[mode].from - 1; real <= SPAN[mode].to; real++) {
      let state = spanStart(mode)
      for (let i = 0; !state.over; i++) {
        assert.ok(i < 40)
        state = spanNext(mode, state, state.length <= real)
      }
      assert.equal(state.best, real)
    }
  const again = spanNext("letras", spanNext("letras", spanStart("letras"), false), true)
  assert.deepEqual(again, { length: 5, misses: 0, best: 4, over: false })
})

test("el menú cabe, y junto al cursor nunca cuesta más que arriba", () => {
  for (let n = 2; n <= 10; n++)
    for (let size = 16; size <= 36; size++) {
      const [near, far] = [menuCost(n, size, "cursor"), menuCost(n, size, "arriba")]
      for (const { items } of [near, far]) assert.ok(items[0].y >= 0 && items[n - 1].y + size <= MENU.cursor)
      assert.ok(near.total <= far.total + 1e-9)
      assert.equal(near.decide, far.decide)
    }
})
