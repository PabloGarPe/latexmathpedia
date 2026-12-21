import { BookOpen, FileText, GraduationCap, ListChecks, Newspaper, PencilRuler, ScrollText, Wrench, type LucideIcon } from "lucide-react"
import { useAuth } from "@/contexts/auth-context"
import type { SearchKind, SearchResult } from "@/lib/search"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

export const SEARCH_KIND_ICONS: Record<SearchKind, LucideIcon> = {
  subject: BookOpen,
  pdf: FileText,
  exercises: PencilRuler,
  exam: GraduationCap,
  cheatsheet: ScrollText,
  quiz: ListChecks,
  tool: Wrench,
  blog: Newspaper,
}

// Título con los tramos coincidentes en negrita.
export function Highlight({ text, ranges }: { text: string; ranges: [number, number][] }) {
  const parts: React.ReactNode[] = []
  let cursor = 0
  ranges.forEach(([start, end], index) => {
    if (start < cursor) return
    if (start > cursor) parts.push(text.slice(cursor, start))
    parts.push(
      <mark key={index} className="rounded-sm bg-transparent font-semibold text-foreground underline decoration-primary/40 underline-offset-2">
        {text.slice(start, end)}
      </mark>,
    )
    cursor = end
  })
  parts.push(text.slice(cursor))
  return <>{parts}</>
}

// Contenido de una fila de resultado (icono con el color de la asignatura, título y contexto).
// El contenedor (item de la paleta o enlace) lo pone quien la usa.
// Si el resultado ha entrado por una palabra clave, al admin (y solo a él) se le dice cuál, para revisar
// qué tiene puesto. En una herramienta no: las suyas están en el código.
export function SearchResultRow({ result }: { result: SearchResult }) {
  const { isAdmin } = useAuth()
  const Icon = SEARCH_KIND_ICONS[result.kind]
  const theme = result.subjectId != null ? getSubjectTheme(result.subjectId) : null
  return (
    <>
      <span
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-lg",
          theme ? theme.chip : "bg-muted text-muted-foreground",
        )}
      >
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm text-foreground/90">
          <Highlight text={result.title} ranges={result.ranges} />
        </span>
        {result.context && (
          <span className="block truncate text-xs text-muted-foreground">{result.context}</span>
        )}
        {isAdmin && result.kind !== "tool" && result.viaKeywords.length > 0 && (
          <span className="block truncate text-xs text-muted-foreground/80">
            por palabra clave: {result.viaKeywords.join(", ")}
          </span>
        )}
      </span>
    </>
  )
}
