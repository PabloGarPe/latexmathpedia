"use client"

import { useState } from "react"
import Link from "next/link"
import { Lock, ThumbsUp } from "lucide-react"
import { ContentRow } from "@/components/content-row"
import { Button } from "@/components/ui/button"
import { PdfKindBadge, SolutionBadge } from "@/components/pdf-kind-badge"
import { QuizRow } from "@/components/quizzes/quiz-row"
import { PROGRESS_OPTIONS, Segmented } from "@/components/quizzes/segmented"
import { useAuth } from "@/contexts/auth-context"
import type { QuizStatus } from "@/hooks/api/use-quizzes"
import type { QuizDto } from "@/lib/api/quizzes"
import { formatPdfAuthors, type DisplayPdf } from "@/lib/content/types"
import type { CheatsheetDto } from "@/lib/api/cheatsheets"
import { cheatsheetHref } from "@/lib/cheatsheet"
import type { UnitToolInfo } from "@/lib/unit-tools"
import type { UnitPost } from "@/lib/content/unit-posts"
import { PDF_KIND_LABELS } from "@/lib/pdf-kind"
import { positiveRatio, ratingVotes } from "@/lib/pdf-rating"
import type { ProgressFilter } from "@/lib/quiz-catalog"
import { formatMinutes } from "@/lib/reading-time"

// Cuántos tests salen antes de «Ver los N restantes».
export const QUIZ_PREVIEW = 10

function PdfLock() {
  return (
    <span className="inline-flex items-center text-muted-foreground" title="Vista previa: inicia sesión para leerlo entero">
      <Lock className="size-3.5" aria-hidden="true" />
      <span className="sr-only">Vista previa: inicia sesión para leerlo entero</span>
    </span>
  )
}

function PdfLikes({ likePercent, pdf }: { likePercent: number; pdf: DisplayPdf }) {
  return (
    <span
      className="inline-flex items-center gap-1 font-normal text-muted-foreground"
      title={`${likePercent} % de valoraciones positivas (${ratingVotes(pdf.rating)} votos)`}
    >
      <ThumbsUp className="size-3.5" aria-hidden="true" />
      <span aria-hidden="true">{likePercent} %</span>
      <span className="sr-only">{likePercent} % de valoraciones positivas</span>
    </span>
  )
}

// Fila de un documento (apuntes, ejercicios resueltos o examen, #378). Un examen enseña su convocatoria en la
// meta y «Con solución» detrás; con `showKind` (listas que mezclan tipos) lleva además la chapa del tipo.
export function PdfRow({
  pdf,
  actions,
  showKind,
  omitSession,
}: {
  pdf: DisplayPdf
  actions?: React.ReactNode
  showKind?: boolean
  // La convocatoria ya la dice el grupo en el que está la fila.
  omitSession?: boolean
}) {
  const href = `/apuntes/${pdf.id}`
  const { isAuthenticated } = useAuth()
  const likePercent = positiveRatio(pdf.rating)
  const exam = pdf.kind === "EXAM"
  const metaText = [exam && !omitSession ? pdf.examSession : undefined, formatPdfAuthors(pdf.authors) || undefined].filter(Boolean).join(" · ")
  return (
    <ContentRow
      href={href}
      kind="pdf"
      label={PDF_KIND_LABELS[pdf.kind].singular}
      title={pdf.title}
      subjectId={pdf.subjectId}
      meta={
        showKind ? (
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <PdfKindBadge kind={pdf.kind} />
            {metaText && <span className="truncate">{metaText}</span>}
          </span>
        ) : (
          metaText || undefined
        )
      }
      keywords={pdf.keywords}
      actions={actions}
      trailing={
        (exam && pdf.hasSolutions) || !isAuthenticated || likePercent !== null ? (
          <>
            {exam && pdf.hasSolutions && <SolutionBadge iconOnlyOnMobile />}
            {!isAuthenticated ? <PdfLock /> : likePercent !== null ? <PdfLikes likePercent={likePercent} pdf={pdf} /> : null}
          </>
        ) : undefined
      }
    />
  )
}

