import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { parseId } from "@/lib/api/server"
import { pageMetadata } from "@/lib/seo"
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
  })
}

export default async function Page({ params }: Props) {
  if (parseId((await params).pdfId) == null) notFound()
  return <PdfViewerPage />
}
