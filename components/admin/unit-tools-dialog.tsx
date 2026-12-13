"use client"

import { useMemo, useState } from "react"
import { ArrowDown, ArrowUp, Plus, Wrench, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useSetSubjectUnitTools } from "@/hooks/api/use-subjects"
import { useToast } from "@/hooks/use-toast"
import { getTool, TOOL_CATEGORY_LABELS, TOOLS } from "@/lib/tools/registry"
import { addableTools, MAX_UNIT_TOOLS, moveSlug, type UnitToolInfo } from "@/lib/unit-tools"

export type UnitToolsTarget = { id: number; name: string; tools: string[] }

// Herramientas de un tema (#441). El admin vincula las que se estudian ahí y fija su orden; la herramienta
// en sí es código y no se edita. Guardar reemplaza la lista entera (como las colocaciones de una asignatura).
// Este componente importa el registro (con el texto de cada herramienta): la ficha lo carga con
// `next/dynamic` al pulsar «Herramientas», así ese JS no viaja con la página.
export function UnitToolsDialog({
  target,
  subjectId,
  onOpenChange,
  onSaved,
}: {
  target: UnitToolsTarget | null
  subjectId: number
  onOpenChange: (open: boolean) => void
  // Con la lista ya guardada: la ficha necesita título y resumen de las que se acaban de añadir.
  onSaved: (tools: UnitToolInfo[]) => void
}) {
  return (
    <Dialog open={target != null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        {target && <UnitToolsForm key={target.id} target={target} subjectId={subjectId} onClose={() => onOpenChange(false)} onSaved={onSaved} />}
      </DialogContent>
    </Dialog>
  )
}

function UnitToolsForm({
  target,
  subjectId,
  onClose,
  onSaved,
}: {
  target: UnitToolsTarget
  subjectId: number
  onClose: () => void
  onSaved: (tools: UnitToolInfo[]) => void
}) {
  const toast = useToast()
  const save = useSetSubjectUnitTools()
  const [slugs, setSlugs] = useState<string[]>(target.tools)
  const [query, setQuery] = useState("")
  const [error, setError] = useState<string | null>(null)

  const addable = useMemo(() => addableTools(TOOLS, slugs, subjectId, query), [slugs, subjectId, query])
  const full = slugs.length >= MAX_UNIT_TOOLS
  const changed = slugs.length !== target.tools.length || slugs.some((slug, index) => slug !== target.tools[index])

  const submit = async () => {
    setError(null)
    try {
      await save.mutateAsync({ id: target.id, subjectId, toolSlugs: slugs })
      onSaved(slugs.flatMap((slug) => {
        const tool = getTool(slug)
        return tool ? [{ slug, title: tool.title, summary: tool.summary }] : []
      }))
      toast.success("Herramientas del tema guardadas.")
      onClose()
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron guardar las herramientas del tema")
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Herramientas de «{target.name}»</DialogTitle>
        <DialogDescription>
          Salen en el tema, después de los cuestionarios, y en la ficha de cada herramienta («Relacionado»). Hasta {MAX_UNIT_TOOLS}.
        </DialogDescription>
      </DialogHeader>

      <div className="min-w-0 space-y-4">
        <section aria-labelledby="unit-tools-linked" className="min-w-0 space-y-2">
          <h3 id="unit-tools-linked" className="text-sm font-semibold">
            En este tema ({slugs.length})
          </h3>
          {slugs.length === 0 ? (
            <p className="rounded-lg border border-dashed px-3 py-3 text-sm text-muted-foreground">Todavía no tiene ninguna herramienta.</p>
          ) : (
            <ol className="m-0 list-none space-y-1.5 p-0">
              {slugs.map((slug, index) => {
                const tool = getTool(slug)
                return (
                  <li key={slug} className="flex items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5">
                    <Wrench className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{tool?.title ?? slug}</span>
                      {!tool && <span className="block text-xs text-muted-foreground">No existe en el registro: los alumnos no la ven. Quítala o déjala.</span>}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 cursor-pointer"
                      disabled={index === 0}
                      aria-label={`Subir ${tool?.title ?? slug}`}
                      onClick={() => setSlugs(moveSlug(slugs, index, -1))}
                    >
                      <ArrowUp className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 cursor-pointer"
                      disabled={index === slugs.length - 1}
                      aria-label={`Bajar ${tool?.title ?? slug}`}
                      onClick={() => setSlugs(moveSlug(slugs, index, 1))}
                    >
                      <ArrowDown className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 cursor-pointer hover:text-destructive"
                      aria-label={`Quitar ${tool?.title ?? slug} del tema`}
                      onClick={() => setSlugs(slugs.filter((other) => other !== slug))}
                    >
                      <X className="size-4" />
                    </Button>
                  </li>
                )
              })}
            </ol>
          )}
        </section>

        <section aria-labelledby="unit-tools-add" className="min-w-0 space-y-2">
          <h3 id="unit-tools-add" className="text-sm font-semibold">
            Añadir
          </h3>
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar herramienta…"
            aria-label="Buscar herramienta"
          />
          {full && <p className="text-sm text-muted-foreground">Un tema admite hasta {MAX_UNIT_TOOLS} herramientas.</p>}
          <ul className="m-0 max-h-56 list-none space-y-1 overflow-y-auto p-0">
            {addable.map((tool) => (
              <li key={tool.slug}>
                <button
                  type="button"
                  disabled={full}
                  onClick={() => setSlugs([...slugs, tool.slug])}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{tool.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {tool.subjectIds.includes(subjectId) ? "De esta asignatura" : TOOL_CATEGORY_LABELS[tool.category]}
                  </span>
                </button>
              </li>
            ))}
            {addable.length === 0 && <li className="px-2.5 py-2 text-sm text-muted-foreground">{query.trim() ? "Ninguna herramienta coincide." : "Ya están todas en este tema."}</li>}
          </ul>
        </section>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" className="cursor-pointer" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="button" className="cursor-pointer" disabled={save.isPending || !changed} onClick={submit}>
          {save.isPending ? "Guardando…" : "Guardar"}
        </Button>
      </DialogFooter>
    </>
  )
}
