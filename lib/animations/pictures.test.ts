import assert from "node:assert/strict"
import { test } from "node:test"
import { areaOf, closest, coast, descent, flakeArea, flakeLength, gap, guestIn, inner, ninesToBeat, roomOf, snowflake, type Plan, type Spot } from "./pictures.ts"

const near = (a: number, b: number, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ${b}`)
const length = (points: Spot[]) => points.slice(1).reduce((sum, one, i) => sum + Math.hypot(one.x - points[i].x, one.y - points[i].y), 0)
test("en el hotel cada habitación tiene un huésped, y uno solo", () => {
  for (const plan of ["uno", "autobus", "todos"] as Plan[]) for (let room = 1; room <= 500; room++) assert.equal(roomOf(plan, guestIn(plan, room)), room)
  const rooms = new Set<number>()
  for (let bus = 0; bus < 8; bus++) for (let seat = 1; seat <= 50; seat++) rooms.add(roomOf("todos", { bus, seat }))
  assert.equal(rooms.size, 400)
})
test("a cualquier número menor que 1 se le pasa con unos cuantos nueves", () => {
  for (const digits of ["9", "99", "5", "998", "9999123", "0", ""]) {
    const nines = ninesToBeat(digits)
    assert.ok(Number(`0.${"9".repeat(nines)}`) > Number(`0.${digits || 0}`))
    if (nines > 1) assert.ok(Number(`0.${"9".repeat(nines - 1)}`) <= Number(`0.${digits}`))
  }
})
test("la raíz de 2: el solape y los huecos se compensan, y ninguna fracción acierta", () => {
  for (const pair of [{ a: 17, b: 12 }, { a: 99, b: 70 }, { a: 41, b: 29 }]) {
    const small = inner(pair)
    // Lo que falta fuera menos lo que se cuenta dos veces es la diferencia de áreas, cambiada de signo dentro.
    assert.equal(gap(small), -gap(pair))
    assert.deepEqual(descent(pair).at(-1), { a: 1, b: 1 })
  }
  for (let b = 1; b <= 5000; b++) assert.notEqual(gap(closest(b)), 0)
})
test("el copo: el borde crece sin parar y el área se queda en 8/5", () => {
  const base = areaOf(snowflake(0))
  for (let level = 0; level <= 5; level++) {
    const flake = snowflake(level)
    assert.equal(flake.length, 3 * 4 ** level)
    near(length([...flake, flake[0]]), flakeLength(level))
    near(areaOf(flake) / base, flakeArea(level))
    near(length(coast(level)), (4 / 3) ** level)
    assert.ok(coast(level).every(({ y }) => y >= -1e-12))
  }
  near(flakeArea(40), 1.6)
})
