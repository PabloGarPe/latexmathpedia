import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { PageContainer } from "@/components/page-shell"
import { JsonLd } from "@/components/seo/json-ld"
import { ExamGroups } from "@/components/subjects/exam-section"
import { Button } from "@/components/ui/button"
import { getSubject, getSubjectPdfs, parseId, type PublicSubject } from "@/lib/api/server"
import { toDisplayPdf } from "@/lib/content/types"
import { formatDegree } from "@/lib/degrees"
import { countWithSolutions, groupExams } from "@/lib/pdf-kind"
import { pageMetadata, truncateDescription } from "@/lib/seo"
import { breadcrumbJsonLd, examCollectionJsonLd } from "@/lib/seo/json-ld"

// «Exámenes resueltos de {Asignatura}» (#378): una búsqueda muy habitual, con página propia. Es pública y, como
// el resto de las fichas, el servidor la pinta con los exámenes ya dentro. Sin exámenes es un 404: una página
// vacía no aporta nada al índice.
export const dynamic = "force-dynamic"

type Props = { params: Promise<{ subjectId: string }> }

async function load(rawId: string) {
  const id = parseId(rawId)
  if (id == null) return null
  const subject = await getSubject(id)
  if (!subject) return null
  const exams = await getSubjectPdfs(id, "EXAM")
  return exams.length > 0 ? { id, subject, exams } : null
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

// Cursos de los exámenes, del más antiguo al más reciente: «de 2021-2022 a 2024-2025».
function yearsRange(years: string[]) {
  const sorted = [...new Set(years)].sort()
  if (sorted.length === 0) return ""
  return sorted.length === 1 ? `del curso ${sorted[0]}` : `de los cursos ${sorted[0]} a ${sorted.at(-1)}`
}

function degreeOf(subject: PublicSubject) {
  const placement = subject.placements?.[0]
  return placement ? formatDegree({ name: placement.degreeName, university: placement.university }) : ""
}

function describe(subject: PublicSubject, exams: { academicYear?: string | null; hasSolutions?: boolean | null }[]) {
  const name = subject.name ?? "la asignatura"
  const degree = degreeOf(subject)
  const solutions = countWithSolutions(exams)
  const years = yearsRange(exams.flatMap((exam) => (exam.academicYear ? [exam.academicYear] : [])))
  return [
    `${plural(exams.length, "examen", "exámenes")} de ${name}${degree ? ` (${degree})` : ""}`,
    years && ` ${years}`,
    solutions > 0 ? `, ${solutions === exams.length ? "todos con solución" : `${solutions} con solución`}` : "",
    ". Cada ficha es pública y con una cuenta gratuita se leen enteros.",
  ].join("")
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await load((await params).subjectId)
  if (!found) notFound()
  const { id, subject, exams } = found
  return pageMetadata({
    title: `Exámenes resueltos de ${subject.name ?? "la asignatura"}`,
    description: truncateDescription(describe(subject, exams)),
    path: `/asignaturas/${id}/examenes`,
    generatedImage: true,
  })
}

export default async function Page({ params }: Props) {
  const found = await load((await params).subjectId)
  if (!found) notFound()
  const { id, subject, exams } = found
  const name = subject.name ?? "la asignatura"
  const displayExams = exams.map((exam, index) => toDisplayPdf(exam, index))
  const solutions = countWithSolutions(exams)
  const groups = groupExams(exams)
  const years = groups.flatMap((group) => (group.year ? [group.year] : []))
  const degree = degreeOf(subject)

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Asignaturas", path: "/asignaturas" },
            { name, path: `/asignaturas/${id}` },
            { name: "Exámenes resueltos", path: `/asignaturas/${id}/examenes` },
          ]),
          examCollectionJsonLd({
            subjectId: id,
            subjectName: name,
            name: `Exámenes resueltos de ${name}`,
            description: describe(subject, exams),
            exams: displayExams.map((exam) => ({ id: exam.id, name: exam.title })),
          }),
        ]}
      />
      <PageContainer className="space-y-6">
        <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit">
          <Link href={`/asignaturas/${id}`}>
            <ArrowLeft className="h-4 w-4" />
            {name}
          </Link>
        </Button>

        <header className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Exámenes resueltos de {name}</h1>
          <p className="max-w-prose text-muted-foreground">
            {`Recopilación de ${plural(exams.length, "examen", "exámenes")} de ${name}${degree ? ` del ${degree}` : ""}`}
            {years.length > 0 ? `, ${yearsRange(years)}` : ""}
            {". "}
            {solutions > 0
              ? `${solutions === exams.length ? "Todos llevan" : `${plural(solutions, "lleva", "llevan")}`} su solución, marcada con «Con solución». `
              : "Aún no llevan solución. "}
            La ficha de cada examen es pública; con una cuenta gratuita lo lees entero, lo valoras y comentas dudas con otros estudiantes.
          </p>
        </header>

        <ExamGroups exams={displayExams} />

        <p className="text-sm text-muted-foreground">
          Para preparar el examen también tienes los{" "}
          <Link href={`/asignaturas/${id}`} className="font-medium text-foreground underline underline-offset-2">
            apuntes y cuestionarios de {name}
          </Link>
          .
        </p>
      </PageContainer>
    </>
  )
}
