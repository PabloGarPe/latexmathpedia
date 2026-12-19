import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { continueFoot, mostRecent, parseTime, sinceLabel } from "./continue.ts"

const at = (iso: string) => Date.parse(iso)

describe("mostRecent", () => {
  it("mezcla las listas por fecha y se queda con las más recientes", () => {
    const entries = [
      { at: at("2026-12-10T10:00:00Z"), item: "pdf-a" },
      { at: at("2026-12-12T10:00:00Z"), item: "quiz-b" },
      { at: at("2026-12-11T10:00:00Z"), item: "pdf-c" },
      { at: at("2026-12-09T10:00:00Z"), item: "quiz-d" },
    ]
    assert.deepEqual(mostRecent(entries).map((entry) => entry.item), ["quiz-b", "pdf-c", "pdf-a"])
    assert.deepEqual(mostRecent(entries, 1).map((entry) => entry.item), ["quiz-b"])
  })
  it("descarta lo que no tiene fecha válida", () => {
    const entries = [
      { at: NaN, item: "sin fecha" },
      { at: 0, item: "cero" },
      { at: at("2026-12-10T10:00:00Z"), item: "ok" },
    ]
    assert.deepEqual(mostRecent(entries).map((entry) => entry.item), ["ok"])
  })
  it("a igualdad de fecha, el orden de entrada", () => {
    const same = at("2026-12-10T10:00:00Z")
    assert.deepEqual(mostRecent([{ at: same, item: "1" }, { at: same, item: "2" }]).map((entry) => entry.item), ["1", "2"])
  })
  it("sin nada, nada", () => {
    assert.deepEqual(mostRecent([]), [])
  })
})

describe("parseTime", () => {
  it("un ISO o null", () => {
    assert.equal(parseTime("2026-12-12T16:33:15Z"), Date.UTC(2026, 11, 12, 16, 33, 15))
    assert.equal(parseTime(null), null)
    assert.equal(parseTime(undefined), null)
    assert.equal(parseTime("no es una fecha"), null)
  })
})

describe("sinceLabel", () => {
  // 12 dic 2026, 15:00 en Madrid (UTC+1 en invierno).
  const now = at("2026-12-12T14:00:00Z")
  it("hoy: ahora mismo, minutos y horas", () => {
    assert.equal(sinceLabel(now - 20_000, now), "ahora mismo")
    assert.equal(sinceLabel(now - 5 * 60_000, now), "hace 5 minutos")
    assert.equal(sinceLabel(now - 2 * 3_600_000, now), "hace 2 horas")
  })
  it("el día de calendario es el de Madrid, no 24 h", () => {
    // 00:30 de Madrid del 12 (23:30Z del 11) visto a las 15:00 del 12: sigue siendo hoy (14 h y media).
    assert.equal(sinceLabel(at("2026-12-11T23:30:00Z"), now), "hace 15 horas")
    // 23:30 de Madrid del 11 (22:30Z), a solo 15 h: ayer.
    assert.equal(sinceLabel(at("2026-12-11T22:30:00Z"), now), "ayer")
    // Casi 24 h pero del mismo día de calendario no se da: 15:30 del 11 es ayer.
    assert.equal(sinceLabel(at("2026-12-11T14:30:00Z"), now), "ayer")
  })
  it("de 2 a 6 días, en días", () => {
    assert.equal(sinceLabel(at("2026-12-10T14:00:00Z"), now), "anteayer")
    assert.equal(sinceLabel(at("2026-12-09T14:00:00Z"), now), "hace 3 días")
    assert.equal(sinceLabel(at("2026-12-06T14:00:00Z"), now), "hace 6 días")
  })
  it("pasada una semana, el día y el mes", () => {
    assert.equal(sinceLabel(at("2026-12-05T14:00:00Z"), now), "el 5 dic")
    assert.equal(sinceLabel(at("2026-11-02T14:00:00Z"), now), "el 2 nov")
  })
  it("una fecha futura (reloj descuadrado) no da «hace» negativo", () => {
    assert.equal(sinceLabel(now + 3_600_000, now), "ahora mismo")
  })
})

describe("continueFoot", () => {
  const now = at("2026-12-12T14:00:00Z")
  it("«Abierto hace 2 horas» y «Hecho hace 3 días»", () => {
    assert.equal(continueFoot("Abierto", now - 2 * 3_600_000, now), "Abierto hace 2 horas")
    assert.equal(continueFoot("Hecho", at("2026-12-09T14:00:00Z"), now), "Hecho hace 3 días")
  })
})
