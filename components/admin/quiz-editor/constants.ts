import type { OptionDto } from "@/lib/api/options"

export const QUESTION_TYPES = ["MULTIPLE_CHOICE", "TRUE_FALSE"] as const
export type QuestionType = (typeof QUESTION_TYPES)[number]

export const QUESTION_TYPE_LABEL: Record<QuestionType, string> = {
  MULTIPLE_CHOICE: "Opción múltiple",
  TRUE_FALSE: "Verdadero / Falso",
}

// El back guarda `position` pero no ordena por ella: el orden se aplica siempre en el cliente.
export function sortByPosition<T extends { id?: number; position?: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || (a.id ?? 0) - (b.id ?? 0))
}

// Una pregunta solo se puede contestar si tiene al menos dos opciones y una marcada como correcta.
// `null` = aún no se han cargado las opciones.
export function questionIssue(options: OptionDto[] | undefined): string | null {
  if (!options) return null
  if (options.length < 2) return "Necesita al menos 2 opciones"
  if (!options.some((option) => option.correct)) return "Falta marcar la respuesta correcta"
  return null
}

// Para pintar un enunciado con RichText compact dentro de un resumen recortado (line-clamp): las
// fórmulas en bloque pasan a fluir en línea y sin scroll propio, y lo que sobra lo corta el clamp.
export const CLAMPED_RICH_TEXT_CLASS =
  "[&_.katex-display]:my-0 [&_.katex-display]:inline-block [&_.katex-display]:overflow-hidden [&_.katex-display]:align-middle"

// Chapa de acierto (#490): rojo por debajo del 40 %, ámbar del 40 al 70, neutro desde el 70 y gris si aún no
// hay porcentaje. Mismo vocabulario de color que los avisos del editor (`questionIssue`).
export const RATE_TONE_CLASS = {
  low: "bg-red-500/15 text-red-700 dark:text-red-300",
  mid: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  high: "bg-muted text-foreground/80",
  none: "bg-muted text-muted-foreground",
} as const
