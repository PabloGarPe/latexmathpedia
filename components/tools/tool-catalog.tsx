"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { ChevronDown, ChevronRight, Search } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TOOL_AREA_STYLES, ToolAreaTile } from "@/components/tools/tool-areas"
import {
  areaFromHash,
  countByArea,
  filterBySubject,
  groupsOfArea,
  hitsByArea,
  resolveArea,
  searchCatalog,
  SUGGESTED_QUERIES,
  type CatalogArea,
  type CatalogGroup,
  type CatalogTool,
} from "@/lib/tools/catalog"
import type { ToolCategory } from "@/lib/tools/registry"
import { cn } from "@/lib/utils"

// Explorador de `/herramientas` (#527): las áreas siempre a la vista y, al lado, solo la elegida, partida en
// grupos; un buscador local las filtra todas. En móvil, las áreas son un acordeón. El servidor pinta
// Estadística abierta y todas las demás con `hidden` (las 105 herramientas son enlaces reales en el HTML);
// el cliente cambia al área del `#area-…` al hidratar. Recibe del servidor solo lo mínimo, no el registro.

export type { CatalogArea, CatalogGroup, CatalogTool } from "@/lib/tools/catalog"
export type CatalogSubject = { id: number; name: string }

const ALL = "all"
const asCategory = (category: string) => category as ToolCategory

