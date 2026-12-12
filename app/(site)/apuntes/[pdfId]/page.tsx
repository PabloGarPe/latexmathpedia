import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { JsonLd } from "@/components/seo/json-ld"
import { findPublicPdf, parseId } from "@/lib/api/server"
import { pageMetadata, truncateDescription } from "@/lib/seo"
import { breadcrumbJsonLd, learningResourceJsonLd } from "@/lib/seo/json-ld"
import PdfViewerPage from "./pdf-client"

type Props = { params: Promise<{ pdfId: string }> }

// Título y descripción a partir del listado público (ver `findPublicPdf`); si el backend falla o el
// PDF no sale, quedan los genéricos. Cuando exista el detalle público (backend#158) habrá además
// 404 real para ids inexistentes. Los PDFs se llaman «Tema 1», «Completos»…, así que el título
// lleva la asignatura. La descripción se compone con datos estructurados: el texto libre del PDF
// lo escribe cualquiera y no se vuelca tal cual en el buscador.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).pdfId)
  if (id == null) notFound()
  const pdf = await findPublicPdf(id).catch(() => null)
  const subjectName = pdf?.subject?.name
  const title = pdf?.name ? (subjectName ? `${subjectName} - ${pdf.name}` : `Apuntes ${pdf.name}`) : "Apuntes"
  const unit = pdf?.subjectUnit?.name
  const description =
    pdf?.name && subjectName
      ? truncateDescription(
          `Apuntes en PDF de ${subjectName}${unit && unit !== pdf.name ? `: ${pdf.name} (${unit})` : `: ${pdf.name}`}. Léelos online en MathTexpedia, con valoraciones y comentarios de otros estudiantes de la UniOvi.`,
        )
      : "Apuntes universitarios en PDF de MathTexpedia, con valoraciones y comentarios de otros estudiantes."
  return pageMetadata({ title, description, path: `/apuntes/${id}`, generatedImage: true })
}

// Datos estructurados a partir del listado público (ver `findPublicPdf`). Si el backend falla o el
// PDF no está, la página sale sin ellos: son un extra, no deciden si la página existe.
async function structuredData(id: number) {
  const pdf = await findPublicPdf(id).catch(() => null)
  if (!pdf) return null
  const subject = pdf.subject
  const name = pdf.name ?? "Apuntes"
  return [
    breadcrumbJsonLd([
      { name: "Asignaturas", path: "/asignaturas" },
      ...(subject?.id != null && subject.name ? [{ name: subject.name, path: `/asignaturas/${subject.id}` }] : []),
      { name, path: `/apuntes/${id}` },
    ]),
    learningResourceJsonLd({
      id,
      name,
      description: pdf.description,
      subjectName: subject?.name,
      authors: pdf.authors?.map((author) => author.username).filter((username): username is string => !!username),
      dateModified: pdf.lastTimeEdited,
      // Clase del visor en pdf-client.tsx: la parte que exige cuenta.
      viewerSelector: ".pdf-viewer",
    }),
  ]
}

export default async function Page({ params }: Props) {
  const id = parseId((await params).pdfId)
  if (id == null) notFound()
  const data = await structuredData(id)
  return (
    <>
      {data && <JsonLd data={data} />}
      <PdfViewerPage />
    </>
  )
}
