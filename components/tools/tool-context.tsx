import Link from "next/link"
import { Lock, Wrench } from "lucide-react"
import { getSubjectTheme } from "@/lib/subject-theme"
import { TOOL_CATEGORY_LABELS, type ToolCategory } from "@/lib/tools/registry"
import { cn } from "@/lib/utils"

// Línea de contexto sobre el `<h1>` de una herramienta (#476): de qué área y sección y de qué asignaturas es, y que
// funciona en el navegador sin cuenta (frase que antes iba pegada al párrafo). Enlaces reales, en el HTML.
export function ToolContextLine({ category, group, subjects }: { category: ToolCategory; group: string; subjects: { id: number; name: string }[] }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[12.5px] text-muted-foreground">
      <Link href={`/herramientas#area-${category}`} className="inline-flex items-center gap-1.5 font-medium text-foreground hover:underline">
        <Wrench className="size-3.5" aria-hidden="true" />
        {TOOL_CATEGORY_LABELS[category]} · {group}
      </Link>
      {subjects.map((subject) => {
        const theme = getSubjectTheme(subject.id)
        return (
          <Link key={subject.id} href={`/asignaturas/${subject.id}`} className={cn("inline-flex items-center gap-1.5 hover:underline", theme.text)}>
            <span aria-hidden="true" className={cn("size-[7px] rounded-full", theme.accent)} />
            {subject.name}
          </Link>
        )
      })}
      <span className="inline-flex items-center gap-1.5">
        <Lock className="size-3.5" aria-hidden="true" />
        En tu navegador, sin cuenta
      </span>
    </p>
  )
}
