import { createSearch } from "../search-engine.ts"

// Lógica pura del explorador de `/herramientas` (#527, #580): las entradas del menú por área o por
// asignatura, partidas en secciones, y la búsqueda. El componente cliente recibe solo lo mínimo de cada herramienta (no el registro),
// así que aquí no se importa el registro: los tipos son los de lo que pasa el servidor.

export type CatalogTool = {
  slug: string
  title: string
  href: string
  summary: string
  category: string
  group: string
  subjectIds: number[]
  keywords: string[]
}
// `block`: el título del bloque del menú bajo el que va (Matemáticas, Informática, General).
export type CatalogArea = { category: string; label: string; description: string; block: string }
export type CatalogSubject = { id: number; name: string }
export type CatalogGroup = { id: string; category: string; label: string }

export type CatalogHit = { tool: CatalogTool; ranges: [number, number][] }

export type CatalogView = "area" | "asignatura"

// Una entrada del menú (un área o una asignatura) con sus herramientas partidas en secciones. `key` es
// también lo que va en el hash de la página: `area-algebra`, `asignatura-1`.
export type CatalogEntry = {
  key: string
  label: string
  block: string | null
  description: string | null
  category: string | null
  subjectId: number | null
  tools: CatalogTool[]
  sections: { id: string; label: string; tools: CatalogTool[] }[]
}

// Las secciones con alguna de estas herramientas, en el orden de `groups`.
function sectionsOf(groups: CatalogGroup[], tools: CatalogTool[]) {
  return groups
    .map((group) => ({ id: group.id, label: group.label, tools: tools.filter((tool) => tool.group === group.id) }))
    .filter((section) => section.tools.length > 0)
}

export function areaEntries(areas: CatalogArea[], groups: CatalogGroup[], tools: CatalogTool[]): CatalogEntry[] {
  return areas.flatMap((area) => {
    const own = tools.filter((tool) => tool.category === area.category)
    if (own.length === 0) return []
    return [{ key: `area-${area.category}`, label: area.label, block: area.block, description: area.description, category: area.category, subjectId: null, tools: own, sections: sectionsOf(groups, own) }]
  })
}

// Una asignatura reúne herramientas de varias áreas: sus secciones salen en el orden de las áreas.
export function subjectEntries(subjects: CatalogSubject[], groups: CatalogGroup[], tools: CatalogTool[]): CatalogEntry[] {
  return subjects.flatMap((subject) => {
    const own = tools.filter((tool) => tool.subjectIds.includes(subject.id))
    if (own.length === 0) return []
    return [{ key: `asignatura-${subject.id}`, label: subject.name, block: null, description: null, category: null, subjectId: subject.id, tools: own, sections: sectionsOf(groups, own) }]
  })
}

export const SUBJECT_VIEW_HASH = "#por-asignatura"

// Qué enseñar según el hash: «#area-algebra», «#asignatura-1» o «#por-asignatura» (la vista, sin elegir
// ninguna). Un área que ya no existe lleva a la que la recoge (`legacy`); lo desconocido, null.
export function viewFromHash(hash: string, entries: Record<CatalogView, CatalogEntry[]>, legacy: Record<string, string> = {}): { view: CatalogView; key: string | null } | null {
  if (hash === SUBJECT_VIEW_HASH) return entries.asignatura.length > 0 ? { view: "asignatura", key: null } : null
  const match = /^#(area|asignatura)-(.+)$/.exec(hash)
  if (!match) return null
  const view = match[1] as CatalogView
  const id = view === "area" && Object.hasOwn(legacy, match[2]) ? legacy[match[2]] : match[2]
  const key = `${view}-${id}`
  return entries[view].some((entry) => entry.key === key) ? { view, key } : null
}

// El mismo motor que el buscador global (`lib/search-engine.ts`): el título corto cuenta más y se resalta, las palabras
// clave no se enseñan, y el resumen, la sección y el área cuentan como contexto. El índice se hace una vez.
export function catalogSearch(tools: CatalogTool[], groups: CatalogGroup[], areas: CatalogArea[]): (query: string) => { hits: CatalogHit[]; approximate: boolean } {
  const groupLabel = new Map(groups.map((group) => [group.id, group.label]))
  const areaLabel = new Map(areas.map((area) => [area.category, area.label]))
  const bySlug = new Map(tools.map((tool) => [tool.slug, tool]))
  const search = createSearch(
    tools.map((tool) => ({
      kind: "tool",
      key: tool.slug,
      title: tool.title,
      context: tool.summary,
      hiddenContext: [groupLabel.get(tool.group), areaLabel.get(tool.category)].filter(Boolean).join(" · "),
      keywords: tool.keywords,
      href: tool.href,
    })),
  )
  return (query) => {
    const { results, approximate } = search(query)
    return { hits: results.flatMap(({ key, ranges }) => (bySlug.has(key) ? [{ tool: bySlug.get(key)!, ranges }] : [])), approximate }
  }
}

// Los resultados repartidos por área; primero la del mejor resultado. Las que no tienen no salen.
export function hitsByArea(hits: CatalogHit[], areas: CatalogArea[]) {
  const order = [...new Set(hits.map((hit) => hit.tool.category))]
  return order.flatMap((category) => {
    const area = areas.find((item) => item.category === category)
    return area ? [{ area, hits: hits.filter((hit) => hit.tool.category === category) }] : []
  })
}

// Búsquedas que funcionan, para el estado vacío.
export const SUGGESTED_QUERIES = ["diagonalizar una matriz", "binario a decimal", "símplex", "test de hipótesis", "AFD"]
