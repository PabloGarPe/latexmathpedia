import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { PdfAccess } from "@/components/pdf-view/pdf-access"
import { PdfLanding } from "@/components/pdf-view/pdf-landing"
import { JsonLd } from "@/components/seo/json-ld"
import { getPdf, parseId } from "@/lib/api/server"
import { toPlainText } from "@/lib/rich-text"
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
  const description = pdf.summary
    ? toPlainText(pdf.summary)
    : `Apuntes en PDF${subjectName ? ` de ${subjectName}` : ""}: ${name}${unit && unit !== name ? ` (${unit})` : ""}. Léelos online en MathTexpedia, con valoraciones y comentarios de otros estudiantes de la UniOvi.`
  return pageMetadata({
    title: subjectName ? `${subjectName} - ${name}` : `Apuntes ${name}`,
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
          }),
        ]}
      />
      <PdfAccess pdf={pdf} publicView={<PdfLanding id={id} pdf={pdf} />} />
    </>
  )
}
