import { formatDegree } from "@/lib/degrees"
import { getSubject, parseId } from "@/lib/api/server"
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image"
import { getSubjectTheme } from "@/lib/subject-theme"

export const alt = "Exámenes resueltos de la asignatura en MathTexpedia"
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image({ params }: { params: Promise<{ subjectId: string }> }) {
  const id = parseId((await params).subjectId)
  return ogImage(async () => {
    const subject = id == null ? null : await getSubject(id)
    if (!subject || id == null) return null
    const placement = subject.placements?.[0]
    return {
      kind: "Exámenes resueltos",
      title: subject.name ?? "Asignatura",
      subtitle: placement ? formatDegree({ name: placement.degreeName, university: placement.university }) : undefined,
      hex: getSubjectTheme(id).hex,
    }
  })
}
