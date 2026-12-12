import Link from "next/link"
import { ArrowRight, Wrench } from "lucide-react"
import { toolHref, type ToolMeta } from "@/lib/tools/registry"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

// Tarjeta de una herramienta (catálogo, ficha de asignatura, «Relacionado»). Componente de servidor.
export function ToolCard({ tool, subjectId, className }: { tool: Pick<ToolMeta, "slug" | "title" | "summary" | "subjectIds">; subjectId?: number; className?: string }) {
  const theme = getSubjectTheme(subjectId ?? tool.subjectIds[0] ?? 0)
  return (
    <Link
      href={toolHref(tool.slug)}
      className={cn("group flex h-full flex-col gap-2 rounded-xl border bg-card p-4 transition-colors hover:border-foreground/30", className)}
    >
      <span className={cn("grid size-9 place-items-center rounded-lg", theme.chip)}>
        <Wrench className="size-4" aria-hidden="true" />
      </span>
      <span className="font-semibold leading-snug">{tool.title}</span>
      <span className="text-sm text-muted-foreground">{tool.summary}</span>
      <span className="mt-auto inline-flex items-center gap-1 pt-1 text-sm font-medium text-primary">
        Abrir <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </span>
    </Link>
  )
}
