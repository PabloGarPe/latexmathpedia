import Link from "next/link"
import { Lightbulb } from "lucide-react"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

const MAX_IDEAS = 3

// Bajo la cabecera de un PDF (#698), en la ficha pública y en el visor: las ideas del blog de su mismo tema.
export function UnitIdeasStrip({ ideas, subjectId, className }: { ideas: { slug: string; question?: string; title: string }[]; subjectId?: number; className?: string }) {
  if (ideas.length === 0) return null
  const theme = getSubjectTheme(subjectId)
  return (
    <nav aria-label="La idea de este tema" className={cn("border", theme.tint, className)}>
      <ul className="m-0 list-none divide-y divide-current/10 p-0">
        {ideas.slice(0, MAX_IDEAS).map((idea) => (
          <li key={idea.slug}>
            <Link href={`/blog/${idea.slug}`} className="group flex min-h-10 items-center gap-2 px-4 py-1.5 text-[13.5px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:px-6">
              <Lightbulb className={cn("size-4 shrink-0", theme.text)} aria-hidden="true" />
              <span className={cn("shrink-0 font-semibold max-sm:sr-only", theme.text)}>La idea de este tema:</span>
              <span className="line-clamp-2 min-w-0 flex-1">{idea.question ?? idea.title}</span>
              <span className={cn("shrink-0 font-semibold group-hover:underline max-sm:sr-only", theme.text)}>Leer la idea</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
