"use client"

import { ContentRow } from "@/components/content-row"
import { DIFFICULTY_LABEL } from "@/components/ui/quiz-difficulty-badge"
import type { QuizStatus } from "@/hooks/api/use-quizzes"
import type { QuizDto } from "@/lib/api/quizzes"
import { BEST_SCORE_PILL, bestScoreTone, formatScore } from "@/lib/quiz-score"
import { cn } from "@/lib/utils"

// Fila de un test: ✓ / círculo y mejor nota con sesión (`status`), dificultad en la línea de meta y, si se
// pasa `context`, «Asignatura · Tema» delante (la lista plana de «Recientes» en `/cuestionarios`).
export function QuizRow({
  quiz,
  status,
  context,
  actions,
}: {
  quiz: QuizDto
  status?: ReadonlyMap<number, QuizStatus>
  context?: string
  actions?: React.ReactNode
}) {
  const mine = quiz.id != null ? status?.get(quiz.id) : undefined
  const difficulty = quiz.difficulty ? (DIFFICULTY_LABEL[quiz.difficulty] ?? quiz.difficulty) : undefined
  const meta = [context, difficulty].filter(Boolean).join(" · ")
  return (
    <ContentRow
      href={`/cuestionarios/${quiz.id}`}
      kind="quiz"
      title={quiz.name ?? ""}
      subjectId={quiz.subject?.id}
      state={status ? ((mine?.count ?? 0) > 0 ? "done" : "todo") : undefined}
      meta={meta || undefined}
      hidden={quiz.visible === false}
      keywords={quiz.keywords}
      actions={actions}
      trailing={
        mine?.best != null ? (
          <span className={cn("rounded-md px-1.5 py-0.5", BEST_SCORE_PILL[bestScoreTone(mine.best)])} title="Tu mejor nota">
            <span className="sr-only">Tu mejor nota: </span>
            {formatScore(mine.best)}
          </span>
        ) : undefined
      }
    />
  )
}
