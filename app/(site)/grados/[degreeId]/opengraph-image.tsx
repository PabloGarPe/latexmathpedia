import { getDegree, parseId } from "@/lib/api/server"
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image"
import { getSubjectTheme } from "@/lib/subject-theme"

export const alt = "Plan de estudios del grado en MathTexpedia"
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image({ params }: { params: Promise<{ degreeId: string }> }) {
  const id = parseId((await params).degreeId)
  return ogImage(async () => {
    const degree = id == null ? null : await getDegree(id)
    if (!degree || id == null) return null
    return {
      kind: "Grado",
      title: degree.name ?? "Grado",
      subtitle: [degree.university, degree.years ? `${degree.years} cursos` : null].filter(Boolean).join(" · "),
      hex: getSubjectTheme(id).hex,
    }
  })
}
