import Link from "next/link"
import { ContentRow } from "@/components/content-row"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

// «Para estudiarlo» (#476): lo que hay en la web para entender y practicar lo que calcula la herramienta.
// Sustituye a `RelatedContent` en esta página. Enlaces reales en el HTML del servidor; un grupo vacío no
// sale y, si lo están todos, tampoco la sección. Los temas son píldoras (un tema no tiene hojita).

export type StudyUnit = { href: string; label: string; subject: string; subjectId: number }
export type StudyResource = { href: string; title: string; subject?: string; subjectId?: number }
export type StudyTool = { slug: string; title: string; summary: string; href: string; subjectId?: number }

const GRID = "grid list-none grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3"

function SubjectMeta({ name, subjectId }: { name?: string; subjectId?: number }) {
  if (!name) return null
  return <span className={getSubjectTheme(subjectId).text}>{name}</span>
}

function Group({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </div>
  )
}

export function ToolStudy({
  units,
  pdfs,
  quizzes,
  moreTools,
}: {
  units: StudyUnit[]
  pdfs: StudyResource[]
  quizzes: StudyResource[]
  // Las demás herramientas de la misma área (ya cortadas a 6), el nombre del área y cuántas tiene en total.
  moreTools: { tools: StudyTool[]; label: string; total: number; href: string }
}) {
  const empty = units.length === 0 && pdfs.length === 0 && quizzes.length === 0 && moreTools.tools.length === 0
  if (empty) return null

  return (
    <section aria-labelledby="tool-study" className="space-y-5">
      <h2 id="tool-study" className="text-lg font-semibold">
        Para estudiarlo
      </h2>

      {units.length > 0 && (
        <Group title="Temas donde se usa">
          <ul className="flex list-none flex-wrap gap-2">
            {units.map((unit) => (
              <li key={unit.href}>
                <Link
                  href={unit.href}
                  className="inline-flex h-[34px] items-center gap-2 rounded-full border bg-card px-3.5 text-[13px] font-medium hover:border-foreground/30"
                >
                  <span aria-hidden="true" className={cn("size-[7px] shrink-0 rounded-full", getSubjectTheme(unit.subjectId).accent)} />
                  {unit.label}
                  <span className="font-normal text-muted-foreground">· {unit.subject}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Group>
      )}

      {pdfs.length > 0 && (
        <Group title="Apuntes">
          <ul className={GRID}>
            {pdfs.map((pdf) => (
              <li key={pdf.href}>
                <ContentRow href={pdf.href} kind="pdf" title={pdf.title} subjectId={pdf.subjectId} meta={<SubjectMeta name={pdf.subject} subjectId={pdf.subjectId} />} />
              </li>
            ))}
          </ul>
        </Group>
      )}

      {quizzes.length > 0 && (
        <Group title="Cuestionarios">
          <ul className={GRID}>
            {quizzes.map((quiz) => (
              <li key={quiz.href}>
                <ContentRow href={quiz.href} kind="quiz" title={quiz.title} subjectId={quiz.subjectId} meta={<SubjectMeta name={quiz.subject} subjectId={quiz.subjectId} />} />
              </li>
            ))}
          </ul>
        </Group>
      )}

      {moreTools.tools.length > 0 && (
        <Group
          title={`Más de ${moreTools.label}`}
          action={
            moreTools.total > moreTools.tools.length ? (
              <Link href={moreTools.href} className="text-sm font-medium text-primary hover:underline">
                Ver las {moreTools.total} →
              </Link>
            ) : undefined
          }
        >
          <ul className={GRID}>
            {moreTools.tools.map((tool) => (
              <li key={tool.slug}>
                <ContentRow href={tool.href} kind="tool" title={tool.title} subjectId={tool.subjectId} meta={tool.summary} />
              </li>
            ))}
          </ul>
        </Group>
      )}
    </section>
  )
}
