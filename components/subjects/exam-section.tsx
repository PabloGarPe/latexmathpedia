"use client"

import Link from "next/link"
import { GraduationCap, Plus } from "lucide-react"
import { PdfRow } from "@/components/subjects/unit-content"
import { Button } from "@/components/ui/button"
import type { DisplayPdf } from "@/lib/content/types"
import { countWithSolutions, formatAcademicYear, groupExams } from "@/lib/pdf-kind"

const LIST = "m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2"

// Los exámenes agrupados por curso académico (el más reciente primero) y convocatoria (#378). Cada fila lleva
// «Con solución» si la tiene. `headingLevel` es el nivel del título de cada curso (el de la sección más uno).
export function ExamGroups({
  exams,
  pdfActions,
  headingLevel = "h3",
}: {
  exams: DisplayPdf[]
  pdfActions?: (pdf: DisplayPdf) => React.ReactNode
  headingLevel?: "h3" | "h4"
}) {
  const YearHeading = headingLevel
  const SessionHeading = headingLevel === "h3" ? "h4" : "h5"
  return (
    <div className="space-y-6">
      {groupExams(exams).map((group) => (
        <section key={group.year ?? "sin-curso"} className="space-y-3" aria-label={group.year ? formatAcademicYear(group.year) : "Sin curso indicado"}>
          <YearHeading className="text-[15px] font-semibold">{group.year ? formatAcademicYear(group.year) : "Sin curso indicado"}</YearHeading>
          {group.sessions.map((session) => (
            <div key={session.session ?? "sin-convocatoria"} className="space-y-2">
              {session.session && <SessionHeading className="text-[13px] font-medium text-muted-foreground">{session.session}</SessionHeading>}
              <ul className={LIST}>
                {session.exams.map((exam) => (
                  <li key={exam.id}>
                    <PdfRow pdf={exam} omitSession actions={pdfActions?.(exam)} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ))}
    </div>
  )
}

// «Exámenes (N)» de la ficha de asignatura (#378). Sin exámenes no sale, salvo en modo edición, para poder
// añadir el primero. Enlaza a la página «Exámenes resueltos de {asignatura}», que es la que indexa Google.
export function ExamSection({
  exams,
  subjectId,
  pdfActions,
  onAdd,
}: {
  exams: DisplayPdf[]
  subjectId: number
  pdfActions?: (pdf: DisplayPdf) => React.ReactNode
  // Solo en modo edición: «Añadir examen».
  onAdd?: () => void
}) {
  if (exams.length === 0 && !onAdd) return null
  const withSolutions = countWithSolutions(exams)
  return (
    <section id="examenes" className="scroll-mt-20 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h2 className="text-lg font-semibold">Exámenes ({exams.length})</h2>
          {withSolutions > 0 && (
            <span className="text-[13px] text-muted-foreground">
              {withSolutions === exams.length ? "Todos con solución" : `${withSolutions} con solución`}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {exams.length > 0 && (
            <Button asChild size="sm" variant="outline">
              <Link href={`/asignaturas/${subjectId}/examenes`}>
                <GraduationCap className="h-4 w-4" />
                Exámenes resueltos
              </Link>
            </Button>
          )}
          {onAdd && (
            <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={onAdd}>
              <Plus className="h-4 w-4" />
              Añadir examen
            </Button>
          )}
        </div>
      </div>
      {exams.length > 0 ? (
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <ExamGroups exams={exams} pdfActions={pdfActions} />
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Esta asignatura todavía no tiene exámenes.</p>
      )}
    </section>
  )
}
