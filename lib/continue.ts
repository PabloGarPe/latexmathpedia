// «Sigue donde lo dejaste» de Inicio (#506): apuntes abiertos (`GET /pdf/recent/me`, `lastViewedAt`) y
// cuestionarios hechos (fecha del último intento) mezclados por fecha, y el pie «Abierto hace 2 horas».
// Lógica pura: los días se cuentan en hora de Madrid, como el resto de fechas del sitio.

const TIME_ZONE = "Europe/Madrid"
// Sección de tres tarjetas.
export const CONTINUE_LIMIT = 3

export type ContinueEntry<T> = { at: number; item: T }

// Las `limit` más recientes de varias listas ya fechadas (ms). Las sin fecha válida se descartan: sin fecha no
// se sabe dónde ponerlas ni se puede escribir «hace…». A igualdad de fecha, el orden de entrada.
export function mostRecent<T>(entries: ContinueEntry<T>[], limit = CONTINUE_LIMIT): ContinueEntry<T>[] {
  return entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => Number.isFinite(entry.at) && entry.at > 0)
    .sort((a, b) => b.entry.at - a.entry.at || a.index - b.index)
    .slice(0, limit)
    .map(({ entry }) => entry)
}

// Milisegundos de un ISO (o `null` si no hay o no vale).
export function parseTime(iso: string | null | undefined): number | null {
  if (!iso) return null
  const ms = Date.parse(iso)
  return Number.isNaN(ms) ? null : ms
}

const dayFormat = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" })

// Día de calendario de Madrid como número comparable (días desde 1970 en UTC).
function madridDay(ms: number): number {
  const [year, month, day] = dayFormat.format(ms).split("-").map(Number)
  return Date.UTC(year, month - 1, day) / 86_400_000
}

const relative = new Intl.RelativeTimeFormat("es", { numeric: "auto" })
const shortDate = new Intl.DateTimeFormat("es-ES", { timeZone: TIME_ZONE, day: "numeric", month: "short" })

// «hace 2 horas», «ayer», «hace 3 días» y, pasada una semana, «el 5 dic». Hoy se cuenta en horas y minutos
// (y «ahora mismo» por debajo de un minuto); ayer y anteayer por día de calendario de Madrid, no por 24 h.
export function sinceLabel(at: number, now: number): string {
  const seconds = Math.max(0, Math.round((now - at) / 1000))
  const days = madridDay(now) - madridDay(at)
  if (days <= 0) {
    if (seconds < 60) return "ahora mismo"
    if (seconds < 3600) return relative.format(-Math.round(seconds / 60), "minute")
    return relative.format(-Math.round(seconds / 3600), "hour")
  }
  if (days < 7) return relative.format(-days, "day")
  return `el ${shortDate.format(at).replace(/\.$/, "")}`
}

// Pie de una tarjeta: «Abierto hace 2 horas» / «Hecho hace 3 días».
export function continueFoot(verb: "Abierto" | "Hecho", at: number, now: number): string {
  return `${verb} ${sinceLabel(at, now)}`
}
