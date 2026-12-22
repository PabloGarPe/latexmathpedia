import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { areaEntries, catalogSearch, hitsByArea, subjectEntries, SUGGESTED_QUERIES, viewFromHash, type CatalogArea, type CatalogGroup, type CatalogTool } from "./catalog.ts"
import { LEGACY_CATEGORIES, toolHref, toolShortTitle, TOOL_CATEGORY_BLOCKS, TOOL_CATEGORY_DESCRIPTIONS, TOOL_CATEGORY_LABELS, TOOL_GROUPS, TOOLS, type ToolCategory } from "./registry.ts"
import { toolKeywords } from "./search-index.ts"

// Con el registro de verdad: lo que pasa `page.tsx` al cliente.
const tools: CatalogTool[] = TOOLS.map((tool) => ({
  slug: tool.slug,
  title: toolShortTitle(tool.title),
  href: toolHref(tool.slug),
  summary: tool.summary,
  category: tool.category,
  group: tool.group,
  subjectIds: tool.subjectIds,
  keywords: toolKeywords(tool),
}))
const areas: CatalogArea[] = (Object.keys(TOOL_CATEGORY_LABELS) as ToolCategory[])
  .filter((category) => TOOLS.some((tool) => tool.category === category))
  .map((category) => ({ category, label: TOOL_CATEGORY_LABELS[category], description: TOOL_CATEGORY_DESCRIPTIONS[category], block: TOOL_CATEGORY_BLOCKS[category] }))
const groups: CatalogGroup[] = TOOL_GROUPS.map((group) => ({ id: group.id, category: group.category, label: group.label }))
const byArea = areaEntries(areas, groups, tools)
const bySubject = subjectEntries([{ id: 24, name: "Autómatas" }, { id: 6, name: "ANM" }, { id: 999, name: "Sin herramientas" }], groups, tools)
const search = catalogSearch(tools, groups, areas)
const slugs = (query: string) => search(query).hits.map((hit) => hit.tool.slug)

suite("explorador de herramientas", () => {
  test("doce áreas en tres bloques seguidos, con todas las herramientas una sola vez", () => {
    assert.equal(byArea.length, 12)
    const blocks = byArea.map((entry) => entry.block).filter((block, i, all) => block !== all[i - 1])
    assert.deepEqual(blocks, ["matematicas", "informatica", "general"])
    const all = byArea.flatMap((entry) => entry.sections.flatMap((section) => section.tools.map((tool) => tool.slug)))
    assert.equal(all.length, TOOLS.length)
    assert.equal(new Set(all).size, TOOLS.length)
  })

  test("lo numérico va junto: matrices y EDOs en Métodos numéricos, la teoría en su rama", () => {
    const area = (slug: string) => tools.find((item) => item.slug === slug)?.category
    for (const slug of ["descomposicion-lu-cholesky-qr", "jacobi-gauss-seidel-sor", "ecuaciones-diferenciales-numericas", "tabla-de-butcher"]) assert.equal(area(slug), "analisis-numerico", slug)
    assert.equal(area("autovalores-autovectores"), "algebra")
    assert.equal(area("iterantes-de-picard"), "analisis")
  })

  test("buscar «contraste» da los contrastes de Estadística", () => {
    const found = slugs("contraste")
    for (const slug of ["contraste-hipotesis-media", "contraste-hipotesis-proporcion", "contraste-hipotesis-varianza", "contraste-bondad-de-ajuste", "contraste-independencia"]) {
      assert.ok(found.includes(slug), slug)
    }
  })

  test("«autómata pila» da el autómata con pila y «maxwell», nada", () => {
    assert.deepEqual(slugs("autómata pila"), ["automata-de-pila"])
    assert.deepEqual(slugs("maxwell"), [])
  })

  test("sin tildes ni mayúsculas, y las palabras clave cuentan", () => {
    assert.ok(slugs("SIMPLEX").includes("metodo-simplex"))
    assert.ok(slugs("p-valor").includes("contraste-hipotesis-media"))
    assert.ok(slugs("AFD").includes("simulador-automatas-finitos"))
    assert.ok(slugs("runge-kutta").includes("runge-kutta-paso-a-paso"))
    assert.ok(slugs("IEEE 754").includes("ieee-754"))
    assert.ok(slugs("normal").includes("distribucion-normal"))
  })

  test("las cinco búsquedas sugeridas dan resultados", () => {
    for (const query of SUGGESTED_QUERIES) assert.ok(slugs(query).length > 0, query)
  })

  test("los resultados traen el tramo del título para resaltarlo", () => {
    const hit = search("poisson").hits.find((item) => item.tool.slug === "distribucion-poisson")
    assert.ok(hit && hit.ranges.length === 1)
    assert.equal(hit.tool.title.slice(hit.ranges[0][0], hit.ranges[0][1]).toLowerCase(), "poisson")
  })

  test("los resultados se reparten por área, primero la del mejor", () => {
    const { hits } = search("matriz")
    const entries = hitsByArea(hits, areas)
    assert.equal(entries[0].area.category, hits[0].tool.category)
    assert.equal(entries.reduce((n, entry) => n + entry.hits.length, 0), hits.length)
    assert.ok(entries.length >= 2)
  })

  test("por asignatura: solo las suyas, en secciones de varias áreas, y sin las que no tienen ninguna", () => {
    assert.deepEqual(bySubject.map((entry) => entry.key), ["asignatura-24", "asignatura-6"])
    const automata = bySubject[0]
    assert.ok(automata.tools.every((tool) => tool.subjectIds.includes(24)))
    assert.equal(automata.tools.length, TOOLS.filter((tool) => tool.subjectIds.includes(24)).length)
    assert.equal(automata.sections.reduce((n, section) => n + section.tools.length, 0), automata.tools.length)
    assert.ok(new Set(automata.tools.map((tool) => tool.category)).size > 1)
  })

  test("el hash: área, asignatura, la vista sin elegir y lo desconocido", () => {
    const views = { area: byArea, asignatura: bySubject }
    assert.deepEqual(viewFromHash("#area-algebra", views), { view: "area", key: "area-algebra" })
    assert.deepEqual(viewFromHash("#asignatura-6", views), { view: "asignatura", key: "asignatura-6" })
    assert.deepEqual(viewFromHash("#por-asignatura", views), { view: "asignatura", key: null })
    for (const hash of ["", "#area-nada", "#asignatura-999", "#area-constructor"]) assert.equal(viewFromHash(hash, views, LEGACY_CATEGORIES), null, hash)
    assert.equal(viewFromHash("#por-asignatura", { area: byArea, asignatura: [] }), null)
  })

  test("los enlaces a las áreas antiguas llevan a una que existe", () => {
    const views = { area: byArea, asignatura: bySubject }
    for (const old of ["estadistica", "algebra", "analisis", "analisis-numerico", "ecuaciones-diferenciales", "optimizacion", "algoritmia", "arquitectura", "electronica", "sistemas", "informatica", "programacion", "utilidades"]) {
      assert.ok(viewFromHash(`#area-${old}`, views, LEGACY_CATEGORIES), old)
    }
    assert.equal(viewFromHash("#area-optimizacion", views, LEGACY_CATEGORIES)?.key, "area-discreta")
  })
})
