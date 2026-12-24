import assert from "node:assert/strict"
import test from "node:test"
import { deliveries, ENVELOPES, FIRST_TTL, hops, LAYERS, MAX_ROUNDS, MESSAGE_BYTES, SEGMENTS } from "./protocols.ts"

test("lo que envuelve una capa es lo que abre la misma capa al otro lado", () => {
  assert.equal(ENVELOPES.length, 2 * LAYERS.length)
  ENVELOPES.slice(0, LAYERS.length).forEach((sent, i) => {
    const received = ENVELOPES[ENVELOPES.length - 1 - i]
    assert.deepEqual({ ...sent, side: "" }, { ...received, side: "" })
  })
  assert.deepEqual(ENVELOPES[3], { side: "emisor", layer: 3, heads: ["MAC", "IP", "TCP"], tail: "FCS", bytes: MESSAGE_BYTES + 58 })
  assert.equal(ENVELOPES[9].bytes, MESSAGE_BYTES)
})

test("en cada enlace cambian las MAC y baja el tiempo de vida", () => {
  for (let routers = 1; routers <= 4; routers++) {
    const steps = hops(routers)
    assert.equal(steps.length, 2 * (routers + 1))
    const pairs = steps.filter(({ link }) => link !== null).map(({ from, to }) => from + to)
    assert.equal(new Set(pairs.join("")).size, 2 * (routers + 1))
    assert.equal(steps[steps.length - 1].ttl, FIRST_TTL - routers)
    assert.equal(steps[steps.length - 1].node, routers + 1)
  }
})

test("se pierda el que se pierda, llega todo, en orden y sin pasar de siete tandas", () => {
  for (let window = 1; window <= 4; window++)
    for (let lost = 0; lost <= SEGMENTS; lost++) {
      const rounds = deliveries(window, lost)
      assert.ok(rounds.length <= MAX_ROUNDS)
      const received = rounds.flatMap(({ sent }) => sent.filter(({ status }) => status === "recibido").map(({ index }) => index))
      assert.deepEqual(received, [1, 2, 3, 4, 5, 6])
      assert.equal(rounds.flatMap(({ sent }) => sent).filter(({ status }) => status === "perdido").length, lost ? 1 : 0)
    }
  assert.equal(deliveries(1, 0).length, 6)
  assert.equal(deliveries(3, 0).length, 2)
  assert.equal(deliveries(3, 2).length, 3)
})
