import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { JsonLd } from "@/components/seo/json-ld"
import { findPublicPdf, parseId } from "@/lib/api/server"
import { pageMetadata } from "@/lib/seo"
import { breadcrumbJsonLd, learningResourceJsonLd } from "@/lib/seo/json-ld"
import PdfViewerPage from "./pdf-client"

type Props = { params: Promise<{ pdfId: string }> }

// Título genérico hasta que el backend tenga un detalle público del PDF
// (PabloGarPe/mathtexpedia-backend#158); entonces habrá también 404 real para ids inexistentes.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).pdfId)
  if (id == null) notFound()
  return pageMetadata({
    title: "Apuntes",
    description: "Apuntes universitarios en PDF de MathTexpedia, con valoraciones y comentarios de otros estudiantes.",
    path: `/apuntes/${id}`,
    generatedImage: true,
  })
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
