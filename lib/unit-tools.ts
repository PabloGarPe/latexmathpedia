// Herramientas vinculadas a un tema (#441). El backend solo guarda slugs, por tema y en orden; el
// frontend los resuelve contra el registro (que el cliente no importa: pesa) y descarta los que no conoce.
// Lógica pura, con tests.

import { normalizeForSearch } from "./pdf-search.ts"

export type UnitToolInfo = { slug: string; title: string; summary?: string }

export const MAX_UNIT_TOOLS = 30

// Slugs → herramientas conocidas, en el orden del tema y sin repetidos. Los desconocidos (una herramienta
// retirada del código, una vinculación anterior al despliegue) no se pintan.
export function resolveUnitTools<T extends UnitToolInfo>(slugs: readonly string[] | null | undefined, known: ReadonlyMap<string, T>): T[] {
  const seen = new Set<string>()
  const result: T[] = []
  for (const slug of slugs ?? []) {
    const tool = known.get(slug)
    if (!tool || seen.has(slug)) continue
    seen.add(slug)
    result.push(tool)
  }
  return result
}

// Slugs de todos los temas de una asignatura: lo que ya no hace falta repetir en la sección «Herramientas»
// de la ficha.
export function linkedSlugs(units: readonly { tools?: readonly string[] | null }[] | null | undefined): Set<string> {
  return new Set((units ?? []).flatMap((unit) => unit.tools ?? []))
}

// Las herramientas de la asignatura que ningún tema tiene: se quedan en la entrada rápida de la ficha.
export function unplacedTools<T extends { slug: string }>(tools: readonly T[], units: readonly { tools?: readonly string[] | null }[] | null | undefined): T[] {
  const linked = linkedSlugs(units)
  return tools.filter((tool) => !linked.has(tool.slug))
}

// Mueve el elemento `index` una posición (−1 arriba, +1 abajo) sin salirse de la lista.
export function moveSlug(slugs: readonly string[], index: number, delta: -1 | 1): string[] {
  const target = index + delta
  if (index < 0 || index >= slugs.length || target < 0 || target >= slugs.length) return [...slugs]
  const next = [...slugs]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next
}

// Lo que se puede añadir a un tema: lo que aún no tiene, primero las de su asignatura y luego el resto,
// y solo lo que casa con la búsqueda (sin tildes ni mayúsculas, todas las palabras).
export function addableTools<T extends { slug: string; title: string; subjectIds: readonly number[]; keywords?: readonly string[] }>(
  catalog: readonly T[],
  current: readonly string[],
  subjectId: number,
  query: string,
): T[] {
  const taken = new Set(current)
  const tokens = normalizeForSearch(query.trim()).split(/\s+/).filter(Boolean)
  const matches = catalog.filter((tool) => {
    if (taken.has(tool.slug)) return false
    const haystack = normalizeForSearch(`${tool.title} ${(tool.keywords ?? []).join(" ")}`)
    return tokens.every((token) => haystack.includes(token))
  })
  const own = matches.filter((tool) => tool.subjectIds.includes(subjectId))
  return [...own, ...matches.filter((tool) => !tool.subjectIds.includes(subjectId))]
}
