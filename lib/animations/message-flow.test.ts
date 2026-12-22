import assert from "node:assert/strict"
import { test } from "node:test"
import { clampLabel, columnX, parseFlow } from "./message-flow.ts"

test("lee mensajes, notas, varios destinos y acciones propias", () => {
  const flow = parseFlow("Sujeto | Pantalla | Correo", "\nSujeto -> Sujeto: setNota(9) // Cambia\n\nSujeto -> Pantalla, Correo: actualizar()\n")
  assert.deepEqual(flow.nodes, ["Sujeto", "Pantalla", "Correo"])
  assert.deepEqual(flow.steps, [
    { from: 0, to: [0], label: "setNota(9)", note: "Cambia" },
    { from: 0, to: [1, 2], label: "actualizar()", note: "" },
  ])
})

test("el mensaje puede llevar dos puntos, una URL y flechas", () => {
  const { steps } = parseFlow("A | B", "A -> B: GET https://x.es/a: b -> c")
  assert.equal(steps[0].label, "GET https://x.es/a: b -> c")
  assert.equal(steps[0].note, "")
})

test("los errores dicen qué línea falla", () => {
  assert.throws(() => parseFlow("A | B", "A -> C: hola"), /«C» no está/)
  assert.throws(() => parseFlow("A | B", "A dice hola"), /A dice hola/)
  assert.throws(() => parseFlow("A", "A -> A: x"), /dos participantes/)
  assert.throws(() => parseFlow("A | B", "  "), /ningún mensaje/)
})

test("las columnas se reparten y el rótulo no se sale", () => {
  assert.deepEqual([0, 1, 2, 3].map((i) => columnX(i, 4, 400)), [50, 150, 250, 350])
  assert.equal(clampLabel(50, 200, 400), 100)
  assert.equal(clampLabel(380, 200, 400), 300)
  assert.equal(clampLabel(200, 200, 400), 200)
  assert.equal(clampLabel(10, 500, 400), 200)
})
