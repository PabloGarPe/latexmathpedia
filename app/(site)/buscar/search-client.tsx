"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Search } from "lucide-react"
import { PageContainer, PageHeader } from "@/components/page-shell"
import { SearchResultRow } from "@/components/search/search-result-row"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useGlobalSearch } from "@/hooks/use-global-search"
import { groupByKind, SEARCH_KIND_LABELS, SEARCH_KINDS, type SearchKind } from "@/lib/search"

type TabValue = SearchKind | "all"

// `useSearchParams` en una página prerenderizada exige un límite de Suspense (si no, falla el build).
export default function SearchPage() {
  return (
    <Suspense fallback={<PageContainer />}>
      <SearchResults />
    </Suspense>
  )
}

// Todos los resultados del buscador global, con pestañas por tipo. La consulta y la pestaña viven
// en la URL (?q=&type=) para poder compartir o volver atrás.
function SearchResults() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const urlQuery = searchParams.get("q") ?? ""
  const typeParam = searchParams.get("type")
  const tab: TabValue = SEARCH_KINDS.includes(typeParam as SearchKind) ? (typeParam as SearchKind) : "all"
  const [query, setQuery] = useState(urlQuery)

  useEffect(() => setQuery(urlQuery), [urlQuery])

  // La URL se actualiza al dejar de escribir, sin apilar entradas en el historial.
  useEffect(() => {
    if (query === urlQuery) return
    const id = window.setTimeout(() => {
      const params = new URLSearchParams(searchParams)
      if (query.trim()) params.set("q", query)
      else params.delete("q")
      router.replace(`${pathname}?${params}`, { scroll: false })
    }, 250)
    return () => window.clearTimeout(id)
  }, [query, urlQuery, searchParams, router, pathname])

  const { results, approximate, loading } = useGlobalSearch(query, true)
  const groups = groupByKind(results)
  const visible = tab === "all" ? results : groups[tab]

  const setTab = (value: string) => {
    const params = new URLSearchParams(searchParams)
    if (value === "all") params.delete("type")
    else params.set("type", value)
    router.replace(`${pathname}?${params}`, { scroll: false })
  }

  return (
    <PageContainer className="max-w-3xl space-y-6">
      <PageHeader title="Buscar" />

      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Busca asignaturas, apuntes, cuestionarios…"
          aria-label="Buscar"
          className="h-11 pl-9 text-base"
          autoFocus={!urlQuery}
        />
      </div>

      {query.trim() && (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="h-auto flex-wrap">
            <TabsTrigger value="all" className="cursor-pointer">
              Todo ({results.length})
            </TabsTrigger>
            {SEARCH_KINDS.map((kind) => (
              <TabsTrigger key={kind} value={kind} className="cursor-pointer" disabled={groups[kind].length === 0}>
                {SEARCH_KIND_LABELS[kind]} ({groups[kind].length})
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      )}

      {!query.trim() ? (
        <p className="text-sm text-muted-foreground">Escribe para buscar en toda la web.</p>
      ) : loading && results.length === 0 ? (
        <p className="text-sm text-muted-foreground">Buscando…</p>
      ) : visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">Sin resultados para «{query.trim()}».</p>
      ) : (
        <>
          {approximate && <p className="text-sm text-muted-foreground">Nada tiene todas esas palabras. Esto es lo más parecido:</p>}
          <ul className="divide-y rounded-xl border">
            {visible.map((result) => (
              <li key={result.key}>
                <Link
                  href={result.href}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
                >
                  <SearchResultRow result={result} />
                  {tab === "all" && (
                    <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">
                      {SEARCH_KIND_LABELS[result.kind]}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </PageContainer>
  )
}
