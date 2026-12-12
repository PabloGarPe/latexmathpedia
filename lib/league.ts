// Meses de las ligas: "yyyy-MM" en hora de Madrid, igual que el back (que reinicia la liga el día 1).

const SITE_TIME_ZONE = "Europe/Madrid"
const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/

export const isValidMonth = (value: string | null | undefined): value is string => !!value && MONTH_PATTERN.test(value)

// Mes en curso (hora de Madrid), p. ej. "2026-12".
export function currentMonth(now: Date = new Date()): string {
  return now.toLocaleDateString("en-CA", { timeZone: SITE_TIME_ZONE, year: "numeric", month: "2-digit" }).slice(0, 7)
}

// Suma o resta meses a un "yyyy-MM".
export function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split("-").map(Number)
  const index = year * 12 + (m - 1) + delta
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`
}

// "diciembre de 2026", con la inicial en mayúscula.
export function monthLabel(month: string): string {
  const [year, m] = month.split("-").map(Number)
  const label = new Date(Date.UTC(year, m - 1, 1)).toLocaleDateString("es-ES", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

// Días que faltan para el instante dado (0 si ya pasó). La liga se reinicia a las 00:00 de Madrid.
export function daysUntil(iso: string | undefined, now: Date = new Date()): number | null {
  if (!iso) return null
  const end = new Date(iso).getTime()
  if (Number.isNaN(end)) return null
  return Math.max(0, Math.ceil((end - now.getTime()) / 86_400_000))
}

// Puntos de la liga: suma de notas ponderadas sobre 10 de varios cuestionarios, con un decimal.
export const formatLeaguePoints = (points?: number | null) => (points != null ? points.toFixed(1) : "-")
