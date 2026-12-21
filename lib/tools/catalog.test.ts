import assert from "node:assert/strict"
import { describe as suite, test } from "node:test"
import { areaFromHash, countByArea, filterBySubject, groupsOfArea, hitsByArea, resolveArea, searchCatalog, type CatalogArea, type CatalogGroup, type CatalogTool } from "./catalog.ts"
import { toolHref, toolShortTitle, TOOL_CATEGORY_DESCRIPTIONS, TOOL_CATEGORY_LABELS, TOOL_GROUPS, TOOLS, type ToolCategory } from "./registry.ts"

// Con el registro de verdad: lo que pasa `page.tsx` al cliente.
const tools: CatalogTool[] = TOOLS.map((tool) => ({
  slug: tool.slug,
  title: toolShortTitle(tool.title),
  href: toolHref(tool.slug),
  summary: tool.summary,
  category: tool.category,
  group: tool.group,
  subjectIds: tool.subjectIds,
  keywords: tool.keywords,
}))
const areas: CatalogArea[] = (Object.keys(TOOL_CATEGORY_LABELS) as ToolCategory[])
  .filter((category) => TOOLS.some((tool) => tool.category === category))
  .map((category) => ({ category, label: TOOL_CATEGORY_LABELS[category], description: TOOL_CATEGORY_DESCRIPTIONS[category] }))
const groups: CatalogGroup[] = TOOL_GROUPS.map((group) => ({ id: group.id, category: group.category, label: group.label }))
const slugs = (query: string) => searchCatalog(tools, groups, areas, query).map((hit) => hit.tool.slug)

suite("explorador de herramientas", () => {
  test("trece áreas y todas las herramientas", () => {
    assert.equal(areas.length, 13)
    const counts = countByArea(tools)
    assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), TOOLS.length)
  })

  test("«ecuaciones-diferenciales-numericas» está en Ecuaciones diferenciales, junto a Euler y Runge-Kutta", () => {
    const tool = tools.find((item) => item.slug === "ecuaciones-diferenciales-numericas")
    assert.equal(tool?.category, "ecuaciones-diferenciales")
    assert.equal(tool?.group, tools.find((item) => item.slug === "error-del-metodo-de-euler")?.group)
  })

  test("buscar «contraste» da los contrastes de Estadística", () => {
    const found = slugs("contraste")
    for (const slug of ["contraste-hipotesis-media", "contraste-hipotesis-proporcion", "contraste-hipotesis-varianza", "contraste-bondad-de-ajuste", "contraste-independencia"]) {
      assert.ok(found.includes(slug), slug)
    }
  })

  test("«autómata pila» da el autómata con pila y «fourier», nada", () => {
    assert.deepEqual(slugs("autómata pila"), ["automata-de-pila"])
    assert.deepEqual(slugs("fourier"), [])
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
    for (const query of ["normal", "símplex", "AFD", "Runge-Kutta", "IEEE 754"]) assert.ok(slugs(query).length > 0, query)
  })

  test("los resultados traen el tramo del título para resaltarlo", () => {
    const hit = searchCatalog(tools, groups, areas, "poisson").find((item) => item.tool.slug === "distribucion-poisson")
    assert.ok(hit && hit.ranges.length === 1)
    assert.equal(hit.tool.title.slice(hit.ranges[0][0], hit.ranges[0][1]).toLowerCase(), "poisson")
  })

  test("los resultados se reparten por área en su orden", () => {
    const entries = hitsByArea(searchCatalog(tools, groups, areas, "matriz"), areas)
    const order = areas.map((area) => area.category)
    const seen = entries.map((entry) => order.indexOf(entry.area.category))
    assert.deepEqual(seen, [...seen].sort((a, b) => a - b))
    assert.ok(entries.length >= 2)
  })

  test("el filtro por asignatura recalcula los números y deja áreas a cero", () => {
    const automata = filterBySubject(tools, 24)
    const counts = countByArea(automata)
    assert.ok(counts.informatica > 0)
    assert.equal(counts.estadistica ?? 0, 0)
    assert.equal(filterBySubject(tools, null).length, tools.length)
  })

  test("área por defecto: la elegida si tiene herramientas; si no, la que más tenga", () => {
    const all = countByArea(tools)
    assert.equal(resolveArea(null, areas, all), "estadistica")
    assert.equal(resolveArea("optimizacion", areas, all), "optimizacion")
    const automata = countByArea(filterBySubject(tools, 24))
    assert.equal(resolveArea("estadistica", areas, automata), "informatica")
    assert.equal(resolveArea(null, areas, { algebra: 2, optimizacion: 2, utilidades: 1 }), "algebra")
    assert.equal(resolveArea("estadistica", areas, {}), areas[0].category)
  })

  test("el área del hash, solo si existe", () => {
    assert.equal(areaFromHash("#area-optimizacion", areas), "optimizacion")
    assert.equal(areaFromHash("#area-nada", areas), null)
    assert.equal(areaFromHash("", areas), null)
  })

  test("los grupos de un área salen en orden y sin vacíos", () => {
    const entries = groupsOfArea(groups, filterBySubject(tools, 24), "informatica")
    assert.ok(entries.length > 0 && entries.every((entry) => entry.tools.length > 0))
    assert.equal(groupsOfArea(groups, tools, "estadistica").length, 5)
  })
})
