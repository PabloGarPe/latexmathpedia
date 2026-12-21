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
  // Cuenta como el contexto, pero no se enseña: el área y las asignaturas de una herramienta (#582).
  hiddenContext?: string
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

// `approximate`: nada tiene todas las palabras y esto es lo más parecido.
export type SearchOutcome = { results: SearchResult[]; approximate: boolean }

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
