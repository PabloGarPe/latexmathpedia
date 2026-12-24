import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { test } from "node:test"
import { bitsOf, clashes, duration, GUESS, hex, open, PLAIN, printOf, RSA, SECRET, shut, SLOTS, typeOn } from "./locks.ts"
import { backward, correct, fading, FIRST, forward, LAYERS } from "./blame.ts"

test("el candado: lo que se cierra con la pública se abre con la privada, y al revés", () => {
  assert.equal(RSA.p * RSA.q, RSA.N)
  assert.equal((RSA.e * RSA.d) % ((RSA.p - 1) * (RSA.q - 1)), 1)
  for (let m = 0; m < RSA.N; m += 7) { assert.equal(open(shut(m)), m); assert.equal(shut(open(m)), m) }
  assert.equal(shut(65), 2790)
})
test("la huella es SHA-256 y una letra cambia más o menos la mitad", () => {
  for (const text of ["", "gatito", "ñu"]) assert.equal(hex(printOf(text)), createHash("sha256").update(text).digest("hex"))
  const [a, b] = ["gatito", "gatita"].map((text) => bitsOf(printOf(text)))
  const changed = a.filter((bit, i) => bit !== b[i]).length
  assert.ok(changed > 100 && changed < 156, String(changed))
  assert.deepEqual([0.0001, 0.5, 1, 90, 7200, 86400 * 3, 3.156e7 * 2, 3.156e7 * 3e6, 1e30].map(duration), ["nada", "menos de un segundo", "1 segundo", "2 minutos", "2 horas", "3 días", "2 años", "3 millones de años", "más que la edad del universo"])
})
test("Enigma: se descifra con la misma máquina, ninguna letra va a sí misma y el sitio bueno no choca", () => {
  assert.equal(typeOn(SECRET).map(({ output }) => output).join(""), PLAIN)
  assert.ok([...PLAIN].every((letter, i) => letter !== SECRET[i]))
  assert.equal(clashes(PLAIN.indexOf(GUESS)).length, 0)
  const possible = Array.from({ length: SLOTS }, (_, at) => at).filter((at) => clashes(at).length === 0)
  assert.ok(possible.length < SLOTS * 0.75, `${possible} de ${SLOTS}`)
})
test("la culpa es la derivada, y corregir baja el error", () => {
  const { da, db, dc } = backward(FIRST)
  const h = 1e-6
  for (const [key, value] of [["a", da], ["b", db], ["c", dc]] as const) assert.ok(Math.abs((forward({ ...FIRST, [key]: FIRST[key] + h }).error - forward({ ...FIRST, [key]: FIRST[key] - h }).error) / (2 * h) - value) < 1e-6)
  let weights = FIRST
  for (let k = 0; k < 30; k++) { const next = correct(weights); assert.ok(forward(next).error <= forward(weights).error + 1e-12); weights = next }
  assert.ok(forward(weights).error < 1e-3, String(forward(weights).error))
  assert.equal(fading(0.5)[LAYERS - 1], 1)
})
