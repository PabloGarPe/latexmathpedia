import { getCheatsheet, parseId } from "@/lib/api/server"
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image"
import { getSubjectTheme } from "@/lib/subject-theme"

export const alt = "Chuleta de la asignatura en MathTexpedia"
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image({ params }: { params: Promise<{ cheatsheetId: string }> }) {
  const id = parseId((await params).cheatsheetId)
  return ogImage(async () => {
    const cheatsheet = id == null ? null : await getCheatsheet(id)
    if (!cheatsheet) return null
    return {
      kind: "Chuleta",
      title: cheatsheet.title ?? "Chuleta",
      subtitle: [cheatsheet.subject?.name, cheatsheet.subjectUnit?.name].filter(Boolean).join(" · ") || undefined,
      hex: getSubjectTheme(cheatsheet.subject?.id).hex,
    }
  })
}
