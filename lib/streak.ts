// Ayudas de la racha de estudio. Los días llegan como "yyyy-MM-dd" (calendario de Madrid, sin hora): se
// manipulan en UTC para que no cambien de día según la zona del navegador.

export type StreakDay = { date: string; active: boolean; today: boolean }

const DAY_MS = 86_400_000
const parse = (day: string) => {
  const [year, month, date] = day.split("-").map(Number)
  return Date.UTC(year, month - 1, date)
}
const format = (ms: number) => new Date(ms).toISOString().slice(0, 10)

// Los últimos `count` días que acaban en `today`, del más antiguo al más reciente.
export function lastDays(today: string, activeDays: readonly string[], count: number): StreakDay[] {
  const active = new Set(activeDays)
  const end = parse(today)
  return Array.from({ length: count }, (_, index) => {
    const date = format(end - (count - 1 - index) * DAY_MS)
    return { date, active: active.has(date), today: date === today }
  })
}

// Inicial del día de la semana ("L", "M", "X"…), para la tira corta.
export function weekdayInitial(day: string): string {
  return new Date(parse(day)).toLocaleDateString("es-ES", { weekday: "narrow", timeZone: "UTC" }).toUpperCase()
}

// "sáb, 12 dic", para el título de cada casilla.
export function dayTitle(day: string): string {
  return new Date(parse(day)).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
}

export const daysLabel = (days: number) => `${days} ${days === 1 ? "día" : "días"}`
