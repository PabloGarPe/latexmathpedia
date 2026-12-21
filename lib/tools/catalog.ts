import { normalizeForSearch } from "../pdf-search.ts"
import { searchItems, type SearchItem } from "../search.ts"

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

// Búsqueda con el mismo criterio que el buscador global (sin tildes ni mayúsculas, todas las palabras):
// el título corto cuenta y se resalta; el resumen, el grupo y el área cuentan como contexto; y las palabras
// clave del registro, aparte. Orden por puntuación.
export function searchCatalog(tools: CatalogTool[], groups: CatalogGroup[], areas: CatalogArea[], query: string): CatalogHit[] {
  const groupLabel = new Map(groups.map((group) => [group.id, group.label]))
  const areaLabel = new Map(areas.map((area) => [area.category, area.label]))
  const byKey = new Map(tools.map((tool) => [tool.slug, tool]))
  const items: SearchItem[] = tools.map((tool) => ({
    kind: "tool",
    key: tool.slug,
    title: tool.title,
    context: [tool.summary, groupLabel.get(tool.group), areaLabel.get(tool.category)].filter(Boolean).join(" · "),
    keywords: tool.keywords,
    href: tool.href,
  }))
  return searchItems(items, query).flatMap((result) => {
    const tool = byKey.get(result.key)
    return tool ? [{ tool, ranges: titleRanges(tool.title, query) }] : []
  })
}

// Tramos del título que coinciden con las palabras de la consulta (sin tildes), al inicio de palabra si
// puede ser. Los calcula esto y no `searchItems` porque este no los da cuando la palabra entra por una
// palabra clave exacta («poisson» puntúa más como palabra clave que como título), y aquí siempre se resalta.
export function titleRanges(title: string, query: string): [number, number][] {
  const text = normalizeForSearch(title)
  const ranges: [number, number][] = []
  for (const token of normalizeForSearch(query.trim()).split(/\s+/).filter(Boolean)) {
    let at = text.indexOf(token)
    while (at > 0 && /[\p{L}\p{N}]/u.test(text[at - 1])) {
      const next = text.indexOf(token, at + 1)
      if (next === -1) break
      at = next
    }
    if (at !== -1) ranges.push([at, at + token.length])
  }
  ranges.sort((a, b) => a[0] - b[0])
  const merged: [number, number][] = []
  for (const range of ranges) {
    const last = merged[merged.length - 1]
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1])
    else merged.push([range[0], range[1]])
  }
  return merged
}

// Los resultados repartidos por área, en el orden de las áreas; las que no tienen no salen.
export function hitsByArea(hits: CatalogHit[], areas: CatalogArea[]) {
  return areas
    .map((area) => ({ area, hits: hits.filter((hit) => hit.tool.category === area.category) }))
    .filter((entry) => entry.hits.length > 0)
}

// Búsquedas que funcionan, para el estado vacío.
export const SUGGESTED_QUERIES = ["normal", "símplex", "AFD", "Runge-Kutta", "IEEE 754"]
