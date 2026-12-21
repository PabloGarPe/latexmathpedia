"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { ChevronDown, ChevronRight, Search } from "lucide-react"
import { Segmented } from "@/components/quizzes/segmented"
import { TOOL_AREA_STYLES, ToolAreaTile } from "@/components/tools/tool-areas"
import { getSubjectTheme, subjectAbbreviation } from "@/lib/subject-theme"
import {
  areaEntries,
  catalogSearch,
  hitsByArea,
  SUBJECT_VIEW_HASH,
  subjectEntries,
  SUGGESTED_QUERIES,
  viewFromHash,
  type CatalogArea,
  type CatalogEntry,
  type CatalogGroup,
  type CatalogSubject,
  type CatalogTool,
  type CatalogView,
} from "@/lib/tools/catalog"
import type { ToolCategory } from "@/lib/tools/registry"
import { cn } from "@/lib/utils"

// Explorador de `/herramientas` (#527, #580): un menú de áreas (en tres bloques) o de asignaturas y, al lado,
// solo la elegida, partida en secciones; un buscador local las busca todas. En móvil, el menú es un acordeón.
// El servidor pinta la primera área abierta y las demás con `hidden` (todas las herramientas son enlaces
// reales en el HTML); el cliente cambia a la del hash al hidratar. Recibe del servidor solo lo mínimo, no el registro.

const VIEWS: { value: CatalogView; label: string }[] = [
  { value: "area", label: "Por área" },
  { value: "asignatura", label: "Por asignatura" },
]

const NO_HITS: ReturnType<ReturnType<typeof catalogSearch>> = { hits: [], approximate: false }

const asCategory = (category: string) => category as ToolCategory
const sectionId = (entry: CatalogEntry, id: string) => `${entry.key}-${id.replace(":", "-")}`
const setHash = (hash: string) => window.history.replaceState(null, "", hash || window.location.pathname + window.location.search)

