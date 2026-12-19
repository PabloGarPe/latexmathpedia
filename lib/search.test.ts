import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { groupByKind, SEARCH_KINDS, searchItems, type SearchItem } from "./search.ts"

const subject: SearchItem = {
  kind: "subject",
  key: "subject-1",
  title: "Probabilidad y Estadística",
  keywords: ["PyE", "Fulanito"],
  href: "/asignaturas/1",
  subjectId: 1,
}
const pdf = (key: string, title: string, inherited = ["PyE", "Fulanito"]): SearchItem => ({
  kind: "pdf",
  key,
  title,
  context: "Probabilidad y Estadística · Tema 1",
  inheritedKeywords: inherited,
  href: `/apuntes/${key}`,
  subjectId: 1,
})
const other: SearchItem = { kind: "subject", key: "subject-2", title: "Álgebra Lineal", href: "/asignaturas/2", subjectId: 2 }

const keys = (items: SearchItem[], query: string) => searchItems(items, query).map((result) => result.key)

describe("búsqueda con palabras clave", () => {
  const items = [other, pdf("pdf-1", "Parcial 2023"), pdf("pdf-2", "Resumen del tema 2"), subject]

  it("«pye» encuentra la asignatura primero y luego sus apuntes", () => {
    assert.deepEqual(keys(items, "pye"), ["subject-1", "pdf-1", "pdf-2"])
  })

  it("el profesor encuentra sus asignaturas, y sin tildes ni mayúsculas", () => {
    assert.deepEqual(keys(items, "FULANITO")[0], "subject-1")
  })

  it("«pye parcial» deja los apuntes con «parcial» en el nombre y no el resto", () => {
    assert.deepEqual(keys(items, "pye parcial"), ["pdf-1"])
  })

  it("una palabra clave exacta puntúa como el inicio del título y una parcial como el contexto", () => {
    const exact = searchItems([{ ...other, keywords: ["ALN"] }], "aln")[0]
    const partial = searchItems([{ ...other, keywords: ["ALN avanzado"] }], "avan")[0]
    assert.equal(exact.score, 8)
    assert.equal(partial.score, 1)
  })

  it("una variante de varias palabras entra entera: «cálculo 1» encuentra «Cálculo I»", () => {
    const calculo: SearchItem = { kind: "subject", key: "subject-3", title: "Cálculo I", keywords: ["Cálculo 1"], href: "/", subjectId: 3 }
    assert.deepEqual(keys([calculo], "calculo 1"), ["subject-3"])
    assert.deepEqual(keys([{ ...calculo, keywords: [] }], "calculo 1"), [])
  })

  it("dice por qué palabra clave ha entrado, y solo si ha hecho falta", () => {
    const [result] = searchItems([subject], "pye")
    assert.deepEqual(result.viaKeywords, ["PyE"])
    assert.deepEqual(result.ranges, [])
    const [byTitle] = searchItems([subject], "estadistica")
    assert.deepEqual(byTitle.viaKeywords, [])
    assert.deepEqual(byTitle.ranges.length, 1)
  })

  it("sin palabras clave se comporta como antes", () => {
    assert.deepEqual(keys([other], "lineal"), ["subject-2"])
    assert.deepEqual(keys([other], "pye"), [])
  })
})

describe("ejercicios resueltos y exámenes (#378)", () => {
  const exam: SearchItem = {
    kind: "exam",
    key: "pdf-9",
    title: "Examen final",
    context: "Probabilidad y Estadística · Curso 2024-2025 · Ordinaria de enero · Con solución",
    href: "/apuntes/9",
    subjectId: 1,
  }

  it("el contexto del examen (curso, convocatoria, solución) cuenta al buscar", () => {
    assert.deepEqual(keys([exam], "solucion"), ["pdf-9"])
    assert.deepEqual(keys([exam], "2024 enero"), ["pdf-9"])
    assert.deepEqual(keys([exam], "extraordinaria"), [])
  })

  it("cada tipo de documento tiene su grupo", () => {
    const groups = groupByKind(searchItems([exam, pdf("1", "Examen de práctica")], "examen"))
    assert.deepEqual(groups.exam.map((result) => result.key), ["pdf-9"])
    assert.deepEqual(groups.pdf.map((result) => result.key), ["1"])
    assert.deepEqual(groups.exercises, [])
    assert.deepEqual(Object.keys(groups).sort(), [...SEARCH_KINDS].sort())
  })
})
