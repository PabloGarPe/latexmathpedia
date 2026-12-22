import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { UnitIdeasStrip } from "@/components/pdf-view/unit-ideas-strip"
import { getAllBlogPosts } from "@/lib/content/posts"
import { PdfAccess } from "@/components/pdf-view/pdf-access"
import { PdfLanding } from "@/components/pdf-view/pdf-landing"
import { JsonLd } from "@/components/seo/json-ld"
import { getPdf, parseId } from "@/lib/api/server"
import { toPlainText } from "@/lib/rich-text"
import { examMeta, kindOf, PDF_KIND_LABELS } from "@/lib/pdf-kind"
import { pageMetadata, truncateDescription } from "@/lib/seo"
import { breadcrumbJsonLd, learningResourceJsonLd } from "@/lib/seo/json-ld"

type Props = { params: Promise<{ pdfId: string }> }

async function loadPdf(raw: string) {
  const id = parseId(raw)
  if (id == null) return null
  const pdf = await getPdf(id)
  return pdf ? { id, pdf } : null
}

// Los PDFs se llaman «Tema 1», «Completos»…, así que el título lleva la asignatura. La descripción
// es el resumen (lo escribe un admin) o, sin él, una compuesta con datos estructurados: la
// descripción libre del PDF la escribe cualquiera y no se vuelca tal cual en el buscador.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await loadPdf((await params).pdfId)
  if (!found) notFound()
  const { id, pdf } = found
  const name = pdf.name ?? "Apuntes"
  const subjectName = pdf.subject?.name
  const unit = pdf.subjectUnit?.name
  const kind = kindOf(pdf)
  // Un examen añade el curso, la convocatoria y si lleva solución: es lo que se busca (#378).
  const exam = kind === "EXAM" ? examMeta(pdf, { year: true }) : ""
  const noun = { NOTES: "Apuntes en PDF", EXERCISES: "Ejercicios resueltos en PDF", EXAM: "Examen en PDF" }[kind]
  const description = pdf.summary
    ? toPlainText(pdf.summary)
    : `${noun}${subjectName ? ` de ${subjectName}` : ""}: ${name}${unit && unit !== name ? ` (${unit})` : ""}${exam ? `. ${exam}` : ""}. Léelo online en MathTexpedia, con valoraciones y comentarios de otros estudiantes de la UniOvi.`
  // Los apuntes llevan solo el nombre; los otros tipos lo dicen en el título para no confundirlos con ellos.
  const kindSuffix = { NOTES: "", EXERCISES: " (ejercicios resueltos)", EXAM: pdf.academicYear ? ` (examen ${pdf.academicYear})` : " (examen)" }[kind]
  return pageMetadata({
    title: subjectName ? `${subjectName} - ${name}${kindSuffix}` : `${kind === "NOTES" ? "Apuntes " : ""}${name}${kindSuffix}`,
    description: truncateDescription(description),
    path: `/apuntes/${id}`,
    generatedImage: true,
  })
}

export default async function Page({ params }: Props) {
  const found = await loadPdf((await params).pdfId)
  if (!found) notFound()
  const { id, pdf } = found
  const subject = pdf.subject
  const name = pdf.name ?? "Apuntes"
  const unitId = pdf.subjectUnit?.id
  const ideas = unitId != null ? getAllBlogPosts().filter((post) => post.kind === "idea" && post.units.includes(unitId)) : []

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Asignaturas", path: "/asignaturas" },
            ...(subject?.id != null && subject.name ? [{ name: subject.name, path: `/asignaturas/${subject.id}` }] : []),
            { name, path: `/apuntes/${id}` },
          ]),
          learningResourceJsonLd({
            id,
            name,
            description: pdf.summary ? toPlainText(pdf.summary) : pdf.description,
            subjectName: subject?.name,
            authors: pdf.authors?.map((author) => author.username).filter((username): username is string => !!username),
            dateModified: pdf.lastTimeEdited,
            free: pdf.accessLevel === "PUBLIC",
            // Clase de la vista previa en pdf-landing.tsx y del visor en pdf-client.tsx.
            viewerSelector: ".pdf-viewer",
            resourceType: PDF_KIND_LABELS[kindOf(pdf)].singular,
          }),
        ]}
      />
      <PdfAccess
        pdf={pdf}
        publicView={<PdfLanding id={id} pdf={pdf} ideas={<UnitIdeasStrip ideas={ideas} subjectId={subject?.id} className="overflow-hidden rounded-xl" />} />}
        ideas={<UnitIdeasStrip ideas={ideas} subjectId={subject?.id} className="shrink-0 border-x-0 border-b-0" />}
      />
    </>
  )
}
