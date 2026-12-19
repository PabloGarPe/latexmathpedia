import Link from "next/link"
import { ScrollText } from "lucide-react"
import { ChuletaSections } from "@/components/cheatsheets/cheatsheet-sections"
import { PrintButton } from "@/components/cheatsheets/print-button"
import type { CheatsheetDto } from "@/lib/api/cheatsheets"
import { countBlocks, sectionAnchor, type SectionDto } from "@/lib/cheatsheet"
import { subjectHref } from "@/lib/routes"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

// Cabecera común de la ficha pública y de la chuleta entera: asignatura y tema, título y datos.
export function CheatsheetHeader({ cheatsheet, children }: { cheatsheet: CheatsheetDto; children?: React.ReactNode }) {
  const subjectId = cheatsheet.subject?.id
  const unit = cheatsheet.subjectUnit
  return (
    <header className="space-y-1.5">
      {cheatsheet.subject?.name && subjectId != null && (
        <p className={cn("text-[13px] font-medium", getSubjectTheme(subjectId).text)}>
          <Link href={subjectHref(subjectId)} className="hover:underline">
            {cheatsheet.subject.name}
          </Link>
          {unit?.name && unit.id != null && (
            <>
              {" · "}
              <Link href={subjectHref(subjectId, unit.id)} className="hover:underline">
                {unit.name}
              </Link>
            </>
          )}
        </p>
      )}
      <h1 className="text-2xl font-bold tracking-tight">{cheatsheet.title}</h1>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <ScrollText className="h-3.5 w-3.5" aria-hidden="true" />
          Chuleta
        </span>
        {cheatsheet.sectionCount != null && cheatsheet.sectionCount > 0 && <span>· {plural(cheatsheet.sectionCount, "sección", "secciones")}</span>}
        {cheatsheet.sections && <span>· {plural(countBlocks(cheatsheet.sections), "bloque", "bloques")}</span>}
        {children}
      </div>
      {cheatsheet.description && <p className="max-w-prose pt-1 text-muted-foreground">{cheatsheet.description}</p>}
    </header>
  )
}

// Índice lateral: los títulos de las secciones, enlazados a su ancla. Solo en pantallas anchas (en móvil la
// chuleta ya es una columna) y fuera de la impresión.
export function CheatsheetIndex({ titles, className }: { titles: readonly string[]; className?: string }) {
  if (titles.length === 0) return null
  return (
    <nav aria-label="Índice de la chuleta" className={cn("print:hidden", className)}>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Contenido</p>
      <ol className="space-y-0.5 border-l text-sm">
        {titles.map((title, index) => (
          <li key={index}>
            <a href={`#${sectionAnchor(index)}`} className="-ml-px block border-l border-transparent py-1 pl-3 pr-2 leading-snug text-muted-foreground transition-colors hover:border-foreground hover:text-foreground">
              {title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

// La chuleta entera: cabecera, índice lateral fijo y las secciones. `cheatsheet-print` es el marcador que usa el
// `@media print` de globals.css para esconder el menú, la cabecera y el pie del sitio.
export function CheatsheetView({ cheatsheet, sections }: { cheatsheet: CheatsheetDto; sections: readonly SectionDto[] }) {
  return (
    <article className="cheatsheet-print mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <CheatsheetHeader cheatsheet={cheatsheet}>
        <span className="print:hidden">·</span>
        <PrintButton />
      </CheatsheetHeader>
      <div className="@container/page grid items-start gap-8 lg:grid-cols-[13rem_minmax(0,1fr)] print:block">
        <CheatsheetIndex titles={sections.map((section) => section.title)} className="sticky top-20 hidden max-h-[calc(100svh-6rem)] overflow-y-auto lg:block" />
        <ChuletaSections sections={sections} />
      </div>
    </article>
  )
}
