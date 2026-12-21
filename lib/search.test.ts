import assert from "node:assert/strict"
import { describe, it } from "node:test"
import { createSearch } from "./search-engine.ts"
import { groupByKind, SEARCH_KINDS, type SearchItem } from "./search.ts"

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

const searchItems = (items: SearchItem[], query: string) => createSearch(items)(query).results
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

  it("una palabra clave exacta gana a una que solo la contiene", () => {
    const items = [{ ...other, key: "partial", title: "Apuntes sueltos", keywords: ["ALN avanzado"] }, { ...other, key: "exact", title: "Otros apuntes", keywords: ["ALN"] }]
    assert.deepEqual(keys(items, "aln"), ["exact", "partial"])
    assert.deepEqual(keys(items, "avan"), ["partial"])
  })

  it("una variante de varias palabras entra entera: «cálculo 1» encuentra «Cálculo I»", () => {
    const calculo: SearchItem = { kind: "subject", key: "subject-3", title: "Cálculo I", keywords: ["Cálculo 1"], href: "/", subjectId: 3 }
    assert.deepEqual(keys([calculo], "calculo 1"), ["subject-3"])
    const without = createSearch([{ ...calculo, keywords: [] }])("calculo 1")
    assert.equal(without.approximate, true)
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

describe("lo que escribe la gente (#582)", () => {
  const item = (key: string, title: string, rest: Partial<SearchItem> = {}): SearchItem => ({ kind: "tool", key, title, href: "/", ...rest })
  const items = [
    item("inversa", "Determinante, inversa y rango de matrices"),
    item("auto", "Autovalores y diagonalización", { keywords: ["matriz", "RSA"] }),
    item("binomial", "Distribución binomial", { hiddenContext: "Probabilidad" }),
    item("karnaugh", "Mapas de Karnaugh"),
    item("rk", "Runge-Kutta de orden 4"),
    item("student", "Distribución t de Student"),
  ]

  it("las palabras vacías no se exigen, pero solas se buscan", () => {
    assert.deepEqual(keys(items, "cómo calcular la inversa de una matriz"), ["inversa"])
    assert.deepEqual(keys([item("calc", "Calculadora de subredes")], "calculadora"), ["calc"])
  })

  it("casa por la raíz: diagonalizar, diagonalizable y diagonalización; matriz y matrices", () => {
    for (const query of ["diagonalizar", "diagonalizable", "diagonalizacion", "DIAGONALIZACIÓN"]) assert.deepEqual(keys(items, query), ["auto"], query)
    assert.deepEqual(keys(items, "matriz").sort(), ["auto", "inversa"])
  })

  it("perdona erratas solo si no hay nada escrito así", () => {
    assert.deepEqual(keys(items, "binomal"), ["binomial"])
    assert.deepEqual(keys([...items, item("binomal", "Binomal")], "binomal"), ["binomal"])
    assert.deepEqual(keys(items, "bino"), ["binomial"])
    assert.deepEqual(keys(items, "xyz"), [])
  })

  it("las palabras casan desde el principio: «rsa» no está en «inversa»", () => {
    assert.deepEqual(keys(items, "rsa"), ["auto"])
  })

  it("si no casan todas, da lo más parecido y lo dice", () => {
    const search = createSearch(items)
    const near = search("karnaugh de 4 variables")
    assert.deepEqual([near.approximate, near.results.map((result) => result.key)], [true, ["karnaugh"]])
    assert.equal(search("karnaugh").approximate, false)
    assert.deepEqual(search("receta casera"), { results: [], approximate: false })
  })

  it("una letra suelta ordena, pero no descarta", () => {
    assert.deepEqual(keys(items, "distribución t"), ["student", "binomial"])
  })

  it("se resalta lo escrito o, si casa por la raíz o con una errata, la palabra entera", () => {
    const marked = (query: string) => searchItems(items, query)[0].ranges.map(([start, end]) => searchItems(items, query)[0].title.slice(start, end))
    assert.deepEqual(marked("diagonaliz"), ["diagonaliz"])
    assert.deepEqual(marked("inversa matriz"), ["inversa", "matrices"])
    assert.deepEqual(marked("binomal"), ["binomial"])
  })

  it("el contexto que no se enseña cuenta, y sin palabras no hay resultados", () => {
    assert.deepEqual(keys(items, "probabilidad"), ["binomial"])
    for (const query of ["", "   ", "¿?"]) assert.deepEqual(keys(items, query), [])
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
