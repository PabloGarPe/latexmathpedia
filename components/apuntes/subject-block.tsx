import Link from "next/link"
import { ArrowRight, BookOpen } from "lucide-react"
import ContentCard from "@/components/content-card"
import type { SubjectBlock } from "@/lib/apuntes"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

const GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

// Bloque de una asignatura en `/apuntes`: cabecera con su color y recuentos, y sus apuntes agrupados
// por tema (la etiqueta del tema sale una vez). De servidor: los enlaces a las fichas van en el HTML.
export function SubjectBlockView({ block }: { block: SubjectBlock }) {
  const theme = getSubjectTheme(block.id)
  const meta = [
    block.placements.label
      ? block.placements.more > 0
        ? `${block.placements.label} y ${block.placements.more} más`
        : block.placements.label
      : null,
    plural(block.pdfCount, "apunte", "apuntes"),
    plural(block.quizCount, "test", "tests"),
  ].filter(Boolean)

  return (
    <section aria-labelledby={`subject-${block.id}`} className="overflow-hidden rounded-xl border bg-card/40">
      <header className={cn("flex items-center gap-3 bg-linear-to-r px-4 py-3 sm:px-5", theme.gradient)}>
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl shadow-sm", theme.tile)}>
          <BookOpen className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 id={`subject-${block.id}`} className="text-lg font-semibold leading-snug">
            <Link href={`/asignaturas/${block.id}`} className="hover:underline">
              {block.name}
            </Link>
          </h2>
          <p className="text-xs text-muted-foreground">{meta.join(" · ")}</p>
        </div>
      </header>

      <div className="space-y-6 p-4 sm:p-5">
        {block.units.map((unit) => (
          <div key={unit.id ?? "general"} className="space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <span className={cn("rounded-full px-2.5 py-0.5 text-xs", theme.chip)}>{unit.name}</span>
              <span className="text-xs font-normal text-muted-foreground">{plural(unit.pdfs.length, "apunte", "apuntes")}</span>
            </h3>
            <div className={GRID}>
              {unit.pdfs.map((pdf) => (
                <ContentCard key={pdf.id} item={{ kind: "pdf", data: pdf }} />
              ))}
            </div>
          </div>
        ))}

        {block.hiddenUnits > 0 && (
          <Link
            href={`/asignaturas/${block.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground/80 hover:text-foreground"
          >
            Ver los {block.pdfCount} apuntes de la asignatura
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        )}
      </div>
    </section>
  )
}