function Section({ title, count, extra, level = "h4", children }: { title: string; count: number; extra?: React.ReactNode; level?: "h4" | "h5"; children: React.ReactNode }) {
  const Heading = level
  return (
    <section className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-3">
        <Heading className={level === "h4" ? "text-[15px] font-semibold" : "text-[13.5px] font-semibold text-foreground/80"}>
          {title} ({count})
        </Heading>
        {extra}
      </div>
      {children}
    </section>
  )
}

// Fila de una chuleta (#379): secciones en la meta y, para el admin, «Oculto» si no está publicada.
export function CheatsheetRow({ cheatsheet, actions }: { cheatsheet: CheatsheetDto; actions?: React.ReactNode }) {
  const sections = cheatsheet.sectionCount ?? 0
  return (
    <ContentRow
      href={cheatsheetHref(cheatsheet.id as number)}
      kind="cheatsheet"
      title={cheatsheet.title ?? "Chuleta"}
      subjectId={cheatsheet.subject?.id}
      meta={sections > 0 ? `${sections} ${sections === 1 ? "sección" : "secciones"}` : undefined}
      hidden={cheatsheet.visible === false}
      actions={actions}
    />
  )
}

function ToolRow({ tool, subjectId }: { tool: UnitToolInfo; subjectId?: number }) {
  return <ContentRow href={`/herramientas/${tool.slug}`} kind="tool" title={tool.title} subjectId={subjectId} meta={tool.summary} />
}

// Apuntes o ejercicios en web del blog (#698), detrás de los PDF: no piden cuenta.
function PostRow({ post, subjectId }: { post: UnitPost; subjectId?: number }) {
  return (
    <ContentRow
      href={`/blog/${post.slug}`}
      kind="blog"
      title={post.heading}
      subjectId={subjectId}
      meta={`Abierto · ${formatMinutes(post.minutes)} de lectura`}
      trailing={<span className="rounded bg-muted px-1.5 py-0.5 text-[11.5px] font-medium text-muted-foreground">Web</span>}
    />
  )
}

