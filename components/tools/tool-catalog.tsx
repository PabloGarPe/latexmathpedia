"use client"

import { useState } from "react"
import Link from "next/link"
import { ContentRow } from "@/components/content-row"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

// Catálogo de `/herramientas` (#474): una sección por área, cada herramienta una sola vez. El filtro por
// asignatura es estado local: las filas que no encajan se ocultan con `hidden` (siguen en el HTML del
// servidor) y se recalculan los números. Recibe del servidor solo lo mínimo, no el registro (pesa).

export type CatalogTool = { slug: string; title: string; href: string; summary: string; category: string; subjectIds: number[] }
export type CatalogArea = { category: string; label: string }
export type CatalogSubject = { id: number; name: string }

const ALL = "all"

export function ToolCatalog({ tools, areas, subjects }: { tools: CatalogTool[]; areas: CatalogArea[]; subjects: CatalogSubject[] }) {
  const [subject, setSubject] = useState(ALL)
  const subjectId = subject === ALL ? null : Number(subject)
  const matches = (tool: CatalogTool) => subjectId == null || tool.subjectIds.includes(subjectId)

  const sections = areas.map((area) => {
    const inArea = tools.filter((tool) => tool.category === area.category)
    return { ...area, tools: inArea, count: inArea.filter(matches).length }
  })

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {subjects.length > 0 && (
          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger className="w-full sm:w-88" aria-label="Asignatura">
              <SelectValue placeholder="Todas las asignaturas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Todas las asignaturas</SelectItem>
              {subjects.map((item) => (
                <SelectItem key={item.id} value={String(item.id)}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <nav aria-label="Áreas" className="flex flex-wrap gap-2">
          {sections.map((section) => (
            <Link
              key={section.category}
              href={`#area-${section.category}`}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm hover:bg-muted/60",
                section.count === 0 && "hidden",
              )}
            >
              {section.label}
              <span className="text-xs tabular-nums text-muted-foreground">{section.count}</span>
            </Link>
          ))}
        </nav>
      </div>

      {sections.map((section) => (
        <section key={section.category} aria-labelledby={`area-${section.category}`} className={cn("scroll-mt-20 space-y-3", section.count === 0 && "hidden")}>
          <h2 id={`area-${section.category}`} className="text-lg font-semibold">
            {section.label} <span className="font-normal text-muted-foreground tabular-nums">({section.count})</span>
          </h2>
          <ul className="grid list-none grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {section.tools.map((tool) => (
              <li key={tool.slug} className={cn(!matches(tool) && "hidden")}>
                <ContentRow href={tool.href} kind="tool" title={tool.title} meta={tool.summary} subjectId={tool.subjectIds[0]} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
