// Memoria local (por navegador y usuario) para pedir la valoración de los PDFs en buen momento:
// - a qué PDFs ya se les enseñó el aviso del visor (sale una sola vez por PDF);
// - hasta cuándo está pospuesta la tarjeta de Inicio ("Ahora no").
// Qué PDFs ha abierto y cuándo ya no se guarda aquí: sale de `GET /pdf/recent/me` (#506).

const NUDGED_KEY = "mathtexpedia-rating-nudged"
const SNOOZE_KEY = "mathtexpedia-pdf-feedback-snooze"

const MAX_NUDGED = 300
const DAY_MS = 24 * 60 * 60 * 1000

// Los PDFs abiertos hace más de esto ya no se piden valorar en Inicio.
export const OPENED_MAX_AGE_MS = 30 * DAY_MS
export const SNOOZE_MS = 7 * DAY_MS

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Almacenamiento lleno o bloqueado: no es imprescindible.
  }
}

type PerUser<T> = Record<string, T>

export function wasNudged(user: string, pdfId: number): boolean {
  return (read<PerUser<number[]>>(NUDGED_KEY, {})[user] ?? []).includes(pdfId)
}

export function markNudged(user: string, pdfId: number) {
  if (!user) return
  const all = read<PerUser<number[]>>(NUDGED_KEY, {})
  all[user] = [pdfId, ...(all[user] ?? []).filter((id) => id !== pdfId)].slice(0, MAX_NUDGED)
  write(NUDGED_KEY, all)
}

export function isFeedbackSnoozed(user: string, now = Date.now()): boolean {
  return (read<PerUser<number>>(SNOOZE_KEY, {})[user] ?? 0) > now
}

export function snoozeFeedback(user: string, now = Date.now()) {
  if (!user) return
  const all = read<PerUser<number>>(SNOOZE_KEY, {})
  all[user] = now + SNOOZE_MS
  write(SNOOZE_KEY, all)
}