export function ToolCatalog({
  tools,
  areas,
  groups,
  subjects,
}: {
  tools: CatalogTool[]
  areas: CatalogArea[]
  groups: CatalogGroup[]
  subjects: CatalogSubject[]
}) {
  const [query, setQuery] = useState("")
  const [subject, setSubject] = useState(ALL)
  // El área elegida en escritorio y la abierta en el acordeón del móvil (null = ninguna): estados aparte,
  // porque el servidor las pinta distinto (Estadística abierta; en móvil, todas cerradas).
  const [selected, setSelected] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const subjectId = subject === ALL ? null : Number(subject)
  const pool = useMemo(() => filterBySubject(tools, subjectId), [tools, subjectId])
  const searching = query.trim() !== ""
  const hits = useMemo(() => (searching ? searchCatalog(pool, groups, areas, query) : []), [searching, pool, groups, areas, query])
  const results = useMemo(() => hitsByArea(hits, areas), [hits, areas])

  // Los números del menú: los de la búsqueda si hay texto; si no, los de las herramientas que dejan el filtro.
  const counts = useMemo(() => countByArea(searching ? hits.map((hit) => hit.tool) : pool), [searching, hits, pool])
  const poolCounts = useMemo(() => countByArea(pool), [pool])
  const area = resolveArea(selected, areas, poolCounts)
  const subjectNames = useMemo(() => new Map(subjects.map((item) => [item.id, item.name])), [subjects])

  // Al hidratar se cambia al área del hash, y también si cambia después (enlaces de Inicio y de cada herramienta).
  // La cabecera del área solo se acerca si no se ve ya.
  useEffect(() => {
    const syncHash = (scroll: boolean) => {
      const fromHash = areaFromHash(window.location.hash, areas)
      if (!fromHash) return
      setSelected(fromHash)
      setOpen(fromHash)
      setQuery("")
      if (scroll) requestAnimationFrame(() => revealArea(fromHash))
    }
    syncHash(true)
    const onHash = () => syncHash(true)
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
  }, [areas])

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

  const pick = (category: string) => {
    setQuery("")
    setSelected(category)
    window.history.replaceState(null, "", `#area-${category}`)
    // Sin búsqueda previa la lista no cambia de sitio: solo se acerca si la cabecera quedó fuera de la vista.
    requestAnimationFrame(() => revealArea(category))
  }

  const toggle = (category: string) => {
    const next = open === category ? null : category
    setOpen(next)
    window.history.replaceState(null, "", next ? `#area-${next}` : window.location.pathname + window.location.search)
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
            placeholder="Busca: normal, p-valor, símplex, AFD, Runge-Kutta…"
            aria-label="Buscar herramienta"
            autoComplete="off"
            className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
          />
          <kbd className="hidden rounded-[5px] border px-1.5 py-px text-xs text-muted-foreground sm:inline" aria-hidden="true">
            /
          </kbd>
        </label>
        {subjects.length > 0 && (
          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger className="w-full rounded-xl bg-card data-[size=default]:h-[46px] sm:w-75" aria-label="Asignatura">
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
      </div>

      <div className="@4xl/cat:grid @4xl/cat:grid-cols-[300px_minmax(0,1fr)] @4xl/cat:items-start @4xl/cat:gap-8">
        <nav aria-label="Áreas" className="hidden flex-col gap-0.5 @4xl/cat:sticky @4xl/cat:top-[calc(var(--header-height)+1rem)] @4xl/cat:flex">
          {areas.map((item) => {
            const category = item.category
            const n = counts[category] ?? 0
            const current = !searching && category === area
            const style = TOOL_AREA_STYLES[asCategory(category)]
            const groupNames = groupsOfArea(groups, pool, category).map((entry) => entry.group.label)
            return (
              <button
                key={category}
                type="button"
                onClick={() => pick(category)}
                aria-current={current ? "true" : undefined}
                disabled={(poolCounts[category] ?? 0) === 0}
                className={cn(
                  "flex min-h-14 w-full items-center gap-3 rounded-xl border border-transparent px-3 py-2 text-left transition-colors hover:bg-muted/60 disabled:pointer-events-none disabled:opacity-45",
                  current && style.current,
                  current && "hover:bg-transparent",
                )}
              >
                <ToolAreaTile category={asCategory(category)} size={34} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-[14.5px] leading-snug font-semibold">{item.label}</span>
                  <span className="line-clamp-1 text-[12.5px] leading-snug text-muted-foreground">{groupNames.join(" · ")}</span>
                </span>
                <span className={cn("text-[13px] font-semibold tabular-nums", current ? style.text : "text-muted-foreground")}>{n}</span>
              </button>
            )
          })}
        </nav>

        <div className="@container/col min-w-0">
          {searching ? (
            <SearchResults query={query.trim()} results={results} total={hits.length} groups={groups} subjectName={subjectId == null ? null : (subjectNames.get(subjectId) ?? null)} onSuggest={setQuery} />
          ) : (
            <>
              {/* Escritorio: el área elegida. Todas están en el HTML; las demás, `hidden`. */}
              <div className="hidden @4xl/cat:block">
                {areas.map((item) => (
                  <AreaPanel
                    key={item.category}
                    area={item}
                    groups={groups}
                    tools={pool}
                    subjectNames={subjectNames}
                    hidden={item.category !== area}
                  />
                ))}
              </div>
              {/* Móvil: las áreas en acordeón, todas cerradas en el servidor. */}
              <div className="divide-y overflow-hidden rounded-xl border bg-card @4xl/cat:hidden">
                {areas.map((item) => {
                  const category = item.category
                  const n = poolCounts[category] ?? 0
                  const expanded = open === category && n > 0
                  const groupNames = groupsOfArea(groups, pool, category).map((entry) => entry.group.label)
                  return (
                    <div key={category} className={cn(n === 0 && "opacity-45")}>
                      <button
                        type="button"
                        id={`area-btn-${category}`}
                        aria-expanded={expanded}
                        aria-controls={`area-body-${category}`}
                        disabled={n === 0}
                        onClick={() => toggle(category)}
                        className="flex min-h-16 w-full items-center gap-3 px-3.5 py-2.5 text-left"
                      >
                        <ToolAreaTile category={asCategory(category)} size={36} />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="text-[15px] leading-snug font-semibold">{item.label}</span>
                          <span className="line-clamp-2 text-[12.5px] leading-snug text-muted-foreground">{groupNames.join(" · ")}</span>
                        </span>
                        <span className="text-[13px] font-semibold text-muted-foreground tabular-nums">{n}</span>
                        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", expanded && "rotate-180")} aria-hidden="true" />
                      </button>
                      {expanded && (
                        <div id={`area-body-${category}`} role="region" aria-labelledby={`area-btn-${category}`} className="space-y-5 border-t bg-muted/30 px-3.5 py-4">
                          <p className="text-[13px] leading-relaxed text-muted-foreground">{item.description}</p>
                          <AreaGroups groups={groups} tools={pool} category={category} />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

// Acerca la cabecera del área elegida si no se ve entera (la de escritorio; en móvil no existe).
function revealArea(category: string) {
  const heading = document.getElementById(`area-${category}`)
  if (!heading || heading.offsetParent === null) return
  const { top, bottom } = heading.getBoundingClientRect()
  const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-height")) || 56
  if (top < header + 8 || bottom > window.innerHeight) heading.scrollIntoView({ block: "start", behavior: "auto" })
}

// El área elegida en escritorio: baldosa, nombre, frase y «N herramientas · asignaturas», y sus grupos.
function AreaPanel({
  area,
  groups,
  tools,
  subjectNames,
  hidden,
}: {
  area: CatalogArea
  groups: CatalogGroup[]
  tools: CatalogTool[]
  subjectNames: Map<number, string>
  hidden: boolean
}) {
  const category = asCategory(area.category)
  const inArea = tools.filter((tool) => tool.category === area.category)
  const names = [...new Set(inArea.flatMap((tool) => tool.subjectIds))].flatMap((id) => {
    const name = subjectNames.get(id)
    return name ? [name] : []
  })
  return (
    <section hidden={hidden} aria-labelledby={hidden ? undefined : `area-${area.category}`} className="space-y-6">
      <div className="flex items-center gap-4">
        <ToolAreaTile category={category} size={52} />
        <div className="flex min-w-0 flex-col gap-1">
          <h2 id={hidden ? undefined : `area-${area.category}`} className="scroll-mt-20 text-[22px] leading-tight font-bold tracking-tight">
            {area.label}
          </h2>
          <p className="text-sm leading-normal text-muted-foreground">{area.description}</p>
          <p className={cn("text-[13px]", TOOL_AREA_STYLES[category].text)}>
            {inArea.length} {inArea.length === 1 ? "herramienta" : "herramientas"}
            {names.length > 0 && ` · ${names.join(", ")}`}
          </p>
        </div>
      </div>
      <AreaGroups groups={groups} tools={tools} category={area.category} columns />
    </section>
  )
}

// Un bloque por grupo (`<h3>` con su número) y las herramientas en filas: dos columnas en escritorio.
function AreaGroups({ groups, tools, category, columns }: { groups: CatalogGroup[]; tools: CatalogTool[]; category: string; columns?: boolean }) {
  return (
    <div className="space-y-6">
      {groupsOfArea(groups, tools, category).map(({ group, tools: inGroup }) => (
        <section key={group.id} className="space-y-2.5">
          <h3 className="text-[15px] font-semibold">
            {group.label} <span className="ml-1.5 font-medium text-muted-foreground tabular-nums">{inGroup.length}</span>
          </h3>
          <ul className={cn("grid list-none gap-2", columns && "@2xl/col:grid-cols-2")}>
            {inGroup.map((tool) => (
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
// escritorio) y, en cada fila, el grupo encima; en móvil, «Área · Grupo». Sin resultados, ayuda y búsquedas que funcionan.
function SearchResults({
  query,
  results,
  total,
  groups,
  subjectName,
  onSuggest,
}: {
  query: string
  results: ReturnType<typeof hitsByArea>
  total: number
  groups: CatalogGroup[]
  subjectName: string | null
  onSuggest: (query: string) => void
}) {
  const groupLabel = new Map(groups.map((group) => [group.id, group.label]))
  if (total === 0) {
    return (
      <div role="status" className="flex flex-col items-start gap-3 rounded-xl border border-dashed p-7">
        <p className="text-base font-semibold">No hay ninguna herramienta para «{query}»</p>
        <p className="text-sm text-muted-foreground">
          Prueba con el nombre de un método o de una distribución{subjectName ? ", o quita el filtro de asignatura" : ", o elige un área"}. Algunas búsquedas que funcionan:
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
        {total} {total === 1 ? "herramienta" : "herramientas"} para «{query}»{subjectName && ` en ${subjectName}`}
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
