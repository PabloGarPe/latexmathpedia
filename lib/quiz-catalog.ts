// Lógica pura de `/cuestionarios` (#349): filtrar el catálogo de tests y agruparlo por asignatura y tema.
// Sin dependencias del navegador, con imports relativos para poder probarla con `node --test`.
import type { QuizDto } from "./api/quizzes.ts"
import { normalizeForSearch } from "./pdf-search.ts"

export type QuizOrder = "subject" | "recent"
export type ProgressFilter = "all" | "todo" | "done"

// Lo único que hace falta saber del estado personal de un test (`useQuizStatus`).
export type QuizProgress = ReadonlyMap<number, { count: number }>

export type CatalogFilters = {
  query: string
  // null = todas las asignaturas.
  subjectIds: ReadonlySet<number> | null
  // Solo con sesión; sin él, `progress` no filtra.
  status?: QuizProgress
  progress: ProgressFilter
}

export const GENERAL_UNIT = "General"
export const NO_SUBJECT = "Sin asignatura"

export function isDone(quiz: QuizDto, status: QuizProgress | undefined): boolean {
  return quiz.id != null && (status?.get(quiz.id)?.count ?? 0) > 0
}

function searchTokens(query: string): string[] {
  return normalizeForSearch(query.trim()).split(/\s+/).filter(Boolean)
}

// Cada palabra de la búsqueda debe aparecer en el nombre del test, de la asignatura o del tema
// (sin tildes ni mayúsculas).
function matches(quiz: QuizDto, tokens: string[]): boolean {
  if (tokens.length === 0) return true
  const haystack = normalizeForSearch(`${quiz.name ?? ""} ${quiz.subject?.name ?? ""} ${quiz.subjectUnit?.name ?? ""}`)
  return tokens.every((token) => haystack.includes(token))
}

export function filterQuizzes(quizzes: QuizDto[], { query, subjectIds, status, progress }: CatalogFilters): QuizDto[] {
  const tokens = searchTokens(query)
  return quizzes.filter((quiz) => {
    if (subjectIds && !(quiz.subject?.id != null && subjectIds.has(quiz.subject.id))) return false
    if (status && progress !== "all" && (progress === "done") !== isDone(quiz, status)) return false
    return matches(quiz, tokens)
  })
}

export type UnitGroup = { key: string; name: string; quizzes: QuizDto[] }
export type SubjectGroup = { id: number | null; name: string; units: UnitGroup[]; total: number }

// Un bloque por asignatura (por nombre, en español) y dentro un subgrupo por tema en su orden;
// los tests sin tema van en «General», el primero. Mantiene el orden de entrada dentro de cada tema.
export function groupBySubject(quizzes: QuizDto[]): SubjectGroup[] {
  const subjects = new Map<number | null, { name: string; units: Map<string, UnitGroup & { position: number }> }>()
  for (const quiz of quizzes) {
    const subjectId = quiz.subject?.id ?? null
    const subject = subjects.get(subjectId) ?? { name: quiz.subject?.name ?? NO_SUBJECT, units: new Map() }
    subjects.set(subjectId, subject)

    const unit = quiz.subjectUnit
    const key = unit?.id != null ? `unit-${unit.id}` : "general"
    const group = subject.units.get(key) ?? {
      key,
      name: unit?.id != null ? (unit.name ?? GENERAL_UNIT) : GENERAL_UNIT,
      position: unit?.id != null ? (unit.position ?? 0) : Number.NEGATIVE_INFINITY,
      quizzes: [],
    }
    group.quizzes.push(quiz)
    subject.units.set(key, group)
  }

  return [...subjects.entries()]
    .map(([id, subject]) => {
      const units = [...subject.units.values()]
        .sort((a, b) => a.position - b.position || a.name.localeCompare(b.name, "es"))
        .map(({ key, name, quizzes: items }) => ({ key, name, quizzes: items }))
      return { id, name: subject.name, units, total: units.reduce((sum, unit) => sum + unit.quizzes.length, 0) }
    })
    .sort((a, b) => (a.id === null ? 1 : 0) - (b.id === null ? 1 : 0) || a.name.localeCompare(b.name, "es"))
}

// «Recientes»: del publicado más nuevo al más viejo; los que no traen fecha, al final.
export function sortRecent(quizzes: QuizDto[]): QuizDto[] {
  const time = (quiz: QuizDto) => (quiz.publishedAt ? Date.parse(quiz.publishedAt) || 0 : 0)
  return [...quizzes].sort((a, b) => time(b) - time(a) || (a.name ?? "").localeCompare(b.name ?? "", "es"))
}

// «N de M hechos» por asignatura: tests con algún intento sobre los públicos de la asignatura
// (el mismo criterio que `subjectProgress` de `lib/activity.ts`). Se cuenta sobre el catálogo entero,
// no sobre el filtrado.
export function doneBySubject(quizzes: QuizDto[], status: QuizProgress): Map<number | null, { done: number; total: number }> {
  const result = new Map<number | null, { done: number; total: number }>()
  for (const quiz of quizzes) {
    const id = quiz.subject?.id ?? null
    const entry = result.get(id) ?? { done: 0, total: 0 }
    entry.total += 1
    if (isDone(quiz, status)) entry.done += 1
    result.set(id, entry)
  }
  return result
}

// «Asignatura · Tema» de la lista plana de «Recientes» (sin tema, solo la asignatura).
export function quizContext(quiz: QuizDto): string {
  return [quiz.subject?.name, quiz.subjectUnit?.name].filter(Boolean).join(" · ")
}
