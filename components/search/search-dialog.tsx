"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight } from "lucide-react"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { SearchResultRow } from "@/components/search/search-result-row"
import { useGlobalSearch } from "@/hooks/use-global-search"
import { groupByKind, SEARCH_KIND_LABELS, SEARCH_KINDS, searchHref, type SearchKind } from "@/lib/search"

const GROUP_LIMITS: Record<SearchKind, number> = { subject: 4, pdf: 5, exercises: 3, exam: 4, cheatsheet: 4, quiz: 5, tool: 3, blog: 3 }

// La paleta del buscador global. `GlobalSearch` la carga al abrirla por primera vez: el motor de búsqueda y los
// catálogos no viajan con cada página (#582).
export function SearchDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [query, setQuery] = useState("")
  const router = useRouter()
  const { results, approximate, loading } = useGlobalSearch(query, open)
  const groups = groupByKind(results)
  const trimmed = query.trim()
  const shown = SEARCH_KINDS.flatMap((kind) => groups[kind].slice(0, GROUP_LIMITS[kind]))
  // Con cada consulta nueva se selecciona el primer resultado (cmdk mantendría el anterior si el
  // texto cambia de golpe, al pegar o autocompletar).
  const firstKey = shown[0]?.key ?? ""
  const [selected, setSelected] = useState("")
  useEffect(() => setSelected(firstKey), [firstKey, trimmed])

  const go = (href: string) => {
    onOpenChange(false)
    router.push(href)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="gap-0 overflow-hidden p-0 sm:max-w-xl max-sm:top-0 max-sm:h-dvh max-sm:max-w-none max-sm:translate-y-0 max-sm:rounded-none max-sm:border-0"
      >
        <DialogTitle className="sr-only">Buscar</DialogTitle>
        <DialogDescription className="sr-only">
          Busca asignaturas, apuntes, cuestionarios, herramientas y entradas del blog.
        </DialogDescription>
        <Command shouldFilter={false} value={selected} onValueChange={setSelected} className="flex h-full flex-col [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:text-muted-foreground">
          <div className="flex items-center border-b pr-2 [&>[data-slot=command-input-wrapper]]:flex-1 [&>[data-slot=command-input-wrapper]]:border-b-0">
            <CommandInput
              value={query}
              onValueChange={setQuery}
              placeholder="Busca asignaturas, apuntes, cuestionarios…"
              className="h-12"
            />
            <Button variant="ghost" size="sm" className="cursor-pointer sm:hidden" onClick={() => onOpenChange(false)}>
              Cerrar
            </Button>
          </div>
          <CommandList className="max-h-[min(28rem,70vh)] p-1 max-sm:max-h-none max-sm:flex-1">
            {!trimmed ? (
              <p className="px-3 py-8 text-center text-sm text-muted-foreground">
                Escribe para buscar en toda la web.
              </p>
            ) : loading && results.length === 0 ? (
              <p className="px-3 py-8 text-center text-sm text-muted-foreground">Buscando…</p>
            ) : (
              <>
                <CommandEmpty>Sin resultados para «{trimmed}».</CommandEmpty>
                {approximate && <p className="px-3 pt-2 pb-1 text-sm text-muted-foreground">Nada tiene todas esas palabras. Lo más parecido:</p>}
                {SEARCH_KINDS.map((kind) => {
                  const group = groups[kind]
                  if (group.length === 0) return null
                  return (
                    <CommandGroup key={kind} heading={`${SEARCH_KIND_LABELS[kind]} (${group.length})`}>
                      {group.slice(0, GROUP_LIMITS[kind]).map((result) => (
                        <CommandItem
                          key={result.key}
                          value={result.key}
                          onSelect={() => go(result.href)}
                          className="cursor-pointer gap-3 py-2"
                        >
                          <SearchResultRow result={result} />
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )
                })}
                {results.length > 0 && (
                  <CommandGroup>
                    <CommandItem
                      value="__all__"
                      onSelect={() => go(searchHref(trimmed))}
                      className="cursor-pointer justify-center gap-2 py-2.5 text-sm font-medium"
                    >
                      {results.length === 1 ? "Ver en la página de resultados" : `Ver los ${results.length} resultados`}
                      <ArrowRight className="size-4" />
                    </CommandItem>
                  </CommandGroup>
                )}
              </>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