// «Para entenderlo (N)» (#698), lo primero del tema (antes de la ruta, si la hay): las ideas del blog que lo acompañan.
export function UnitIdeas({ ideas, covers }: { ideas: UnitPost[]; covers: Record<string, React.ReactNode> }) {
  if (ideas.length === 0) return null
  return (
    <Section title="Para entenderlo" count={ideas.length}>
      <ul className={LIST}>
        {ideas.map((idea) => (
          <li key={idea.slug}>
            <Link
              href={`/blog/${idea.slug}`}
              className="flex h-full min-h-24 overflow-hidden rounded-[10px] border bg-card text-card-foreground outline-none transition-colors hover:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="w-28 shrink-0 lg:w-40">{covers[idea.slug]}</span>
              <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-3.5 py-2.5">
                <span className="text-[14.5px] leading-snug font-semibold text-balance">{idea.heading}</span>
                <span className="text-xs text-muted-foreground">
                  {formatMinutes(idea.minutes)}
                  {idea.animations > 0 && ` · ${idea.animations} ${idea.animations === 1 ? "animación" : "animaciones"}`}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  )
}

const LIST = "m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2"

// Contenido de un tema (o de «General»): «Apuntes (N)», «Ejercicios resueltos (N)» (#378), «Chuletas (N)» (#379), «Cuestionarios (N)» y «Herramientas (N)» (#441), cada una con título y recuento
// y sin salir si está vacía, en filas compactas. `status` es el estado personal de los tests (solo con
// sesión): trae ✓, mejor nota y el filtro Todos / Pendientes / Hechos. Con más de QUIZ_PREVIEW tests salen los
// primeros y «Ver los N restantes»; los demás siguen en el DOM con `hidden` (también en el HTML del servidor).
export function UnitContent({
  pdfs,
  exercises = [],
  cheatsheets = [],
  quizzes,
  tools = [],
  webNotes = [],
  webExercises = [],
  subjectId,
  status,
  pdfActions,
  quizActions,
  cheatsheetActions,
  materialHeading,
}: {
  pdfs: DisplayPdf[]
  // Ejercicios resueltos del tema (#378): sección propia entre los apuntes y los cuestionarios.
  exercises?: DisplayPdf[]
  // Chuletas del tema (#379): después de los ejercicios, antes de los cuestionarios.
  cheatsheets?: CheatsheetDto[]
  quizzes: QuizDto[]
  // Herramientas vinculadas al tema por el admin, ya resueltas contra el registro. Sin estado personal (ni ✓
  // ni nota) y fuera del filtro Todos / Pendientes / Hechos. Salen al final, tras los cuestionarios.
  tools?: UnitToolInfo[]
  // Apuntes y ejercicios en web del blog, detrás de los PDF de su sección.
  webNotes?: UnitPost[]
  webExercises?: UnitPost[]
  subjectId?: number
  status?: Map<number, QuizStatus>
  pdfActions?: (pdf: DisplayPdf) => React.ReactNode
  quizActions?: (quiz: QuizDto) => React.ReactNode
  cheatsheetActions?: (cheatsheet: CheatsheetDto) => React.ReactNode
  // En un tema con ruta (#391) esto es «Más material del tema»: lo que no está en la ruta, con este título.
  // Sin nada que enseñar no sale.
  materialHeading?: string
}) {
  const [filter, setFilter] = useState<ProgressFilter>("all")
  const [expanded, setExpanded] = useState(false)

  const isDone = (quiz: QuizDto) => quiz.id != null && (status?.get(quiz.id)?.count ?? 0) > 0
  const shown = !status || filter === "all" ? quizzes : quizzes.filter((quiz) => (filter === "done") === isDone(quiz))
  const hiddenCount = expanded ? 0 : Math.max(0, shown.length - QUIZ_PREVIEW)

  if (materialHeading && pdfs.length + webNotes.length === 0 && exercises.length + webExercises.length === 0 && cheatsheets.length === 0 && quizzes.length === 0 && tools.length === 0) return null
  const level = materialHeading ? "h5" : "h4"

  return (
    <div className="space-y-6">
      {materialHeading && (
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h4 className="text-[15px] font-semibold">{materialHeading}</h4>
          <span className="text-[13px] text-muted-foreground">Lo que no está en la ruta, para practicar más</span>
        </div>
      )}
      {pdfs.length + webNotes.length > 0 && (
        <Section title="Apuntes" count={pdfs.length + webNotes.length} level={level}>
          <ul className={LIST}>
            {pdfs.map((pdf) => (
              <li key={pdf.id}>
                <PdfRow pdf={pdf} actions={pdfActions?.(pdf)} />
              </li>
            ))}
            {webNotes.map((post) => (
              <li key={post.slug}>
                <PostRow post={post} subjectId={subjectId} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {exercises.length + webExercises.length > 0 && (
        <Section title="Ejercicios resueltos" count={exercises.length + webExercises.length} level={level}>
          <ul className={LIST}>
            {exercises.map((pdf) => (
              <li key={pdf.id}>
                <PdfRow pdf={pdf} actions={pdfActions?.(pdf)} />
              </li>
            ))}
            {webExercises.map((post) => (
              <li key={post.slug}>
                <PostRow post={post} subjectId={subjectId} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {cheatsheets.length > 0 && (
        <Section title="Chuletas" count={cheatsheets.length} level={level}>
          <ul className={LIST}>
            {cheatsheets.map((cheatsheet) => (
              <li key={cheatsheet.id}>
                <CheatsheetRow cheatsheet={cheatsheet} actions={cheatsheetActions?.(cheatsheet)} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {quizzes.length > 0 && (
        <Section
          title="Cuestionarios"
          count={quizzes.length}
          level={level}
          extra={
            status && <Segmented label="Filtrar cuestionarios" value={filter} onChange={setFilter} options={PROGRESS_OPTIONS} />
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

      {tools.length > 0 && (
        <Section title="Herramientas" count={tools.length} level={level}>
          <ul className={LIST}>
            {tools.map((tool) => (
              <li key={tool.slug}>
                <ToolRow tool={tool} subjectId={subjectId} />
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  )
}
