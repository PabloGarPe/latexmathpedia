import { normalizeForSearch } from "../pdf-search.ts"
import { searchItems, type SearchItem } from "../search.ts"

// Lógica pura del explorador de `/herramientas` (#527): filtrar por asignatura, contar por área, partir un
// área en grupos y buscar. El componente cliente recibe solo lo mínimo de cada herramienta (no el registro),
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
export type CatalogArea = { category: string; label: string; description: string }
export type CatalogGroup = { id: string; category: string; label: string }

export type CatalogHit = { tool: CatalogTool; ranges: [number, number][] }

export function filterBySubject(tools: CatalogTool[], subjectId: number | null): CatalogTool[] {
  return subjectId == null ? tools : tools.filter((tool) => tool.subjectIds.includes(subjectId))
}

export function countByArea(tools: CatalogTool[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const tool of tools) counts[tool.category] = (counts[tool.category] ?? 0) + 1
  return counts
}

// El área a enseñar: la elegida si tiene herramientas con el filtro actual; si no, la que más tiene (con
// «Autómatas y Matemáticas Discretas» es la de autómatas aunque haya una relación de equivalencia en Álgebra;
// a igualdad, la primera) y, con un filtro que no deja nada, la primera de todas.
export function resolveArea(selected: string | null, areas: CatalogArea[], counts: Record<string, number>): string {
  if (selected && (counts[selected] ?? 0) > 0) return selected
  let best = areas[0]
  for (const area of areas) if ((counts[area.category] ?? 0) > (counts[best.category] ?? 0)) best = area
  return best.category
}

// «#area-estadistica» → «estadistica», solo si es un área que existe.
export function areaFromHash(hash: string, areas: CatalogArea[]): string | null {
  const match = /^#area-(.+)$/.exec(hash)
  return match && areas.some((area) => area.category === match[1]) ? match[1] : null
}

// Los grupos de un área con sus herramientas, en el orden de `groups`; los vacíos no salen.
export function groupsOfArea(groups: CatalogGroup[], tools: CatalogTool[], category: string) {
  return groups
    .filter((group) => group.category === category)
    .map((group) => ({ group, tools: tools.filter((tool) => tool.group === group.id) }))
    .filter((entry) => entry.tools.length > 0)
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
