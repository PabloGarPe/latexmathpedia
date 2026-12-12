import type { NotificationDto } from "@/lib/api/notifications"
import { calendarDay } from "@/lib/utils"

// Cómo se ordena la lista de notificaciones para pintarla (#414): por día (Hoy, Ayer, Esta
// semana, Anteriores) y, dentro de cada día, con los avisos seguidos de un mismo tipo y asignatura
// juntos en una sola entrada. Todo se hace en el cliente sobre lo ya cargado, con la lista ya
// ordenada (`sortNotifications`): sin hooks ni red, para que la campanita y la página la compartan.

export type DayBucket = "today" | "yesterday" | "week" | "older"

const BUCKET_LABEL: Record<DayBucket, string> = {
  today: "Hoy",
  yesterday: "Ayer",
  week: "Esta semana",
  older: "Anteriores",
}

// Los días se cuentan en la zona del sitio (Europe/Madrid), como el resto de fechas.
export function dayBucket(iso: string | undefined, now: Date = new Date()): DayBucket {
  const date = iso ? new Date(iso) : null
  if (!date || Number.isNaN(date.getTime())) return "older"
  const days = calendarDay(now) - calendarDay(date)
  if (days <= 0) return "today"
  if (days === 1) return "yesterday"
  return days < 7 ? "week" : "older"
}

const TIME_ZONE = "Europe/Madrid"

// Hora para Hoy/Ayer ("10:42"), día de la semana para esta semana ("miércoles") y día y mes
// ("2 dic") para lo anterior.
export function formatNotificationWhen(iso: string | undefined, bucket: DayBucket): string {
  const date = iso ? new Date(iso) : null
  if (!date || Number.isNaN(date.getTime())) return ""
  const options: Intl.DateTimeFormatOptions =
    bucket === "week"
      ? { weekday: "long" }
      : bucket === "older"
        ? { day: "numeric", month: "short" }
        : { hour: "2-digit", minute: "2-digit", hour12: false }
  const text = date.toLocaleString("es-ES", { ...options, timeZone: TIME_ZONE })
  return bucket === "older" ? text.replace(/\.$/, "") : text
}

// Tipos que se juntan cuando llegan varios seguidos de la misma asignatura, con lo que son en
// plural ("3 apuntes nuevos en Álgebra"). Los demás (comentarios, avisos del equipo…) van siempre
// sueltos: el catálogo del backend crece y un tipo nuevo no debe quedar agrupado con un texto
// inventado.
const GROUP_NOUN: Record<string, string> = {
  PDF_CREATED: "apuntes nuevos",
  PDF_FILE_UPDATED: "apuntes actualizados",
  QUIZ_PUBLISHED: "cuestionarios nuevos",
  SUBJECT_UNIT_CREATED: "temas nuevos",
}

export function groupNoun(type: string): string | null {
  return GROUP_NOUN[type] ?? null
}

export type NotificationGroupEntry = {
  kind: "group"
  key: string
  type: string
  subjectId: number
  // De la más reciente a la más antigua, siempre 2 o más.
  notifications: NotificationDto[]
}

export type FeedEntry = { kind: "single"; key: string; notification: NotificationDto } | NotificationGroupEntry

export type FeedSection = {
  bucket: DayBucket
  label: string
  entries: FeedEntry[]
}

function canGroup(a: NotificationDto, b: NotificationDto): boolean {
  return (
    !!a.type &&
    groupNoun(a.type) !== null &&
    a.type === b.type &&
    a.subjectId != null &&
    a.subjectId === b.subjectId &&
    !!a.createdAt &&
    !!b.createdAt &&
    calendarDay(new Date(a.createdAt)) === calendarDay(new Date(b.createdAt))
  )
}

// Agrupa los avisos consecutivos que cumplen `canGroup`.
export function groupConsecutive(items: NotificationDto[]): FeedEntry[] {
  const entries: FeedEntry[] = []
  let run: NotificationDto[] = []

  const flush = () => {
    if (run.length === 1) {
      entries.push({ kind: "single", key: `n${run[0].id ?? entries.length}`, notification: run[0] })
    } else if (run.length > 1) {
      entries.push({
        kind: "group",
        key: `g${run[0].id ?? entries.length}`,
        type: run[0].type as string,
        subjectId: run[0].subjectId as number,
        notifications: run,
      })
    }
    run = []
  }

  for (const item of items) {
    if (run.length > 0 && !canGroup(run[run.length - 1], item)) flush()
    run.push(item)
  }
  flush()
  return entries
}

export function buildFeed(items: NotificationDto[], now: Date = new Date()): FeedSection[] {
  const sections = new Map<DayBucket, NotificationDto[]>()
  for (const item of items) {
    const bucket = dayBucket(item.createdAt, now)
    sections.set(bucket, [...(sections.get(bucket) ?? []), item])
  }
  return (Object.keys(BUCKET_LABEL) as DayBucket[])
    .filter((bucket) => sections.has(bucket))
    .map((bucket) => ({
      bucket,
      label: BUCKET_LABEL[bucket],
      entries: groupConsecutive(sections.get(bucket) ?? []),
    }))
}
