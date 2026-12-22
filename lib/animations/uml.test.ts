import assert from "node:assert/strict"
import { test } from "node:test"
import { animateUml, parseUml, type UmlBox } from "./uml.ts"

const ONE = `
class Avisador {
  + avisar(tipo, texto)
}
class Email
Avisador ..> Email : crea
`
const TWO = `
abstract class Avisador {
  + avisar(texto)
  # {abstract} crearCanal()
}
interface Canal {
  + enviar(texto)
}
class Email
class AvisadorEmail
Email ..|> Canal
Avisador <|-- AvisadorEmail
AvisadorEmail ..> Email : crea
Avisador --> Canal
`

test("lee clases, miembros y relaciones en los dos sentidos", () => {
  const { classes, relations } = parseUml(TWO)
  assert.deepEqual(classes.map(({ name, kind }) => [name, kind]), [["Avisador", "abstract"], ["Canal", "interface"], ["Email", "class"], ["AvisadorEmail", "class"]])
  assert.deepEqual(classes[0].members[1], { text: "# crearCanal()", abstract: true, static: false })
  assert.deepEqual(relations.map(({ from, kind, to, label }) => [from, kind, to, label]), [
    ["Email", "implements", "Canal", ""],
    ["AvisadorEmail", "extends", "Avisador", ""],
    ["AvisadorEmail", "dependency", "Email", "crea"],
    ["Avisador", "association", "Canal", ""],
  ])
})

test("los errores dicen qué falla", () => {
  assert.throws(() => parseUml("clase A"), /clase A/)
  assert.throws(() => parseUml("class A {\n + f()"), /cierre de «A»/)
  assert.throws(() => parseUml("class A\nA --> B"), /«B» sale/)
})

test("coloca sin solapes, dentro del lienzo y con el padre encima", () => {
  const { width, height, frames } = animateUml([parseUml(ONE), parseUml(TWO)])
  const overlap = (a: UmlBox, b: UmlBox) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
  for (const { boxes, edges } of frames) {
    for (const box of boxes) assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1)
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => assert.ok(!overlap(a, b), `${a.name} y ${b.name}`)))
    for (const { points } of edges) assert.ok(points.length >= 2)
  }
  const box = (name: string) => frames[1].boxes.find((item) => item.name === name)!
  assert.ok(box("Avisador").y < box("AvisadorEmail").y && box("Canal").y < box("Email").y)
  // La flecha de herencia acaba en la clase padre.
  const end = frames[1].edges[1].points.at(-1)!
  assert.ok(Math.abs(end[1] - (box("Avisador").y + box("Avisador").height)) < 1)
})

test("marca lo nuevo y lo que cambia respecto al paso anterior", () => {
  const { frames } = animateUml([parseUml(ONE), parseUml(TWO), parseUml(TWO)])
  assert.ok(frames[0].boxes.every(({ state }) => state === null) && frames[0].edges.every(({ fresh }) => !fresh))
  assert.deepEqual(frames[1].boxes.map(({ state }) => state), ["changed", "new", null, "new"])
  assert.deepEqual(frames[1].boxes[0].members.map(({ fresh }) => fresh), [true, true])
  assert.ok(frames[2].boxes.every(({ state }) => state === null) && frames[2].edges.every(({ fresh }) => !fresh))
  assert.match(frames[1].description, /AvisadorEmail hereda de Avisador\./)
})
