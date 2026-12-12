import { findPublicPdf, parseId } from "@/lib/api/server"
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image"
import { getSubjectTheme } from "@/lib/subject-theme"

export const alt = "Apuntes en PDF de MathTexpedia"
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image({ params }: { params: Promise<{ pdfId: string }> }) {
  const id = parseId((await params).pdfId)
  return ogImage(async () => {
    const pdf = id == null ? null : await findPublicPdf(id)
    // La página responde 200 con cualquier id numérico (#396): sin PDF en el listado, tarjeta genérica.
    if (!pdf) return { kind: "Apuntes", title: "Apuntes universitarios en PDF", subtitle: "Universidad de Oviedo" }
    // Los PDFs se llaman «Tema I», «Completos»…: lo que identifica los apuntes es la asignatura.
    const subjectName = pdf.subject?.name
    return {
      kind: "Apuntes",
      title: subjectName ?? pdf.name ?? "Apuntes",
      subtitle: [subjectName ? pdf.name : null, pdf.subjectUnit?.name].filter(Boolean).join(" · "),
      hex: getSubjectTheme(pdf.subject?.id).hex,
    }
  })
}
