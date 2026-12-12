import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  daysLeftLabel,
  monthLastDayLabel,
  monthName,
  monthYearLabel,
  participantsLabel,
  shiftMonth,
} from "@/lib/league"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

// Cabecera de la liga (#425): el único `<h1>`, la asignatura (enlace con su punto de color), el estado
// del mes y el selector de mes, que no pasa del mes en curso.
export function LeagueHeader({
  subjectId,
  subjectName,
  month,
  isCurrent,
  daysLeft,
  participants,
  onMonthChange,
}: {
  subjectId: number
  subjectName?: string
  month: string
  isCurrent: boolean
  daysLeft: number | null
  participants: number | null
  onMonthChange: (month: string) => void
}) {
  const parts = isCurrent
    ? [`Termina el ${monthLastDayLabel(month)}`, daysLeft != null ? daysLeftLabel(daysLeft) : null]
    : ["Liga cerrada"]
  const status = [...parts, participants != null ? participantsLabel(participants) : null].filter(Boolean).join(" · ")

  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0 space-y-1.5">
        <Link
          href={`/asignaturas/${subjectId}`}
          className="inline-flex max-w-full items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", getSubjectTheme(subjectId).accent)} />
          <span className="truncate">{subjectName ?? "Volver a la asignatura"}</span>
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">Liga de {monthName(month)}</h1>
        <p className="text-sm text-muted-foreground">{status}</p>
      </div>

      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="cursor-pointer"
          aria-label="Mes anterior"
          onClick={() => onMonthChange(shiftMonth(month, -1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="min-w-32 text-center text-sm font-medium tabular-nums" aria-live="polite">
          {monthYearLabel(month)}
        </span>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="cursor-pointer"
          aria-label="Mes siguiente"
          disabled={isCurrent}
          onClick={() => onMonthChange(shiftMonth(month, 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </header>
  )
}