export function ToolCatalog({
  tools,
  areas,
  groups,
  subjects,
  legacy,
}: {
  tools: CatalogTool[]
  areas: CatalogArea[]
  groups: CatalogGroup[]
  subjects: CatalogSubject[]
  legacy: Record<string, string>
}) {
  const [query, setQuery] = useState("")
  const [view, setView] = useState<CatalogView>("area")
  // La entrada elegida en escritorio y la abierta en el acordeón del móvil (null = ninguna): estados aparte,
  // porque el servidor las pinta distinto (la primera área abierta; en móvil, todas cerradas).
  const [selected, setSelected] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const views = useMemo(
    () => ({ area: areaEntries(areas, groups, tools), asignatura: subjectEntries(subjects, groups, tools) }),
    [areas, subjects, groups, tools],
  )
  const entries = views[view]
  const current = entries.find((entry) => entry.key === selected) ?? entries[0]

  const searching = query.trim() !== ""
  const search = useMemo(() => (searching ? catalogSearch(tools, groups, areas) : null), [searching, tools, groups, areas])
  const { hits, approximate } = useMemo(() => search?.(query) ?? NO_HITS, [search, query])
  const results = useMemo(() => hitsByArea(hits, areas), [hits, areas])
  // Los números del menú: los de la búsqueda si hay texto; si no, los de siempre.
  const found = useMemo(() => new Set(hits.map((hit) => hit.tool.slug)), [hits])
  const countOf = (entry: CatalogEntry) => (searching ? entry.tools.filter((tool) => found.has(tool.slug)).length : entry.tools.length)

  // Al hidratar se cambia a lo que diga el hash, y también si cambia después (enlaces de cada herramienta).
  // La cabecera solo se acerca si no se ve ya.
  useEffect(() => {
    const syncHash = () => {
      const target = viewFromHash(window.location.hash, views, legacy)
      if (!target) return
      setView(target.view)
      setSelected(target.key)
      setOpen(target.key)
      setQuery("")
      const { key } = target
      if (key) requestAnimationFrame(() => reveal(key))
    }
    syncHash()
    window.addEventListener("hashchange", syncHash)
    return () => window.removeEventListener("hashchange", syncHash)
  }, [views, legacy])

  // «/» enfoca el buscador cuando no se está escribiendo en otro campo.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return
      event.preventDefault()
      searchRef.current?.focus()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  const changeView = (next: CatalogView) => {
    setView(next)
    setSelected(null)
    setOpen(null)
    setQuery("")
    setHash(next === "asignatura" ? SUBJECT_VIEW_HASH : "")
  }

  const pick = (key: string) => {
    setQuery("")
    setSelected(key)
    setHash(`#${key}`)
    requestAnimationFrame(() => reveal(key))
  }

  const toggle = (key: string) => {
    const next = open === key ? null : key
    setOpen(next)
    setHash(next ? `#${next}` : view === "asignatura" ? SUBJECT_VIEW_HASH : "")
  }

  return (
    <div className="@container/cat space-y-6">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <label className="flex h-[46px] min-w-0 cursor-text sm:flex-1 items-center gap-2.5 rounded-xl border bg-card pr-3 pl-3.5 transition-shadow focus-within:ring-2 focus-within:ring-ring/60">
          <Search className="size-[18px] shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            ref={searchRef}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => event.key === "Escape" && setQuery("")}
            placeholder="Busca o di qué quieres hacer: diagonalizar una matriz, símplex…"
            aria-label="Buscar herramienta"
            autoComplete="off"
            className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd className="hidden rounded-[5px] border px-1.5 py-px text-xs text-muted-foreground sm:inline" aria-hidden="true">
            /
          </kbd>
        </label>
        {views.asignatura.length > 0 && (
          <Segmented
            label="Cómo ver las herramientas"
            value={view}
            onChange={changeView}
            options={VIEWS}
            className="h-[46px] shrink-0 rounded-xl p-1 [&>button]:h-full [&>button]:flex-1 [&>button]:rounded-lg [&>button]:px-4 [&>button]:text-sm [&>button]:whitespace-nowrap"
          />
        )}
      </div>

      <div className="@4xl/cat:grid @4xl/cat:grid-cols-[290px_minmax(0,1fr)] @4xl/cat:items-start @4xl/cat:gap-8">
        <nav
          aria-label={view === "area" ? "Áreas" : "Asignaturas"}
          className="hidden @4xl/cat:sticky @4xl/cat:top-[calc(var(--header-height)+1rem)] @4xl/cat:block @4xl/cat:max-h-[calc(100svh-var(--header-height)-2rem)] @4xl/cat:overflow-y-auto"
        >
          <ul className="m-0 list-none space-y-0.5 p-0">
            {entries.map((entry, index) => (
              <li key={entry.key}>
                {entry.block && entry.block !== entries[index - 1]?.block && <BlockTitle first={index === 0}>{entry.block}</BlockTitle>}
                <MenuEntry entry={entry} count={countOf(entry)} current={!searching && entry === current} onPick={() => pick(entry.key)} />
              </li>
            ))}
          </ul>
        </nav>

        <div className="@container/col min-w-0">
          {searching ? (
            <SearchResults query={query.trim()} results={results} total={hits.length} approximate={approximate} groups={groups} onSuggest={setQuery} />
          ) : (
            <>
              {/* Escritorio: la entrada elegida. Todas están en el HTML; las demás, `hidden`. */}
              <div className="hidden @4xl/cat:block">
                {entries.map((entry) => (
                  <EntryPanel key={entry.key} entry={entry} hidden={entry !== current} />
                ))}
              </div>
              {/* Móvil: un acordeón por bloque, todo cerrado en el servidor. */}
              <div className="space-y-5 @4xl/cat:hidden">
                {blocksOf(entries).map(({ block, entries: inBlock }) => (
                  <div key={block ?? "todas"}>
                    {block && <BlockTitle first>{block}</BlockTitle>}
                    <div className="divide-y overflow-hidden rounded-xl border bg-card">
                      {inBlock.map((entry) => (
                        <AccordionEntry key={entry.key} entry={entry} expanded={open === entry.key} onToggle={() => toggle(entry.key)} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// Acerca la cabecera de la entrada elegida si no se ve entera (la de escritorio; en móvil no existe).
function reveal(key: string) {
  const heading = document.getElementById(key)
  if (!heading || heading.offsetParent === null) return
  const { top, bottom } = heading.getBoundingClientRect()
  const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 56
  if (top < header + 8 || bottom > window.innerHeight) heading.scrollIntoView({ block: "start", behavior: "auto" })
}

function blocksOf(entries: CatalogEntry[]) {
  const blocks: { block: string | null; entries: CatalogEntry[] }[] = []
  for (const entry of entries) {
    const last = blocks[blocks.length - 1]
    if (last && last.block === entry.block) last.entries.push(entry)
    else blocks.push({ block: entry.block, entries: [entry] })
  }
  return blocks
}

function BlockTitle({ first, children }: { first?: boolean; children: React.ReactNode }) {
  return <p className={cn("px-2.5 pb-1.5 text-[13px] font-semibold text-muted-foreground", !first && "pt-4")}>{children}</p>
}

// Colores de una entrada: los del área o los de la asignatura.
function entryStyle(entry: CatalogEntry) {
  if (entry.category) {
    const { text, current } = TOOL_AREA_STYLES[asCategory(entry.category)]
    return { text, current }
  }
  const theme = getSubjectTheme(entry.subjectId ?? undefined)
  return { text: theme.text, current: theme.tint }
}

// El icono del área o, en una asignatura, su abreviatura.
function EntryTile({ entry, size }: { entry: CatalogEntry; size: number }) {
  if (entry.category) return <ToolAreaTile category={asCategory(entry.category)} size={size} />
  return (
    <span
      aria-hidden="true"
      style={{ minWidth: size, height: size }}
      className={cn("grid shrink-0 place-items-center px-1.5 font-semibold", size >= 48 ? "rounded-[14px] text-sm" : "rounded-[9px] text-[11px]", getSubjectTheme(entry.subjectId ?? undefined).chip)}
    >
      {subjectAbbreviation(entry.label)}
    </span>
  )
}

// Entrada del menú de escritorio; la elegida despliega sus secciones, que bajan a la suya.
function MenuEntry({ entry, count, current, onPick }: { entry: CatalogEntry; count: number; current: boolean; onPick: () => void }) {
  const style = entryStyle(entry)
  return (
    <>
      <button
        type="button"
        onClick={onPick}
        aria-current={current ? "true" : undefined}
        className={cn(
          "flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl border border-transparent px-2.5 py-1.5 text-left transition-colors outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
          current && style.current,
        )}
      >
        <EntryTile entry={entry} size={30} />
        <span className="min-w-0 flex-1 text-sm leading-snug font-medium">{entry.label}</span>
        <span className={cn("text-[13px] font-semibold tabular-nums", current ? style.text : "text-muted-foreground")}>{count}</span>
      </button>
      {current && entry.sections.length > 1 && (
        <ul className="my-1 ml-6 list-none border-l p-0 pl-2.5">
          {entry.sections.map((section) => (
            <li key={section.id}>
              <button
                type="button"
                onClick={() => document.getElementById(sectionId(entry, section.id))?.scrollIntoView({ block: "start" })}
                className="flex min-h-8 w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-left text-[13px] leading-snug text-muted-foreground outline-none hover:bg-muted/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                <span className="min-w-0 flex-1">{section.label}</span>
                <span className="text-xs tabular-nums">{section.tools.length}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

// La entrada elegida en escritorio: baldosa, nombre, frase, número de herramientas y sus secciones.
function EntryPanel({ entry, hidden }: { entry: CatalogEntry; hidden: boolean }) {
  const n = entry.tools.length
  return (
    <section hidden={hidden} aria-labelledby={entry.key} className="space-y-6">
      <div className="flex items-center gap-4">
        <EntryTile entry={entry} size={52} />
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={entry.key} className="scroll-mt-20 text-[22px] leading-tight font-bold tracking-tight">
            {entry.label}
          </h2>
          {entry.description && <p className="text-sm leading-normal text-muted-foreground">{entry.description}</p>}
          <p className={cn("text-[13px]", entryStyle(entry).text)}>
            {n} {n === 1 ? "herramienta" : "herramientas"}
            {entry.subjectId != null && (
              <>
                {" · "}
                <Link href={`/asignaturas/${entry.subjectId}`} className="underline-offset-4 hover:underline">
                  Ver la asignatura
                </Link>
              </>
            )}
          </p>
        </div>
      </div>
      <EntrySections entry={entry} columns />
    </section>
  )
}

function AccordionEntry({ entry, expanded, onToggle }: { entry: CatalogEntry; expanded: boolean; onToggle: () => void }) {
  return (
    <div>
      <button
        type="button"
        id={`${entry.key}-btn`}
        aria-expanded={expanded}
        aria-controls={expanded ? `${entry.key}-body` : undefined}
        onClick={onToggle}
        className="flex min-h-16 w-full items-center gap-3 px-3.5 py-2.5 text-left"
      >
        <EntryTile entry={entry} size={36} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-[15px] leading-snug font-semibold">{entry.label}</span>
          <span className="line-clamp-2 text-[12.5px] leading-snug text-muted-foreground">{entry.sections.map((section) => section.label).join(" · ")}</span>
        </span>
        <span className="text-[13px] font-semibold text-muted-foreground tabular-nums">{entry.tools.length}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", expanded && "rotate-180")} aria-hidden="true" />
      </button>
      {expanded && (
        <div id={`${entry.key}-body`} role="region" aria-labelledby={`${entry.key}-btn`} className="space-y-5 border-t bg-muted/30 px-3.5 py-4">
          {entry.description && <p className="text-[13px] leading-relaxed text-muted-foreground">{entry.description}</p>}
          <EntrySections entry={entry} />
        </div>
      )}
    </div>
  )
}

// Un bloque por sección (`<h3>` con su número) y las herramientas en filas: dos columnas en escritorio.
function EntrySections({ entry, columns }: { entry: CatalogEntry; columns?: boolean }) {
  return (
    <div className="space-y-6">
      {entry.sections.map((section) => (
        <section key={section.id} className="space-y-2.5">
          <h3 id={columns ? sectionId(entry, section.id) : undefined} className="scroll-mt-20 text-[15px] font-semibold">
            {section.label} <span className="ml-1.5 font-medium text-muted-foreground tabular-nums">{section.tools.length}</span>
          </h3>
          <ul className={cn("grid list-none gap-2", columns && "@2xl/col:grid-cols-2")}>
            {section.tools.map((tool) => (
              <li key={tool.slug} className="min-w-0">
                <ToolRow tool={tool} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

// Fila de una herramienta: título corto entero (puede ocupar dos líneas) y resumen hasta en dos. No lleva
// la llave genérica: el icono es del área y ya está en la cabecera. En los resultados, `context` va encima.
function ToolRow({ tool, ranges, context }: { tool: CatalogTool; ranges?: [number, number][]; context?: React.ReactNode }) {
  const style = TOOL_AREA_STYLES[asCategory(tool.category)]
  return (
    <Link
      href={tool.href}
      className="flex min-h-16 min-w-0 items-center gap-3 rounded-[10px] border bg-card py-2.5 pr-3 pl-3.5 text-card-foreground transition-colors outline-none hover:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        {context && <span className={cn("text-xs font-medium", style.text)}>{context}</span>}
        <span className="text-[14.5px] leading-snug font-medium">{ranges?.length ? <Marked text={tool.title} ranges={ranges} className={style.mark} /> : tool.title}</span>
        <span className="line-clamp-2 text-[13px] leading-snug text-muted-foreground">{tool.summary}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  )
}

function Marked({ text, ranges, className }: { text: string; ranges: [number, number][]; className: string }) {
  const parts: React.ReactNode[] = []
  let cursor = 0
  ranges.forEach(([start, end], index) => {
    if (start < cursor) return
    if (start > cursor) parts.push(text.slice(cursor, start))
    parts.push(
      <mark key={index} className={cn("rounded-[3px] text-inherit", className)}>
        {text.slice(start, end)}
      </mark>,
    )
    cursor = end
  })
  parts.push(text.slice(cursor))
  return <>{parts}</>
}

// Con texto en el buscador, la columna del área pasa a resultados: agrupados por área (cabecera pequeña en
// escritorio) y, en cada fila, la sección encima; en móvil, «Área · Sección». Sin resultados, ayuda y búsquedas que funcionan.
function SearchResults({
  query,
  results,
  total,
  approximate,
  groups,
  onSuggest,
}: {
  query: string
  results: ReturnType<typeof hitsByArea>
  total: number
  approximate: boolean
  groups: CatalogGroup[]
  onSuggest: (query: string) => void
}) {
  const groupLabel = new Map(groups.map((group) => [group.id, group.label]))
  if (total === 0) {
    return (
      <div role="status" className="flex flex-col items-start gap-3 rounded-xl border border-dashed p-7">
        <p className="text-base font-semibold">No hay ninguna herramienta para «{query}»</p>
        <p className="text-sm text-muted-foreground">
          Prueba con otras palabras o con el nombre de un método, o elige un área. Algunas búsquedas que funcionan:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTED_QUERIES.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => onSuggest(suggestion)}
              className="min-h-8 rounded-full border bg-card px-3 text-[13px] transition-colors hover:bg-muted/60"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>
    )
  }
  return (
    <div className="space-y-6">
      <p aria-live="polite" className="text-sm text-muted-foreground">
        {approximate ? (
          <>Ninguna herramienta tiene todas las palabras de «{query}». Lo más parecido:</>
        ) : (
          <>
            {total} {total === 1 ? "herramienta" : "herramientas"} para «{query}»
          </>
        )}
      </p>
      {results.map(({ area, hits }) => (
        <section key={area.category} className="space-y-2.5">
          <h2 className="hidden items-center gap-2 text-[15px] font-semibold @4xl/cat:flex">
            <ToolAreaTile category={asCategory(area.category)} size={24} />
            {area.label}
            <span className="font-medium text-muted-foreground tabular-nums">{hits.length}</span>
          </h2>
          <ul className="grid list-none gap-2 @2xl/col:grid-cols-2">
            {hits.map(({ tool, ranges }) => (
              <li key={tool.slug} className="min-w-0">
                <ToolRow
                  tool={tool}
                  ranges={ranges}
                  context={
                    <>
                      <span className="@4xl/cat:hidden">
                        {area.label} · {groupLabel.get(tool.group)}
                      </span>
                      <span className="hidden @4xl/cat:inline">{groupLabel.get(tool.group)}</span>
                    </>
                  }
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
