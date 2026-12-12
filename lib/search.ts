import { normalizeForSearch } from "@/lib/pdf-search"

// Evento de ventana con el que cualquier botón (el buscador grande de la portada) abre el
// buscador global del header, que es quien tiene el estado y el atajo Ctrl K.
export const OPEN_SEARCH_EVENT = "mathtexpedia:open-search"

export type SearchKind = "subject" | "pdf" | "quiz" | "tool" | "blog"

export type SearchItem = {
  kind: SearchKind
  key: string
  title: string
  // "Asignatura · Tema", etiquetas del blog… Cuenta para la búsqueda, pero no se resalta.
  context?: string
  href: string
  subjectId?: number
}

export type SearchResult = SearchItem & {
  score: number
  // Tramos [inicio, fin) del título que coinciden, para resaltarlos.
  ranges: [number, number][]
}

export const SEARCH_KIND_LABELS: Record<SearchKind, string> = {
  subject: "Asignaturas",
  pdf: "Apuntes",
  quiz: "Cuestionarios",
  tool: "Herramientas",
  blog: "Blog",
}

export const SEARCH_KINDS: SearchKind[] = ["subject", "pdf", "quiz", "tool", "blog"]

function tokenize(query: string): string[] {
  return normalizeForSearch(query.trim()).split(/\s+/).filter(Boolean)
}

const isWordStart = (text: string, index: number) => index === 0 || /[^\p{L}\p{N}]/u.test(text[index - 1])

// Busca el token preferiendo el inicio de palabra; -1 si no aparece.
function findToken(text: string, token: string): number {
  let index = text.indexOf(token)
  let first = index
  while (index > 0 && !isWordStart(text, index)) {
    index = text.indexOf(token, index + 1)
    if (index === -1) return first
  }
  return index
}

// Todas las palabras de la consulta deben aparecer, en el título o en el contexto (sin tildes ni
// mayúsculas). Puntúa más las del título, al principio de palabra y al principio del título.
export function matchItem(item: SearchItem, tokens: string[]): SearchResult | null {
  const title = normalizeForSearch(item.title)
  const context = item.context ? normalizeForSearch(item.context) : ""
  let score = 0
  const ranges: [number, number][] = []
  for (const token of tokens) {
    const inTitle = findToken(title, token)
    if (inTitle !== -1) {
      ranges.push([inTitle, inTitle + token.length])
      const end = inTitle + token.length
      const wholeWord = isWordStart(title, inTitle) && (end === title.length || isWordStart(title, end))
      score += 3 + (isWordStart(title, inTitle) ? 2 : 0) + (wholeWord ? 1 : 0) + (inTitle === 0 ? 2 : 0)
      continue
    }
    const inContext = findToken(context, token)
    if (inContext === -1) return null
    score += 1
  }
  ranges.sort((a, b) => a[0] - b[0])
  return { ...item, score, ranges }
}

export function searchItems(items: SearchItem[], query: string): SearchResult[] {
  const tokens = tokenize(query)
  if (tokens.length === 0) return []
  const results: SearchResult[] = []
  for (const item of items) {
    const result = matchItem(item, tokens)
    if (result) results.push(result)
  }
  return results.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "es"))
}

export function groupByKind(results: SearchResult[]): Record<SearchKind, SearchResult[]> {
  const groups: Record<SearchKind, SearchResult[]> = { subject: [], pdf: [], quiz: [], tool: [], blog: [] }
  for (const result of results) groups[result.kind].push(result)
  return groups
}

export function searchHref(query: string, kind?: SearchKind) {
  const params = new URLSearchParams({ q: query })
  if (kind) params.set("type", kind)
  return `/buscar?${params}`
}
