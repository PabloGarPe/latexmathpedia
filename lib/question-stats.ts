// Estadísticas de acierto por pregunta (#490, backend#162). Lógica pura: tonos, textos y avisos.
//
// El back cuenta solo el primer intento de cada usuario en cuestionarios publicados y da `null` en
// `successRate`/`percentage` por debajo de 10 respuestas; aquí nunca se inventa un porcentaje ni se
// pinta «sin datos».

// Tipos estructurales (los generados son compatibles) para que el módulo se cargue sin alias en los tests.
export interface OptionStats {
  optionId?: number
  text?: string
  correct?: boolean
  picks?: number
  percentage?: number | null
}

export interface QuestionStats {
  questionId?: number
  text?: string
  position?: number
  totalAnswers?: number
  successRate?: number | null
  options?: OptionStats[]
}

// Por debajo de este porcentaje una pregunta es «difícil» (rojo en el editor, y al alumno que falla se le
// anima con «Solo la acierta el 23 %»); a partir del segundo, neutro.
export const LOW_RATE = 40
export const HIGH_RATE = 70
// Respuestas mínimas para que el back dé porcentaje (solo para el texto de ayuda).
export const MIN_ANSWERS = 10

export type RateTone = "low" | "mid" | "high"

// Los umbrales se comparan con el valor redondeado, que es el que se lee: nunca «Solo la acierta el 40 %».
const shown = (rate: number) => Math.round(rate)

export function rateTone(rate: number): RateTone {
  if (shown(rate) < LOW_RATE) return "low"
  if (shown(rate) < HIGH_RATE) return "mid"
  return "high"
}

const hasRate = (rate: number | null | undefined): rate is number => typeof rate === "number" && Number.isFinite(rate)

// «70 %», redondeado a entero y con espacio duro para que no se parta entre el número y el signo.
export function formatPercent(rate: number): string {
  return `${shown(rate)}\u00a0%`
}

// Línea bajo el enunciado en la revisión de un intento o repaso. Con `successRate` null o ausente, nada.
export function studentRateLabel(rate: number | null | undefined, correct: boolean | null | undefined): string | null {
  if (!hasRate(rate)) return null
  if (!correct && shown(rate) < LOW_RATE) return `Solo la acierta el ${formatPercent(rate)}`
  return `Acierta el ${formatPercent(rate)}`
}

// Texto de la chapa de una pregunta en el editor. Sin respuestas no hay chapa; con menos de las que da el
// back para el porcentaje, solo cuántas lleva.
export function badgeLabel(stats: Pick<QuestionStats, "successRate" | "totalAnswers">): { text: string; tone: RateTone | "none" } | null {
  const total = stats.totalAnswers ?? 0
  if (hasRate(stats.successRate)) return { text: `${formatPercent(stats.successRate)} de acierto · ${total}`, tone: rateTone(stats.successRate) }
  if (total <= 0) return null
  return { text: `${total} ${total === 1 ? "respuesta" : "respuestas"}`, tone: "none" }
}

export interface SuspectedWrong {
  optionId: number
  // «A», «B»…: posición de la opción en la pregunta (el back las da en el orden de la pregunta).
  letter: string
  picks: number
  correctPicks: number
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
const letterOf = (index: number) => LETTERS[index] ?? String(index + 1)

// Una opción incorrecta que se elige más que la correcta, con datos suficientes (porcentaje no nulo), hace
// sospechar que la correcta está mal marcada. Si hay varias, la más elegida. Sin opción correcta marcada, nada.
export function suspectedWrongOption(stats: QuestionStats): SuspectedWrong | null {
  if (!hasRate(stats.successRate)) return null
  const options = stats.options ?? []
  const correct = options.find((option) => option.correct)
  if (!correct) return null
  const correctPicks = correct.picks ?? 0
  let best: SuspectedWrong | null = null
  options.forEach((option, index) => {
    if (option.correct || option.optionId == null) return
    const picks = option.picks ?? 0
    if (picks > correctPicks && (!best || picks > best.picks)) best = { optionId: option.optionId, letter: letterOf(index), picks, correctPicks }
  })
  return best
}

export function suspectedWrongMessage(suspect: SuspectedWrong): string {
  return `Más alumnos eligen ${suspect.letter} que la correcta: revisa si está bien marcada`
}

export interface StatsSummary {
  // Alumnos que han hecho el cuestionario: el máximo de respuestas de una pregunta (cada alumno cuenta una
  // vez por pregunta, así que ninguna puede tener más respuestas que alumnos).
  students: number
  // Preguntas con porcentaje por debajo de LOW_RATE.
  hard: number
  // Preguntas con porcentaje (con al menos 10 respuestas).
  measured: number
}

export function summarize(stats: QuestionStats[]): StatsSummary {
  let students = 0
  let hard = 0
  let measured = 0
  for (const question of stats) {
    students = Math.max(students, question.totalAnswers ?? 0)
    if (hasRate(question.successRate)) {
      measured++
      if (shown(question.successRate) < LOW_RATE) hard++
    }
  }
  return { students, hard, measured }
}

// «42 alumnos han hecho el cuestionario · 3 preguntas por debajo del 40 %». Sin ninguna pregunta medida no
// hay resumen: lo cubre el texto de «aún no hay respuestas suficientes».
export function summaryLine(summary: StatsSummary): string | null {
  if (summary.measured === 0) return null
  const students = `${summary.students} ${summary.students === 1 ? "alumno ha hecho" : "alumnos han hecho"} el cuestionario`
  const hard =
    summary.hard === 0
      ? `ninguna pregunta por debajo del ${LOW_RATE}\u00a0%`
      : `${summary.hard} ${summary.hard === 1 ? "pregunta" : "preguntas"} por debajo del ${LOW_RATE}\u00a0%`
  return `${students} · ${hard}`
}

export const NOT_ENOUGH_DATA = `Aún no hay respuestas suficientes. Las estadísticas salen a partir de ${MIN_ANSWERS} por pregunta`
