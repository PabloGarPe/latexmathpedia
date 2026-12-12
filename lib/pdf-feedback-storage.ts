// Memoria local (por navegador y usuario) para pedir la valoración de los PDFs en buen momento:
// - qué PDFs ha abierto y cuándo (tarjeta "¿Te sirvieron?" de Inicio);
// - a qué PDFs ya se les enseñó el aviso del visor (sale una sola vez por PDF);
// - hasta cuándo está pospuesta la tarjeta de Inicio ("Ahora no").
// Cuando el back tenga "PDFs abiertos recientemente" (mathtexpedia-backend#155), lo primero puede
// salir de ahí y funcionar en todos los dispositivos.

const OPENED_KEY = "mathtexpedia-opened-pdfs"
const NUDGED_KEY = "mathtexpedia-rating-nudged"
const SNOOZE_KEY = "mathtexpedia-pdf-feedback-snooze"

const MAX_OPENED = 30
const MAX_NUDGED = 300
const DAY_MS = 24 * 60 * 60 * 1000

export const OPENED_MAX_AGE_MS = 30 * DAY_MS
export const SNOOZE_MS = 7 * DAY_MS

export type OpenedPdf = { id: number; at: number }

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

export function rememberOpenedPdf(user: string, pdfId: number, now = Date.now()) {
  if (!user) return
  const all = read<PerUser<OpenedPdf[]>>(OPENED_KEY, {})
  const list = (all[user] ?? []).filter((entry) => entry.id !== pdfId)
  all[user] = [{ id: pdfId, at: now }, ...list].slice(0, MAX_OPENED)
  write(OPENED_KEY, all)
}

/** PDFs abiertos por `user` en los últimos 30 días, del más reciente al más antiguo. */
export function getOpenedPdfs(user: string, now = Date.now()): OpenedPdf[] {
  if (!user) return []
  const list = read<PerUser<OpenedPdf[]>>(OPENED_KEY, {})[user] ?? []
  return list.filter((entry) => Number.isSafeInteger(entry.id) && now - entry.at <= OPENED_MAX_AGE_MS)
}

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
