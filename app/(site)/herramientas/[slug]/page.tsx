import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { PageContainer } from "@/components/page-shell"
import { RelatedContent } from "@/components/related-content"
import { RichText } from "@/components/rich-text/rich-text"
import { JsonLd } from "@/components/seo/json-ld"
import { ToolLoader } from "@/components/tools/tool-loader"
import { BreadcrumbLabel } from "@/contexts/breadcrumb-label-context"
import { getPublicQuizzes, getPublicSubjects, getSubjectPdfs } from "@/lib/api/server"
import { pageMetadata } from "@/lib/seo"
import { breadcrumbJsonLd, webApplicationJsonLd } from "@/lib/seo/json-ld"
import { getTool, toolHref, TOOLS } from "@/lib/tools/registry"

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

  const [subjects, quizzes, pdfsBySubject] = await Promise.all([
    getPublicSubjects().catch(() => []),
    getPublicQuizzes().catch(() => []),
    Promise.all(tool.subjectIds.map((id) => getSubjectPdfs(id).catch(() => []))),
  ])
  const subjectNames = new Map(subjects.map((subject) => [subject.id, subject.name]))
  const linkedSubjects = tool.subjectIds.filter((id) => subjectNames.has(id))
  const names = linkedSubjects.map((id) => String(subjectNames.get(id)))
  // Las de la misma asignatura; las utilidades generales (sin asignatura) se enlazan entre sí.
  const otherTools = TOOLS.filter(
    (other) =>
      other.slug !== tool.slug && (tool.subjectIds.length === 0 ? other.subjectIds.length === 0 : other.subjectIds.some((id) => tool.subjectIds.includes(id))),
  )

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
        <h1 className="text-2xl font-bold">{tool.title}</h1>
        <p className="max-w-prose text-sm text-muted-foreground">{tool.summary} Funciona en tu navegador, sin cuenta: tus datos no salen de tu dispositivo.</p>
      </header>

      <ToolLoader slug={tool.slug} initial={firstValues(await searchParams)} />

      <article className="max-w-prose space-y-8">
        {tool.sections.map((section) => (
          <section key={section.title} className="space-y-2">
            <h2 className="text-lg font-semibold">{section.title}</h2>
            <RichText content={section.body} variant="full" className="text-sm leading-relaxed [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_.katex-display]:py-1" />
          </section>
        ))}
      </article>

      <RelatedContent
        title="Relacionado"
        groups={[
          {
            title: "Asignaturas",
            links: linkedSubjects.map((id) => ({ href: `/asignaturas/${id}`, label: String(subjectNames.get(id)) })),
          },
          {
            title: "Apuntes",
            links: pdfsBySubject.flatMap((pdfs) => pdfs.slice(0, 4)).filter((pdf) => pdf.id != null).map((pdf) => ({
              href: `/apuntes/${pdf.id}`,
              label: pdf.name ?? "Apuntes",
              hint: pdf.subject?.name ?? undefined,
            })),
          },
          {
            title: "Cuestionarios",
            links: quizzes
              .filter((quiz) => quiz.subject?.id != null && tool.subjectIds.includes(quiz.subject.id))
              .slice(0, 6)
              .map((quiz) => ({ href: `/cuestionarios/${quiz.id}`, label: quiz.name ?? "Cuestionario", hint: quiz.subject?.name ?? undefined })),
          },
          { title: "Otras herramientas", links: otherTools.map((other) => ({ href: toolHref(other.slug), label: other.title })) },
        ]}
      />
    </PageContainer>
  )
}
