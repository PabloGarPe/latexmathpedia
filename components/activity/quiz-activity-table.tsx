"use client"

import Link from "next/link"
import { Fragment, useState } from "react"
import { ChevronDown, ChevronRight, Trophy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useMyQuizAttempts } from "@/hooks/api/use-quizzes"
import type { QuizActivity } from "@/lib/activity"
import type { QuizDto } from "@/lib/api/quizzes"
import { BEST_SCORE_PILL, bestScoreTone, formatScore } from "@/lib/quiz-score"
import { cn, formatRecentDate } from "@/lib/utils"

const formatDateTime = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("es-ES", { dateStyle: "long", timeStyle: "short" }) : undefined

// Historial de intentos de un cuestionario, al desplegar su fila: se pide entonces (`GET /quiz/{id}/attempts`),
// no al abrir la página.
function AttemptHistory({ quizId }: { quizId: number }) {
  const { data: attempts, isLoading, isError, refetch } = useMyQuizAttempts(quizId)

  if (isLoading) return <Skeleton className="h-24 w-full rounded-lg" aria-busy="true" />
  if (isError || !attempts) {
    return (
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        No se pudieron cargar tus intentos.
        <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => void refetch()}>
          Reintentar
        </Button>
      </div>
    )
  }
  return (
    <ul className="divide-y rounded-lg border bg-background">
      {attempts.map((attempt) => (
        <li key={attempt.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3.5 py-2.5 text-sm">
          <span className="w-20 font-medium">Intento {attempt.attemptNumber ?? "-"}</span>
          <span className="w-20 tabular-nums">
            {attempt.score != null ? `${formatScore(attempt.score)}/10` : "Sin nota"}
          </span>
          {attempt.submittedAt && (
            <time dateTime={attempt.submittedAt} title={formatDateTime(attempt.submittedAt)} className="text-muted-foreground">
              {formatRecentDate(attempt.submittedAt)}
            </time>
          )}
          {attempt.adjustedScore != null && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span className="ml-auto inline-flex items-center gap-1 tabular-nums text-muted-foreground">
                  <Trophy className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                  <span className="sr-only">Puntuación para el ranking:</span>
                  {formatScore(attempt.adjustedScore)}
                </span>
              </TooltipTrigger>
              <TooltipContent side="left" className="max-w-xs text-balance">
                Puntuación para la tabla de líderes: la nota ponderada por el número de intento.
              </TooltipContent>
            </Tooltip>
          )}
        </li>
      ))}
    </ul>
  )
}

// Una fila por cuestionario (no por intento): cuestionario con su asignatura, nº de intentos
// (desplegable), mejor nota, último intento y «Repetir». Tabla de verdad dentro de una caja con
// scroll horizontal para el móvil.
export function QuizActivityTable({
  rows,
  quizById,
  quizzesLoading,
}: {
  rows: QuizActivity[]
  quizById: Map<number, QuizDto>
  quizzesLoading: boolean
}) {
  const [open, setOpen] = useState<Set<number>>(new Set())
  const toggle = (quizId: number) =>
    setOpen((current) => {
      const next = new Set(current)
      if (!next.delete(quizId)) next.add(quizId)
      return next
    })

  return (
    <div className="relative overflow-x-auto rounded-xl border">
      <table className="w-full min-w-155 border-collapse text-sm">
        <thead>
          <tr className="text-left text-xs text-muted-foreground">
            <th scope="col" className="px-4 py-2.5 font-medium">
              Cuestionario
            </th>
            <th scope="col" className="px-2 py-2.5 font-medium">
              Intentos
            </th>
            <th scope="col" className="px-2 py-2.5 font-medium">
              Mejor nota
            </th>
            <th scope="col" className="px-2 py-2.5 font-medium">
              Último
            </th>
            <th scope="col" className="px-4 py-2.5">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const quiz = quizById.get(row.quizId)
            // Sin ficha en el catálogo (oculto después de hacerlo, o el catálogo falló) no se enlaza
            // ni se repite: el alumno vería un 404.
            const name = quiz?.name ?? "Cuestionario no disponible"
            const expanded = open.has(row.quizId)
            const panelId = `quiz-attempts-${row.quizId}`
            return (
              <Fragment key={row.quizId}>
                <tr className="border-t">
                  <th scope="row" className="px-4 py-2.5 text-left font-normal">
                    {quizzesLoading ? (
                      <Skeleton className="h-4 w-48 max-w-full" />
                    ) : quiz ? (
                      <Link href={`/cuestionarios/${row.quizId}`} className="flex flex-col gap-px hover:underline">
                        <span className="font-medium">{name}</span>
                        {quiz.subject?.name && <span className="text-xs text-muted-foreground">{quiz.subject.name}</span>}
                      </Link>
                    ) : (
                      <span className="font-medium text-muted-foreground">{name}</span>
                    )}
                  </th>
                  <td className="px-2 py-2.5">
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={panelId}
                      aria-label={`${expanded ? "Ocultar" : "Ver"} los intentos${quiz?.name ? ` de ${quiz.name}` : ""}`}
                      onClick={() => toggle(row.quizId)}
                      className="-mx-1 inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-md px-1 tabular-nums hover:bg-accent"
                    >
                      {row.count}
                      {expanded ? (
                        <ChevronDown className="size-3.5 text-muted-foreground" aria-hidden />
                      ) : (
                        <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
                      )}
                    </button>
                  </td>
                  <td className="px-2 py-2.5">
                    <span
                      className={cn(
                        "inline-block min-w-10 rounded-full px-2 py-0.5 text-center text-[13px] font-semibold tabular-nums",
                        BEST_SCORE_PILL[bestScoreTone(row.best)],
                      )}
                    >
                      {formatScore(row.best)}
                    </span>
                  </td>
                  <td className="px-2 py-2.5 whitespace-nowrap text-muted-foreground">
                    {row.lastAt ? <time dateTime={row.lastAt}>{formatRecentDate(row.lastAt)}</time> : "-"}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {quiz && (
                      <Link
                        href={`/cuestionarios/${row.quizId}/intento`}
                        className="inline-flex min-h-9 items-center rounded-lg border px-3 text-[13px] hover:bg-accent"
                      >
                        Repetir<span className="sr-only">: {name}</span>
                      </Link>
                    )}
                  </td>
                </tr>
                {expanded && (
                  <tr id={panelId} className="bg-muted/30">
                    <td colSpan={5} className="px-4 py-3">
                      <AttemptHistory quizId={row.quizId} />
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
