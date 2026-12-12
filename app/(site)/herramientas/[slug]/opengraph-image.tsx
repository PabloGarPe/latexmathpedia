import { getSubjectTheme } from "@/lib/subject-theme"
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image"
import { getTool } from "@/lib/tools/registry"

export const alt = "Herramienta interactiva de MathTexpedia"
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug
  return ogImage(async () => {
    const tool = getTool(slug)
    if (!tool) return null
    return {
      kind: "Herramienta",
      title: tool.title,
      subtitle: "Gratis, en tu navegador y sin cuenta",
      hex: getSubjectTheme(tool.subjectIds[0] ?? 0).hex,
    }
  })
}
