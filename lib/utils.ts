import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Ruta interna segura: del propio front y nunca de otro origen. No basta con mirar prefijos
// ("/", "//", "\"): el parser de URLs ignora tabuladores y saltos de línea y trata "\" como "/",
// así que "/\t/evil.com" o "/\\evil.com" pasan el filtro y acaban en otro origen. Por eso se
// resuelve con el mismo parser que usa el navegador contra un origen ficticio y se comprueba
// que el origen no cambia (el try/catch cubre las URLs que no se pueden parsear).
export function isInternalPath(link?: string | null): link is string {
  if (typeof link !== "string" || !link.startsWith("/")) return false
  const base = "http://internal.invalid"
  try {
    return new URL(link, base).origin === base
  } catch {
    return false
  }
}

// Contador compacto a partir de 1000 ("1,2k", "3M"). Trunca en vez de redondear para que
// 1999 no se vea como "2k"; sin decimal cuando sería ",0".
export function formatCompactCount(value: number): string {
  if (!Number.isFinite(value) || value < 1000) return String(Math.max(0, Math.trunc(value || 0)))
  const [divisor, suffix] = value >= 1_000_000 ? [1_000_000, "M"] : [1000, "k"]
  const scaled = Math.floor((value / divisor) * 10) / 10
  return `${String(scaled).replace(".", ",")}${suffix}`
}

// Las fechas se pintan también en el servidor (portada, catálogos, #373) y se hidratan en el
// navegador: si cada lado usara su zona horaria, un mismo instante caería en días distintos y
// React descartaría el HTML del servidor. Se fija la zona de la universidad (todo el sitio es de
// la UniOvi), así que servidor y navegador coinciden en cualquier parte del mundo.
const SITE_TIME_ZONE = "Europe/Madrid"

// Día del calendario (en la zona del sitio) como nº de días desde 1970, para restar fechas.
export function calendarDay(date: Date): number {
  const [year, month, day] = date.toLocaleDateString("en-CA", { timeZone: SITE_TIME_ZONE }).split("-").map(Number)
  return Date.UTC(year, month - 1, day) / 86_400_000
}

// Formato de fecha compartido por las tarjetas de contenido y las tablas de admin
// (antes duplicado casi idéntico en 6 sitios distintos).
export function formatDate(iso?: string): string {
  if (!iso) return "-"
  // Una fecha sin hora ("2026-01-30", la del frontmatter del blog) es un día del calendario, no un
  // instante: se formatea en UTC para que no cambie de día según la zona horaria.
  const day = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(iso)
  const date = day ? new Date(Date.UTC(Number(day[1]), Number(day[2]) - 1, Number(day[3]))) : new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: day ? "UTC" : SITE_TIME_ZONE,
  })
}

// "hoy", "ayer", "hace 3 días" en la última semana y fecha normal después. Para las tarjetas,
// donde la hora no importa. Depende de la fecha actual: en una página generada en el build se
// quedaría desfasado (las que la usan se renderizan en cada petición).
export function formatRecentDate(iso?: string): string {
  if (!iso) return "-"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return formatDate(iso)
  const days = calendarDay(new Date()) - calendarDay(date)
  if (days < 0 || days >= 7) return formatDate(iso)
  return new Intl.RelativeTimeFormat("es", { numeric: "auto" }).format(-days, "day")
}

// "hace 5 min", "ayer"… para listas de actividad. Pasada una semana, fecha normal.
export function formatRelativeTime(iso?: string | null): string {
  if (!iso) return ""
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  const seconds = Math.round((date.getTime() - Date.now()) / 1000)
  const abs = Math.abs(seconds)
  const rtf = new Intl.RelativeTimeFormat("es", { numeric: "auto" })
  if (abs < 60) return "ahora"
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), "minute")
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), "hour")
  if (abs < 7 * 86400) return rtf.format(Math.round(seconds / 86400), "day")
  return formatDate(iso)
}
