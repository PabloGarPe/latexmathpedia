import assert from "node:assert/strict"
import { test } from "node:test"
import { dayName, manyGames, matchesYours, matchingPairs, openDoor, otherDoor, pairsOf, roomBirthdays, sharedBirthday } from "./chance.ts"

test("la puerta abierta nunca es la elegida ni la del premio, y cambiar gana 6 de los 9 casos", () => {
  let wins = 0
  for (let prize = 0; prize < 3; prize++) for (let pick = 0; pick < 3; pick++) for (const coin of [0, 0.5, 0.999]) {
    const opened = openDoor(prize, pick, coin)
    assert.ok(opened !== prize && opened !== pick)
    if (otherDoor(pick, opened) === prize) wins++
  }
  assert.equal(wins, 18)
})

test("en mil partidas cambiar gana dos de cada tres, y la mitad si se abre al azar", () => {
  const share = (host: "sabe" | "azar") => {
    const last = manyGames(host, 1000).at(-1)!
    assert.equal(last.games, 1000)
    assert.equal(last.stay + last.change, 1000)
    return last.change / 1000
  }
  assert.ok(Math.abs(share("sabe") - 2 / 3) < 0.03)
  assert.ok(Math.abs(share("azar") - 1 / 2) < 0.03)
})

test("los cumpleaños: 23 personas, 253 parejas y más de la mitad", () => {
  assert.equal(pairsOf(23), 253)
  assert.ok(sharedBirthday(22) < 0.5 && sharedBirthday(23) > 0.5)
  assert.ok(Math.abs(sharedBirthday(23) - 0.5073) < 1e-4)
  assert.ok(Math.abs(sharedBirthday(70) - 0.99916) < 1e-5)
  assert.ok(matchesYours(252) < 0.5 && matchesYours(253) > 0.5)
  // Las salas sorteadas dan lo que dice la fórmula.
  const rooms = Array.from({ length: 3000 }, (_, seed) => matchingPairs(roomBirthdays(seed).slice(0, 23)).length > 0).filter(Boolean).length
  assert.ok(Math.abs(rooms / 3000 - 0.507) < 0.03)
  assert.deepEqual([0, 31, 364].map(dayName), ["1 ene", "1 feb", "31 dic"])
})
