import Link from "next/link"
import type { SubjectBlock } from "@/lib/apuntes"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`
const views = (count: number) => (count === 0 ? "sin vistas" : plural(count, "vista", "vistas"))

// Bloque de una asignatura en `/apuntes` (maqueta de #410): cabecera con el punto de color, el nombre
// y "Grado · curso · N apuntes · M tests"; debajo, una fila por tema con su etiqueta una sola vez y los
// títulos de sus apuntes como enlaces a la ficha, y al pie el enlace a la asignatura. De servidor: todos
// los enlaces van en el HTML.
export function SubjectBlockView({ block }: { block: SubjectBlock }) {
  const theme = getSubjectTheme(block.id)
  const meta = [
    block.placements.label ? (block.placements.more > 0 ? `${block.placements.label} +${block.placements.more}` : block.placements.label) : null,
    plural(block.pdfCount, "apunte", "apuntes"),
    block.quizCount > 0 ? plural(block.quizCount, "test", "tests") : null,
  ].filter(Boolean)

  return (
    <section aria-labelledby={`subject-${block.id}`} className="overflow-hidden rounded-xl border bg-card">
      <header className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-b px-4 py-3.5">
        <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", theme.accent)} />
        <h2 id={`subject-${block.id}`} className="min-w-0 flex-1 text-base font-semibold leading-snug">
          <Link href={`/asignaturas/${block.id}`} className="hover:underline">
            {block.name}
          </Link>
        </h2>
        <p className="basis-full pl-5 text-xs text-muted-foreground sm:basis-auto sm:shrink-0 sm:pl-0 sm:text-right">{meta.join(" · ")}</p>
      </header>

      <div className="py-1">
        {block.units.map((unit) => (
          <div key={unit.id ?? "general"} className="flex gap-3 border-b px-4 py-1.5 last:border-b-0">
            <h3 className="w-16 shrink-0 pt-1 text-xs font-medium wrap-anywhere text-muted-foreground">{unit.name}</h3>
            <ul className="min-w-0 flex-1">
              {unit.pdfs.map((pdf) => (
                <li key={pdf.id}>
                  <Link href={`/apuntes/${pdf.id}`} className="group flex items-baseline gap-3 py-[3px] text-sm">
                    <span className="min-w-0 flex-1 font-medium group-hover:underline">{pdf.title}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{views(pdf.viewCount)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <Link
        href={`/asignaturas/${block.id}`}
        className="block border-t px-4 py-2.5 text-[13px] font-medium text-foreground/80 hover:text-foreground"
      >
        {block.hiddenUnits > 0 ? `Ver los ${block.pdfCount} apuntes de la asignatura →` : "Ir a la asignatura →"}
      </Link>
    </section>
  )
}
