"use client"

import Link from "next/link"
import { Clock } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { useMySimulations } from "@/hooks/api/use-simulations"
import type { SimulationSummaryDto } from "@/lib/api/simulations"
import { SCORE_TONE_BADGE, formatScore, scoreTone } from "@/lib/quiz-score"
import { durationLabel, simulationHref, topicName, topicRate } from "@/lib/simulation"
import { formatDate } from "@/lib/utils"
import { cn } from "@/lib/utils"

function SimulationRow({ simulation, showSubject }: { simulation: SimulationSummaryDto; showSubject: boolean }) {
  const total = simulation.totalQuestions ?? 0
  const correct = simulation.correctAnswers ?? 0
  const tone = scoreTone(total > 0 ? (correct / total) * 100 : 0)
  // El tema con menos aciertos, como pista de por dónde fallaste.
  const worst = (simulation.topics ?? [])
    .filter((topic) => topic.subjectUnitId != null && (topicRate(topic) ?? 100) < 100)
    .sort((a, b) => (topicRate(a) ?? 100) - (topicRate(b) ?? 100))[0]

  return (
    <li className="flex items-center gap-3 rounded-lg border px-3.5 py-2.5">
      <span
        className={cn("shrink-0 rounded-md px-2 py-1 text-sm font-semibold tabular-nums", SCORE_TONE_BADGE[tone])}
        aria-label={`Nota ${formatScore(simulation.score)} sobre 10`}
      >
        {formatScore(simulation.score)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">
          {showSubject && simulation.subjectId != null ? (
            <Link href={simulationHref(simulation.subjectId)} className="hover:underline">
              {simulation.subjectName}
            </Link>
          ) : (
            <>
              {correct} de {total} aciertos
            </>
          )}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {showSubject && `${correct} de ${total} aciertos · `}
          {formatDate(simulation.submittedAt)} · {durationLabel(simulation.timeLimitMinutes)}
          {worst && ` · Más flojo: ${topicName(worst)}`}
        </p>
      </div>
      {simulation.outOfTime && (
        <span className="inline-flex shrink-0 items-center gap-1 text-xs text-amber-700 dark:text-amber-300">
          <Clock className="h-3.5 w-3.5" aria-hidden />
          Fuera de tiempo
        </span>
      )}
    </li>
  )
}

// Historial de simulacros entregados, de una asignatura (con `subjectId`) o de todas. Sin sesión, sin
// simulacros o con el endpoint caído (el back puede no tenerlo desplegado) no pinta nada.
export function SimulationHistory({
  subjectId,
  limit,
  title = "Tus simulacros",
  headingLevel = 2,
}: {
  subjectId?: number
  limit?: number
  title?: string
  headingLevel?: 2 | 3
}) {
  const { data, isLoading } = useMySimulations(subjectId)
  const Heading = `h${headingLevel}` as "h2" | "h3"

  if (isLoading) return <Skeleton className="h-24 w-full rounded-xl" />
  if (!data || data.length === 0) return null

  const shown = limit != null ? data.slice(0, limit) : data
  return (
    <section aria-labelledby={`sim-history-${subjectId ?? "all"}`} className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <Heading id={`sim-history-${subjectId ?? "all"}`} className="text-lg font-semibold">
          {title}
        </Heading>
        <span className="text-[13px] text-muted-foreground">
          {data.length} {data.length === 1 ? "simulacro" : "simulacros"}
        </span>
      </div>
      <ul className="space-y-2">
        {shown.map((simulation) => (
          <SimulationRow key={simulation.simulationId} simulation={simulation} showSubject={subjectId == null} />
        ))}
      </ul>
      {limit != null && data.length > limit && subjectId != null && (
        <Link href={simulationHref(subjectId)} className="text-sm text-purple-700 underline underline-offset-2 dark:text-purple-300">
          Ver los {data.length}
        </Link>
      )}
    </section>
  )
}
