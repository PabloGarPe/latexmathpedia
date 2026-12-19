import { normalizeForSearch } from "./pdf-search.ts"

// Evento de ventana con el que cualquier botón (el buscador grande de la portada) abre el
// buscador global del header, que es quien tiene el estado y el atajo Ctrl K.
export const OPEN_SEARCH_EVENT = "mathtexpedia:open-search"

// `exercises` y `exam` son PDFs como `pdf` (#378): mismo enlace, pero con su propio grupo para que el tipo se vea.
export type SearchKind = "subject" | "pdf" | "exercises" | "exam" | "cheatsheet" | "quiz" | "tool" | "blog"

export type SearchItem = {
  kind: SearchKind
  key: string
  title: string
  // "Asignatura · Tema", etiquetas del blog… Cuenta para la búsqueda, pero no se resalta.
  context?: string
  // Palabras clave propias (abreviaturas, variantes, profesores; #365). Solo cuentan al buscar: la
  // interfaz no las enseña, salvo al admin como pista de por qué ha salido un resultado.
  keywords?: string[]
  // Las de la asignatura a la que pertenece (apuntes y tests): valen menos que las propias.
  inheritedKeywords?: string[]
  href: string
  subjectId?: number
}

export type SearchResult = SearchItem & {
  score: number
  // Tramos [inicio, fin) del título que coinciden, para resaltarlos.
  ranges: [number, number][]
  // Palabras clave por las que ha entrado alguna palabra de la consulta (textos originales).
  viaKeywords: string[]
}

export const SEARCH_KIND_LABELS: Record<SearchKind, string> = {
  subject: "Asignaturas",
  pdf: "Apuntes",
  exercises: "Ejercicios resueltos",
  exam: "Exámenes",
  cheatsheet: "Chuletas",
  quiz: "Cuestionarios",
  tool: "Herramientas",
  blog: "Blog",
}

export const SEARCH_KINDS: SearchKind[] = ["subject", "pdf", "exercises", "exam", "cheatsheet", "quiz", "tool", "blog"]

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

// Puntos de una palabra clave: igual que el inicio del título si coincide entera (es intencionada) y
// como el contexto si solo coincide en parte. Las heredadas de la asignatura valen menos.
const KEYWORD_EXACT = 8
const KEYWORD_EXACT_INHERITED = 3
const KEYWORD_PARTIAL = 1

type NormalizedKeyword = { text: string; key: string; inherited: boolean }

function normalizeKeywords(item: SearchItem): NormalizedKeyword[] {
  const own = (item.keywords ?? []).map((text) => ({ text, key: normalizeForSearch(text.trim()), inherited: false }))
  const inherited = (item.inheritedKeywords ?? []).map((text) => ({
    text,
    key: normalizeForSearch(text.trim()),
    inherited: true,
  }))
  return [...own, ...inherited].filter((keyword) => keyword.key)
}

// Todas las palabras de la consulta deben aparecer, en el título, el contexto o una palabra clave
// (sin tildes ni mayúsculas). Puntúa más las del título, al principio de palabra y al principio del
// título, y una palabra clave exacta tanto como el inicio del título. Solo se resalta el título.
export function matchItem(item: SearchItem, tokens: string[]): SearchResult | null {
  const title = normalizeForSearch(item.title)
  const context = item.context ? normalizeForSearch(item.context) : ""
  const keywords = normalizeKeywords(item)
  const phrase = tokens.join(" ")
  let score = 0
  const ranges: [number, number][] = []
  const viaKeywords: string[] = []
  for (const token of tokens) {
    let best = 0
    let titleAt = -1
    const inTitle = findToken(title, token)
    if (inTitle !== -1) {
      titleAt = inTitle
      const end = inTitle + token.length
      const wholeWord = isWordStart(title, inTitle) && (end === title.length || isWordStart(title, end))
      best = 3 + (isWordStart(title, inTitle) ? 2 : 0) + (wholeWord ? 1 : 0) + (inTitle === 0 ? 2 : 0)
    }
    if (best === 0 && findToken(context, token) !== -1) best = 1

    // Mejor palabra clave: la exacta (o la que es toda la consulta, como «cálculo 1») gana a la parcial.
    let keywordScore = 0
    let keywordText: string | null = null
    for (const keyword of keywords) {
      const exact = keyword.key === token || keyword.key === phrase
      const points = exact ? (keyword.inherited ? KEYWORD_EXACT_INHERITED : KEYWORD_EXACT) : findToken(keyword.key, token) !== -1 ? KEYWORD_PARTIAL : 0
      if (points > keywordScore) {
        keywordScore = points
        keywordText = keyword.text
      }
    }

    if (keywordScore > best) {
      best = keywordScore
      titleAt = -1
      if (keywordText && !viaKeywords.includes(keywordText)) viaKeywords.push(keywordText)
    }
    if (best === 0) return null
    if (titleAt !== -1) ranges.push([titleAt, titleAt + token.length])
    score += best
  }
  ranges.sort((a, b) => a[0] - b[0])
  return { ...item, score, ranges, viaKeywords }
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
  const groups: Record<SearchKind, SearchResult[]> = { subject: [], pdf: [], exercises: [], exam: [], cheatsheet: [], quiz: [], tool: [], blog: [] }
  for (const result of results) groups[result.kind].push(result)
  return groups
}

export function searchHref(query: string, kind?: SearchKind) {
  const params = new URLSearchParams({ q: query })
  if (kind) params.set("type", kind)
  return `/buscar?${params}`
}
