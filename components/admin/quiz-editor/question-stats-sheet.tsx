"use client"

import { AlertTriangle, Check } from "lucide-react"
import { CLAMPED_RICH_TEXT_CLASS, RATE_TONE_CLASS } from "@/components/admin/quiz-editor/constants"
import { RichText } from "@/components/rich-text"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import type { QuestionStatsDto } from "@/lib/api/quizzes"
import {
  NOT_ENOUGH_DATA,
  badgeLabel,
  formatPercent,
  summarize,
  summaryLine,
  suspectedWrongMessage,
  suspectedWrongOption,
} from "@/lib/question-stats"
import { cn } from "@/lib/utils"

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"

// Panel lateral «Estadísticas» del editor del cuestionario (#490): cada pregunta con su porcentaje de acierto y
// cuántas veces se eligió cada opción, en el orden del back (de la más fallada a la más acertada, y las que aún
// no tienen 10 respuestas al final). Pulsar una pregunta cierra el panel y lleva hasta ella en el editor.
export function QuestionStatsSheet({
  open,
  onOpenChange,
  stats,
  loading,
  failed,
  numbers,
  onSelect,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  stats: QuestionStatsDto[] | undefined
  loading: boolean
  failed: boolean
  // Número de cada pregunta en el editor (su posición en la lista ordenada), por id.
  numbers: ReadonlyMap<number, number>
  onSelect: (questionId: number) => void
}) {
  const summary = stats ? summarize(stats) : null
  const line = summary ? summaryLine(summary) : null
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 sm:max-w-xl">
        <SheetHeader className="pr-12">
          <SheetTitle>Estadísticas de las preguntas</SheetTitle>
          <SheetDescription>
            Solo cuenta el primer intento de cada alumno. Si cambias la respuesta correcta, los porcentajes se recalculan también hacia atrás.
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 pb-6">
          {loading ? (
            <div className="space-y-3" aria-busy="true">
              {[0, 1, 2].map((key) => (
                <div key={key} className="h-24 animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
          ) : failed || !stats ? (
            <p className="text-sm text-muted-foreground">No se pudieron cargar las estadísticas. Prueba de nuevo más tarde.</p>
          ) : !line ? (
            <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">{NOT_ENOUGH_DATA}</p>
          ) : (
            <>
              <p className="text-sm font-medium">{line}</p>
              <ul className="space-y-3">
                {stats.map((question) => {
                  const id = question.questionId
                  if (id == null) return null
                  const badge = badgeLabel(question)
                  const suspect = suspectedWrongOption(question)
                  const hasRate = question.successRate != null
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => onSelect(id)}
                        className="block w-full cursor-pointer space-y-3 rounded-xl border bg-card p-3 text-left transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        <span className="flex items-start gap-3">
                          <span className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-lg bg-purple-100 px-1 text-sm font-bold tabular-nums text-purple-800 dark:bg-purple-900/60 dark:text-purple-100">
                            {numbers.get(id) ?? question.position}
                          </span>
                          <span className="line-clamp-2 min-w-0 flex-1 overflow-hidden text-sm font-medium">
                            <RichText variant="compact" interactive={false} content={question.text ?? ""} className={CLAMPED_RICH_TEXT_CLASS} />
                          </span>
                          {badge && (
                            <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums", RATE_TONE_CLASS[badge.tone])}>
                              {badge.text}
                            </span>
                          )}
                        </span>
                        {suspect && (
                          <span className="flex items-start gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                            <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            {suspectedWrongMessage(suspect)}
                          </span>
                        )}
                        {hasRate ? (
                          <span className="block space-y-2">
                            {(question.options ?? []).map((option, index) => {
                              const percentage = option.percentage ?? 0
                              return (
                                <span key={option.optionId ?? index} className="block space-y-1">
                                  <span className="flex items-center gap-2 text-xs">
                                    <span
                                      className={cn(
                                        "flex h-5 min-w-5 shrink-0 items-center justify-center rounded font-bold",
                                        option.correct ? "bg-green-500/15 text-green-700 dark:text-green-300" : "bg-muted text-muted-foreground",
                                      )}
                                    >
                                      {LETTERS[index] ?? index + 1}
                                    </span>
                                    {option.correct && (
                                      <>
                                        <Check className="h-3.5 w-3.5 shrink-0 text-green-700 dark:text-green-300" strokeWidth={3} aria-hidden="true" />
                                        <span className="sr-only">Respuesta correcta:</span>
                                      </>
                                    )}
                                    <span className="line-clamp-1 min-w-0 flex-1 overflow-hidden">
                                      <RichText variant="compact" interactive={false} content={option.text ?? ""} className={CLAMPED_RICH_TEXT_CLASS} />
                                    </span>
                                    <span className="shrink-0 text-right tabular-nums text-muted-foreground">
                                      {formatPercent(percentage)} · {option.picks ?? 0}
                                    </span>
                                  </span>
                                  <span aria-hidden="true" className="block h-1.5 overflow-hidden rounded-full bg-muted">
                                    <span
                                      className={cn("block h-full rounded-full", option.correct ? "bg-green-500" : "bg-foreground/30")}
                                      style={{ width: `${Math.min(100, Math.max(0, percentage))}%` }}
                                    />
                                  </span>
                                </span>
                              )
                            })}
                          </span>
                        ) : (
                          <span className="block text-xs text-muted-foreground">Aún sin porcentaje: salen a partir de 10 respuestas.</span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
