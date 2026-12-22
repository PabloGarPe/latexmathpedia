import { COVERS } from "@/lib/content/covers"
import { getSubjectTheme, subjectAbbreviation } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

// Portada de una idea (#696): su dibujo sobre el color de la asignatura o, si aún no tiene, la abreviatura. Es
// decorativa y va en el servidor (los trazos no viajan en el JavaScript). Ocupa todo su hueco.
export function BlogCover({ slug, subject, subjectId }: { slug: string; subject?: string; subjectId?: number }) {
  const cover = COVERS[slug]
  const hex = subjectId != null ? getSubjectTheme(subjectId).hex : "var(--muted-foreground)"
  return (
    <span aria-hidden="true" className="grid size-full place-items-center overflow-hidden bg-(--paper)" style={{ "--paper": `color-mix(in srgb, ${hex} 8%, var(--card))` } as React.CSSProperties}>
      {cover ? (
        <svg viewBox="0 0 320 150" className="block size-full" fill="none" strokeLinecap="round" strokeLinejoin="round">
          {cover.soft && <path d={cover.soft} className="fill-zinc-400/25 stroke-zinc-400 dark:stroke-zinc-500" strokeWidth={1.5} />}
          {cover.line && <path d={cover.line} className="stroke-zinc-300 dark:stroke-zinc-600" strokeWidth={2} />}
          {cover.bluefill && <path d={cover.bluefill} className="fill-blue-600/16 dark:fill-blue-400/16" />}
          {cover.orangefill && <path d={cover.orangefill} className="fill-orange-600/16 dark:fill-orange-400/16" />}
          {cover.blue && <path d={cover.blue} className="stroke-blue-600 dark:stroke-blue-400" strokeWidth={2.6} />}
          {cover.orange && <path d={cover.orange} className="stroke-orange-600 dark:stroke-orange-400" strokeWidth={2.6} />}
          {cover.dots && <path d={cover.dots} className="fill-orange-600 stroke-(--paper) dark:fill-orange-400" strokeWidth={2} />}
        </svg>
      ) : (
        <span className={cn("text-2xl font-bold tracking-wide opacity-55 sm:text-3xl", subjectId != null ? getSubjectTheme(subjectId).text : "text-muted-foreground")}>
          {subject ? subjectAbbreviation(subject) : "Σ"}
        </span>
      )}
    </span>
  )
}
