"use client"

import { useState } from "react"
import { Lock, ThumbsUp } from "lucide-react"
import { ContentRow } from "@/components/content-row"
import { Button } from "@/components/ui/button"
import { DIFFICULTY_LABEL } from "@/components/ui/quiz-difficulty-badge"
import { usePdfGate } from "@/hooks/use-pdf-gate"
import type { QuizStatus } from "@/hooks/api/use-quizzes"
import type { QuizDto } from "@/lib/api/quizzes"
import { formatPdfAuthors, type DisplayPdf } from "@/lib/content/types"
import { positiveRatio, ratingVotes } from "@/lib/pdf-rating"
import { BEST_SCORE_PILL, bestScoreTone, formatScore } from "@/lib/quiz-score"
import { cn } from "@/lib/utils"

// Cuántos tests salen antes de «Ver los N restantes».
export const QUIZ_PREVIEW = 10

type QuizFilter = "all" | "todo" | "done"
const FILTERS: { value: QuizFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "todo", label: "Pendientes" },
  { value: "done", label: "Hechos" },
]

function PdfRow({ pdf, actions }: { pdf: DisplayPdf; actions?: React.ReactNode }) {
  const href = `/apuntes/${pdf.id}`
  const { isAuthenticated, onNavigate } = usePdfGate(href)
  const likePercent = positiveRatio(pdf.rating)
  return (
    <ContentRow
      href={href}
      onNavigate={onNavigate}
      kind="pdf"
      title={pdf.title}
      subjectId={pdf.subjectId}
      meta={formatPdfAuthors(pdf.authors) || undefined}
      actions={actions}
      trailing={
        !isAuthenticated ? (
          <span className="inline-flex items-center text-muted-foreground" title="Inicia sesión para leer">
            <Lock className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Inicia sesión para leer</span>
          </span>
        ) : likePercent !== null ? (
          <span
            className="inline-flex items-center gap-1 font-normal text-muted-foreground"
            title={`${likePercent} % de valoraciones positivas (${ratingVotes(pdf.rating)} votos)`}
          >
            <ThumbsUp className="size-3.5" aria-hidden="true" />
            <span aria-hidden="true">{likePercent} %</span>
            <span className="sr-only">{likePercent} % de valoraciones positivas</span>
          </span>
        ) : undefined
      }
    />
  )
}

function QuizRow({ quiz, status, actions }: { quiz: QuizDto; status?: Map<number, QuizStatus>; actions?: React.ReactNode }) {
  const mine = quiz.id != null ? status?.get(quiz.id) : undefined
  return (
    <ContentRow
      href={`/cuestionarios/${quiz.id}`}
      kind="quiz"
      title={quiz.name ?? ""}
      subjectId={quiz.subject?.id}
      state={status ? ((mine?.count ?? 0) > 0 ? "done" : "todo") : undefined}
      meta={quiz.difficulty ? (DIFFICULTY_LABEL[quiz.difficulty] ?? quiz.difficulty) : undefined}
      hidden={quiz.visible === false}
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

function Section({ title, count, extra, children }: { title: string; count: number; extra?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-3">
        <h4 className="text-[15px] font-semibold">
          {title} ({count})
        </h4>
        {extra}
      </div>
      {children}
    </section>
  )
}

const LIST = "m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2"

// Contenido de un tema (o de «General»): «Apuntes (N)» y «Cuestionarios (N)», cada una con título y recuento
// y sin salir si está vacía, en filas compactas. `status` es el estado personal de los tests (solo con
// sesión): trae ✓, mejor nota y el filtro Todos / Pendientes / Hechos. Con más de QUIZ_PREVIEW tests salen los
// primeros y «Ver los N restantes»; los demás siguen en el DOM con `hidden` (también en el HTML del servidor).
export function UnitContent({
  pdfs,
  quizzes,
  status,
  pdfActions,
  quizActions,
}: {
  pdfs: DisplayPdf[]
  quizzes: QuizDto[]
  status?: Map<number, QuizStatus>
  pdfActions?: (pdf: DisplayPdf) => React.ReactNode
  quizActions?: (quiz: QuizDto) => React.ReactNode
}) {
  const [filter, setFilter] = useState<QuizFilter>("all")
  const [expanded, setExpanded] = useState(false)

  const isDone = (quiz: QuizDto) => quiz.id != null && (status?.get(quiz.id)?.count ?? 0) > 0
  const shown = !status || filter === "all" ? quizzes : quizzes.filter((quiz) => (filter === "done") === isDone(quiz))
  const hiddenCount = expanded ? 0 : Math.max(0, shown.length - QUIZ_PREVIEW)

  return (
    <div className="space-y-6">
      {pdfs.length > 0 && (
        <Section title="Apuntes" count={pdfs.length}>
          <ul className={LIST}>
            {pdfs.map((pdf) => (
              <li key={pdf.id}>
                <PdfRow pdf={pdf} actions={pdfActions?.(pdf)} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {quizzes.length > 0 && (
        <Section
          title="Cuestionarios"
          count={quizzes.length}
          extra={
            status && (
              <span role="group" aria-label="Filtrar cuestionarios" className="inline-flex gap-0.5 rounded-[9px] bg-muted p-[3px]">
                {FILTERS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={filter === value}
                    onClick={() => setFilter(value)}
                    className={cn(
                      "h-[26px] cursor-pointer rounded-[7px] px-2.5 text-[12.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      filter === value ? "bg-card font-semibold text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </span>
            )
          }
        >
          {shown.length > 0 ? (
            <ul className={LIST}>
              {shown.map((quiz, index) => (
                <li key={quiz.id} hidden={!expanded && index >= QUIZ_PREVIEW}>
                  <QuizRow quiz={quiz} status={status} actions={quizActions?.(quiz)} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              {filter === "done" ? "Todavía no has hecho ningún cuestionario de este tema." : "No te queda ningún cuestionario pendiente en este tema."}
            </p>
          )}
          {hiddenCount > 0 && (
            <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setExpanded(true)}>
              Ver los {hiddenCount} restantes
            </Button>
          )}
        </Section>
      )}
    </div>
  )
}
