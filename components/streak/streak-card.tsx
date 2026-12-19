"use client"

import Link from "next/link"
import { Flame } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/auth-context"
import { useMyBadges } from "@/hooks/api/use-badges"
import { useMyStreak } from "@/hooks/api/use-streak"
import type { StudyStreakDto } from "@/lib/api/streak"
import { BADGES_HREF, nextStudyStreakBadge } from "@/lib/badges"
import { dayTitle, daysLabel, lastDays, weekdayInitial } from "@/lib/streak"
import { cn } from "@/lib/utils"

// Estado de la racha en una frase: cuenta viva, en peligro (aún no se ha estudiado hoy) o sin empezar.
function streakCopy(streak: StudyStreakDto) {
  const current = streak.currentStreak ?? 0
  if (current > 0 && streak.studiedToday) {
    return { title: `${daysLabel(current)} seguidos`, text: "¡Hoy ya has estudiado! Vuelve mañana para seguir sumando.", atRisk: false }
  }
  if (current > 0) {
    return {
      title: `${daysLabel(current)} seguidos`,
      text: "Tu racha está en peligro: haz un cuestionario o abre unos apuntes antes de que acabe el día.",
      atRisk: true,
    }
  }
  return {
    title: "Sin racha",
    text: "Haz un cuestionario o abre unos apuntes hoy para empezar una.",
    atRisk: false,
  }
}

// Casillas de los últimos días: rellena = hubo actividad, aro = hoy. El texto de la casilla (título y
// lectura de pantalla) no depende solo del color.
function DayStrip({ streak, count, showWeekdays, large }: { streak: StudyStreakDto; count: number; showWeekdays?: boolean; large?: boolean }) {
  const days = lastDays(streak.today ?? "", streak.activeDaysLast30 ?? [], count)
  return (
    <ol className={cn("grid gap-1.5", count === 7 ? "grid-cols-7" : "grid-cols-10 sm:grid-cols-15")} aria-label={`Actividad de los últimos ${count} días`}>
      {days.map((day) => (
        <li key={day.date} className="flex flex-col items-center gap-1" title={`${dayTitle(day.date)}${day.active ? ": estudiaste" : ""}`}>
          {showWeekdays && <span className={cn("text-muted-foreground", large ? "text-xs" : "text-[10px]")}>{weekdayInitial(day.date)}</span>}
          <span
            className={cn(
              "w-full rounded-md border",
              large ? "h-7 max-w-12 md:h-8" : "h-6 max-w-8",
              day.active ? "border-orange-500 bg-orange-500" : "border-border bg-muted/40",
              day.today && "ring-2 ring-orange-500/50 ring-offset-1 ring-offset-background",
            )}
          >
            <span className="sr-only">
              {dayTitle(day.date)}: {day.active ? "estudiaste" : "sin actividad"}
            </span>
          </span>
        </li>
      ))}
    </ol>
  )
}

// Racha de estudio. `full` (perfil → Actividad): cifra grande, mejor racha y calendario de 30 días.
// `compact` (Inicio): la cifra y el mensaje a la izquierda y la última semana a la derecha, si la tarjeta es
// ancha (por el ancho de la **tarjeta**, no de la ventana: con el menú lateral abierto, 768 px de ventana dejan
// ~500 de tarjeta y el texto quedaba en una columna de una palabra, #533); si no, apiladas. Sin sesión,
// mientras carga o si el back no responde (p. ej. modo mock, que da 401) no pinta nada.
export function StudyStreakCard({ variant = "full", className }: { variant?: "full" | "compact"; className?: string }) {
  const { isAuthenticated } = useAuth()
  const { data: streak } = useMyStreak(isAuthenticated)
  // La insignia de racha que toca (el back da `current` = tu mejor racha de estudio).
  const { data: badges } = useMyBadges(isAuthenticated)
  const nextBadge = nextStudyStreakBadge(badges?.badges)

  if (!isAuthenticated || !streak) return null

  const { title, text, atRisk } = streakCopy(streak)
  const active = (streak.currentStreak ?? 0) > 0

  const compact = variant === "compact"

  const summary = (
    <div className={cn("flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3", compact && "@3xl:flex-1")}>
      <span
        className={cn(
          "flex h-12 w-12 shrink-0 items-center justify-center rounded-full",
          active ? "bg-orange-500/15 text-orange-600 dark:text-orange-400" : "bg-muted text-muted-foreground",
        )}
      >
        <Flame className={cn("h-6 w-6", active && streak.studiedToday && "fill-orange-500")} aria-hidden />
      </span>
      <div className="min-w-0 flex-1 basis-48 space-y-0.5">
        <h2 className="text-lg font-semibold leading-tight">{title}</h2>
        <p className="text-sm text-muted-foreground">{text}</p>
        {variant === "full" && (
          <p className="text-xs text-muted-foreground">
            Mejor racha: <span className="font-medium text-foreground">{daysLabel(streak.longestStreak ?? 0)}</span>
          </p>
        )}
        {variant === "full" && nextBadge && (
          <p className="text-xs text-muted-foreground">
            <Link href={BADGES_HREF} className="underline underline-offset-2 hover:text-foreground">
              {nextBadge.remaining === 1 ? "Te falta 1 día" : `Te faltan ${nextBadge.remaining} días`} para la insignia de{" "}
              {nextBadge.target}
            </Link>
          </p>
        )}
      </div>
      {atRisk && (
        <Button asChild size="sm" className="shrink-0">
          <Link href="/cuestionarios">Salvar mi racha</Link>
        </Button>
      )}
    </div>
  )

  return (
    <div className="@container">
      <section
        aria-label="Racha de estudio"
        className={cn(
          "rounded-xl border bg-card p-4",
          // En Inicio, con ancho de sobra, el resumen y la semana van en la misma fila en vez de dejar la
          // mitad derecha vacía (#444).
          compact && "mb-6 @3xl:flex @3xl:items-center @3xl:justify-between @3xl:gap-8 @3xl:px-5",
          className,
        )}
      >
        {summary}
        <div className={cn("mt-4", compact && "@3xl:mt-0 @3xl:w-80 @3xl:shrink-0 @5xl:w-96")}>
          {compact ? <DayStrip streak={streak} count={7} showWeekdays large /> : <DayStrip streak={streak} count={30} />}
        </div>
      </section>
    </div>
  )
}
