import type { LeagueEntryDto } from "@/lib/api/leagues"
import type { QuizAttemptDto, QuizDto, QuizUserStatsDto } from "@/lib/api/quizzes"

// Meses y cuentas de las ligas (#411, #425). Los meses son "yyyy-MM" en hora de Madrid, igual que el
// back (que reinicia la liga el día 1). Lógica pura, sin React.

const SITE_TIME_ZONE = "Europe/Madrid"
const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/

export const isValidMonth = (value: string | null | undefined): value is string => !!value && MONTH_PATTERN.test(value)

// Mes en curso (hora de Madrid), p. ej. "2026-12".
export function currentMonth(now: Date = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: SITE_TIME_ZONE, year: "numeric", month: "2-digit" }).slice(0, 7)
}

// Mes de la URL (`?mes=`): el de la URL si es válido y no es futuro; si no, el mes en curso.
export function monthFromParam(value: string | null | undefined, now: string = currentMonth()): string {
  return isValidMonth(value) && value <= now ? value : now
}

// Suma o resta meses a un "yyyy-MM".
export function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split("-").map(Number)
  const index = year * 12 + (m - 1) + delta
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`
}

const monthDate = (month: string) => {
  const [year, m] = month.split("-").map(Number)
  return new Date(Date.UTC(year, m - 1, 1))
}

// "diciembre": el nombre del mes, en minúscula (como se escribe en español).
export const monthName = (month: string) =>
  monthDate(month).toLocaleDateString("es-ES", { month: "long", timeZone: "UTC" })

// "diciembre 2026".
export const monthYearLabel = (month: string) => `${monthName(month)} ${month.slice(0, 4)}`

// "31 de diciembre": el último día del mes (el back da el fin exclusivo, el 1 del siguiente).
export function monthLastDayLabel(month: string): string {
  const [year, m] = month.split("-").map(Number)
  return `${new Date(Date.UTC(year, m, 0)).getUTCDate()} de ${monthName(month)}`
}

// Días que faltan para el instante dado (0 si ya pasó). La liga se reinicia a las 00:00 de Madrid.
export function daysUntil(iso: string | undefined, now: Date = new Date()): number | null {
  if (!iso) return null
  const end = new Date(iso).getTime()
  if (Number.isNaN(end)) return null
  return Math.max(0, Math.ceil((end - now.getTime()) / 86_400_000))
}

export const daysLeftLabel = (days: number) => (days === 1 ? "queda 1 día" : `quedan ${days} días`)

export const participantsLabel = (count: number) => `${count} ${count === 1 ? "participante" : "participantes"}`

// "4.º".
export const ordinalRank = (rank: number) => `${rank}.º`

// Puntos de la liga: suma de notas ponderadas sobre 10 de varios cuestionarios, con un decimal y coma.
export const formatLeaguePoints = (points?: number | null) => (points != null ? points.toFixed(1).replace(".", ",") : "-")

export const quizzesCountLabel = (count: number) => `${count} ${count === 1 ? "cuestionario" : "cuestionarios"}`

// --- Qué te falta para subir ---

const PODIUM_SIZE = 3
// Hasta este puesto, lo que falta es llegar al podio; a partir del siguiente, pasar al de delante.
const PODIUM_REACH = 10

export type StandingAdvice =
  | { kind: "podium" }
  | { kind: "toPodium"; points: number }
  | { kind: "toPass"; points: number; username: string }

// Puntos que faltan, redondeados hacia arriba a un decimal (y como mínimo 0,1: hay que superar al otro).
export const pointsGap = (gap: number) => Math.max(0.1, Math.ceil(gap * 10 - 1e-9) / 10)

// Del 1.º al 3.º, ya estás en el podio; del 4.º al 10.º, te falta llegar al tercero; del 11.º en
// adelante, pasar al que tienes delante. Sin los datos necesarios (aún cargando) no hay consejo.
export function standingAdvice(args: {
  rank: number
  score: number
  thirdScore?: number | null
  ahead?: { score?: number; username?: string | null } | null
}): StandingAdvice | null {
  const { rank, score, thirdScore, ahead } = args
  if (rank <= PODIUM_SIZE) return { kind: "podium" }
  if (rank <= PODIUM_REACH && thirdScore != null) return { kind: "toPodium", points: pointsGap(thirdScore - score) }
  if (rank > PODIUM_REACH && ahead?.score != null && ahead.username) {
    return { kind: "toPass", points: pointsGap(ahead.score - score), username: ahead.username }
  }
  return null
}

const pointsWord = (points: number) => `${formatLeaguePoints(points)} ${points === 1 ? "punto" : "puntos"}`

export function adviceText(advice: StandingAdvice, daysLeft: number | null): string {
  if (advice.kind === "podium") return daysLeft != null ? `Estás en el podio. ${capitalize(daysLeftLabel(daysLeft))}.` : "Estás en el podio."
  if (advice.kind === "toPodium") return `Te faltan ${pointsWord(advice.points)} para el podio.`
  return `Te faltan ${pointsWord(advice.points)} para pasar a ${advice.username}.`
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

// Insignias que da quedar en el podio de un mes cerrado (el 1.º también la de campeón).
export const podiumBadgeText = (rank: number): string | null =>
  rank === 1 ? "Ganaste la insignia de podio y la de campeón de liga" : rank <= PODIUM_SIZE ? "Ganaste la insignia de podio de liga" : null

// --- Tu zona en la tabla ---

// Página (base 0) del listado de la liga que contiene un puesto.
export const leaguePageOf = (rank: number, size: number) => Math.floor((rank - 1) / size)

// Páginas que hacen falta para ver al de delante, a uno mismo y al de detrás: la suya y, si está en
// el borde, la contigua.
export function zonePages(rank: number, size: number, totalParticipants: number): number[] {
  const page = leaguePageOf(rank, size)
  const index = (rank - 1) % size
  const lastPage = Math.max(0, Math.ceil(totalParticipants / size) - 1)
  const pages = [page]
  if (index === 0 && page > 0) pages.unshift(page - 1)
  if (index === size - 1 && page < lastPage) pages.push(page + 1)
  return pages
}

// Los de los puestos rank-1, rank y rank+1 de entre las entradas bajadas, ordenados por puesto.
export function pickZone(entries: LeagueEntryDto[], rank: number): LeagueEntryDto[] {
  const seen = new Set<number>()
  return entries
    .filter((entry) => entry.rank != null && entry.rank >= rank - 1 && entry.rank <= rank + 1)
    .filter((entry) => (seen.has(entry.rank!) ? false : (seen.add(entry.rank!), true)))
    .sort((a, b) => a.rank! - b.rank!)
}

// --- Para sumar puntos este mes ---

export type BoostItem = { id: number; name: string; best: number | null }

const MAX_SCORE = 10

// Lo que cuenta de un intento en la liga es la nota ponderada.
const attemptPoints = (attempt: QuizAttemptDto) => attempt.adjustedScore ?? attempt.score ?? null

// Los cuestionarios de la asignatura de los que hay que mirar los intentos para saber su nota de `month`:
// los que tienen algún intento en ese mes o después (`lastAttemptAt`, de `GET /me/quiz-stats`). Los demás
// no pueden tener ninguno en él, así que se salvan sus peticiones.
export function boostCandidates(quizzes: QuizDto[], stats: QuizUserStatsDto[], month: string): number[] {
  const ids = new Set(quizzes.flatMap((quiz) => (quiz.id != null ? [quiz.id] : [])))
  return stats.flatMap((item) => {
    if (item.quizId == null || !ids.has(item.quizId) || !item.lastAttemptAt) return []
    const last = new Date(item.lastAttemptAt)
    return Number.isNaN(last.getTime()) || currentMonth(last) < month ? [] : [item.quizId]
  })
}

// Hasta `limit` cuestionarios de la asignatura donde se puede sumar: primero los que no se han hecho
// este mes y después los de nota más baja este mes. Los que ya están al máximo no salen.
export function boostQuizzes(quizzes: QuizDto[], attempts: QuizAttemptDto[], month: string, limit = 3): BoostItem[] {
  const best = new Map<number, number>()
  for (const attempt of attempts) {
    if (attempt.quizId == null || !attempt.submittedAt) continue
    const submitted = new Date(attempt.submittedAt)
    if (Number.isNaN(submitted.getTime()) || currentMonth(submitted) !== month) continue
    const points = attemptPoints(attempt)
    if (points == null) continue
    best.set(attempt.quizId, Math.max(best.get(attempt.quizId) ?? 0, points))
  }
  const items = quizzes.flatMap((quiz) =>
    quiz.id != null && quiz.name ? [{ id: quiz.id, name: quiz.name, best: best.get(quiz.id) ?? null }] : [],
  )
  const notDone = items.filter((item) => item.best == null)
  const improvable = items
    .filter((item) => item.best != null && item.best < MAX_SCORE)
    .sort((a, b) => (a.best as number) - (b.best as number))
  return [...notDone, ...improvable].slice(0, limit)
}

// "4" o "7,5": la nota sobre 10 sin ceros de sobra.
export const formatBoostScore = (score: number) => (Number.isInteger(score) ? String(score) : score.toFixed(1).replace(".", ","))

// --- Tus ligas (Actividad, Inicio) ---

export type MyLeagueRow = {
  id: number
  name: string
  // Puesto este mes; null si aún no has puntuado.
  rank: number | null
  total: number
  score: number
}

// Primero las ligas donde ya has puntuado (el mejor puesto arriba) y después las demás, por nombre.
export function sortLeagueRows(rows: MyLeagueRow[]): MyLeagueRow[] {
  return [...rows].sort((a, b) => {
    if (a.rank != null && b.rank != null) return a.rank - b.rank || b.score - a.score
    if (a.rank != null) return -1
    if (b.rank != null) return 1
    return a.name.localeCompare(b.name, "es")
  })
}
