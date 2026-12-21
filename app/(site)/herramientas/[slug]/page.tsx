import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { PageContainer } from "@/components/page-shell"
import { JsonLd } from "@/components/seo/json-ld"
import { ToolExplanation } from "@/components/tools/tool-explanation"
import { ToolContextLine } from "@/components/tools/tool-context"
import { ToolLoader } from "@/components/tools/tool-loader"
import { ToolStudy, type StudyResource } from "@/components/tools/tool-study"
import { BreadcrumbLabel } from "@/contexts/breadcrumb-label-context"
import { getPublicQuizzes, getPublicSubjects, getSubjectPdfs, getToolUnits } from "@/lib/api/server"
import { pageMetadata } from "@/lib/seo"
import { breadcrumbJsonLd, webApplicationJsonLd } from "@/lib/seo/json-ld"
import { getTool, toolGroupLabel, toolHref, toolShortTitle, TOOL_CATEGORY_LABELS, TOOLS } from "@/lib/tools/registry"

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

// Renderizada por petición: los enlaces a apuntes y cuestionarios salen del backend (con la caché de
// `fetch`) y el resultado compartido (`?n=10&p=0,25`) llega ya calculado en el HTML.
export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const tool = getTool((await params).slug)
  if (!tool) notFound()
  // El canonical no lleva los parámetros del cálculo: todos son la misma página.
  return pageMetadata({ title: tool.title, description: tool.description, path: toolHref(tool.slug), generatedImage: true })
}

// Solo los parámetros que son texto (si un nombre se repite, el primero).
function firstValues(raw: Record<string, string | string[] | undefined>): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]))
}

export default async function Page({ params, searchParams }: Props) {
  const tool = getTool((await params).slug)
  if (!tool) notFound()

  // Los temas donde el admin la ha vinculado (#441); si el back falla o no hay ninguno, la ficha sigue como
  // antes: los primeros apuntes y cuestionarios de sus asignaturas.
  const toolUnits = await getToolUnits(tool.slug).catch(() => [])
  const unitIds = new Set(toolUnits.map((unit) => unit.subjectUnitId))
  const subjectIds = [...new Set([...tool.subjectIds, ...toolUnits.flatMap((unit) => (unit.subjectId != null ? [unit.subjectId] : []))])]

  const [subjects, quizzes, pdfsBySubject] = await Promise.all([
    getPublicSubjects().catch(() => []),
    getPublicQuizzes().catch(() => []),
    Promise.all(subjectIds.map((id) => getSubjectPdfs(id).catch(() => []))),
  ])
  const subjectNames = new Map(subjects.map((subject) => [subject.id, subject.name]))
  const linkedSubjects = subjectIds.filter((id) => subjectNames.has(id))
  const allPdfs = pdfsBySubject.flat().filter((pdf) => pdf.id != null)
  const subjectQuizzes = quizzes.filter((quiz) => quiz.subject?.id != null && subjectIds.includes(quiz.subject.id))
  // Lo de esos temas, si lo hay; si no, lo de las asignaturas (como siempre).
  const unitPdfs = allPdfs.filter((pdf) => pdf.subjectUnit?.id != null && unitIds.has(pdf.subjectUnit.id))
  const unitQuizzes = subjectQuizzes.filter((quiz) => quiz.subjectUnit?.id != null && unitIds.has(quiz.subjectUnit.id))
  const relatedPdfs = unitPdfs.length > 0 ? unitPdfs.slice(0, 6) : pdfsBySubject.flatMap((pdfs) => pdfs.slice(0, 4)).filter((pdf) => pdf.id != null)
  const relatedQuizzes = unitQuizzes.length > 0 ? unitQuizzes : subjectQuizzes.filter((quiz) => tool.subjectIds.includes(quiz.subject?.id ?? -1))
  const MAX = 6
  const units = toolUnits
    .flatMap((unit) =>
      unit.subjectUnitId != null && unit.subjectId != null && subjectNames.has(unit.subjectId)
        ? [{ href: `/asignaturas/${unit.subjectId}?unit=${unit.subjectUnitId}`, label: unit.name ?? "Tema", subject: String(subjectNames.get(unit.subjectId)), subjectId: unit.subjectId }]
        : [],
    )
    .slice(0, MAX)
  const pdfs: StudyResource[] = relatedPdfs.slice(0, MAX).map((pdf) => ({
    href: `/apuntes/${pdf.id}`,
    title: pdf.name ?? "Apuntes",
    subject: pdf.subject?.name ?? undefined,
    subjectId: pdf.subject?.id ?? undefined,
  }))
  const quizRows: StudyResource[] = relatedQuizzes.slice(0, MAX).map((quiz) => ({
    href: `/cuestionarios/${quiz.id}`,
    title: quiz.name ?? "Cuestionario",
    subject: quiz.subject?.name ?? undefined,
    subjectId: quiz.subject?.id ?? undefined,
  }))
  const names = linkedSubjects.map((id) => String(subjectNames.get(id)))
  // Las demás de la misma área, primero las de su sección, hasta 6 y con enlace al área en el catálogo.
  const sameArea = TOOLS.filter((other) => other.category === tool.category)
  const moreTools = {
    tools: sameArea
      .filter((other) => other.slug !== tool.slug)
      .sort((a, b) => Number(b.group === tool.group) - Number(a.group === tool.group))
      .slice(0, MAX)
      .map((other) => ({ slug: other.slug, title: toolShortTitle(other.title), summary: other.summary, href: toolHref(other.slug), subjectId: other.subjectIds[0] })),
    label: TOOL_CATEGORY_LABELS[tool.category],
    total: sameArea.length,
    href: `/herramientas#area-${tool.category}`,
  }

  return (
    <PageContainer className="space-y-10">
      <BreadcrumbLabel label={tool.title} />
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Herramientas", path: "/herramientas" },
            { name: tool.title, path: toolHref(tool.slug) },
          ]),
          webApplicationJsonLd({ slug: tool.slug, title: tool.title, description: tool.description, subjectNames: names, dateModified: tool.updated }),
        ]}
      />

      <header className="space-y-2">
        <ToolContextLine category={tool.category} group={toolGroupLabel(tool.group)} subjects={linkedSubjects.map((id) => ({ id, name: String(subjectNames.get(id)) }))} />
        <h1 className="text-2xl font-bold">{tool.title}</h1>
        <p className="max-w-prose text-sm text-muted-foreground">{tool.summary}</p>
      </header>

      <ToolLoader slug={tool.slug} initial={firstValues(await searchParams)} />

      <ToolExplanation sections={tool.sections} />

      <ToolStudy units={units} pdfs={pdfs} quizzes={quizRows} moreTools={moreTools} />
    </PageContainer>
  )
}
