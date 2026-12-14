"use client"

import { useMemo } from "react"
import { SelectField, TextAreaField } from "@/components/tools/fields"
import { parseGraph, type Graph, type GraphFormat, type Parsed } from "@/lib/tools/graphs/graph"

// Entrada común de las herramientas de grafos: el texto del grafo (lista de aristas o matriz de adyacencia) y si es
// dirigido. Las claves en el estado de la herramienta son `grafo`, `formato` y `dirigido`. Con `weighted` pide pesos
// (caminos mínimos, árboles de coste mínimo y flujos).

export const GRAPH_DEFAULTS = { grafo: "A-B\nB-C\nC-D\nD-A\nA-C", formato: "aristas", dirigido: "no" }

const FORMATS = [
  { value: "aristas", label: "Lista de aristas" },
  { value: "matriz", label: "Matriz de adyacencia" },
] as const

const KINDS = [
  { value: "no", label: "No dirigido" },
  { value: "si", label: "Dirigido" },
] as const

// `forced` fija el tipo (`directed`) y/o el formato, para las herramientas que solo admiten uno (los flujos, siempre
// dirigidos y por lista de aristas); `weightCount` es cuántos números lleva cada arista (capacidad y coste: 2).
export function useGraph(values: Record<string, string>, weighted = false, forced: { directed?: boolean; edgeListOnly?: boolean; weightCount?: number } = {}): Parsed<Graph> {
  const { grafo, formato, dirigido } = values
  const { directed = dirigido === "si", edgeListOnly = false, weightCount = 1 } = forced
  return useMemo(
    () => parseGraph(grafo, { format: formato === "matriz" && !edgeListOnly ? "matriz" : "aristas", directed, weighted, weightCount }),
    [grafo, formato, directed, weighted, edgeListOnly, weightCount],
  )
}

export function GraphFields({
  values,
  setValue,
  error,
  weighted = false,
  allowUndirected = true,
  allowMatrix = true,
  weightHint = "3 (con su peso)",
  rows = 7,
}: {
  values: Record<string, string>
  setValue: (key: never, value: string) => void
  error?: string | null
  weighted?: boolean
  allowUndirected?: boolean
  // Sin la opción de matriz de adyacencia (cuando cada arista lleva más de un número).
  allowMatrix?: boolean
  // Lo que se añade a `A-B` en la ayuda cuando es ponderado.
  weightHint?: string
  rows?: number
}) {
  const set = (key: string, value: string) => (setValue as (key: string, value: string) => void)(key, value)
  const format: GraphFormat = values.formato === "matriz" && allowMatrix ? "matriz" : "aristas"
  const hint =
    format === "matriz"
      ? `Una fila por línea, con las entradas separadas por espacios; los nodos se llaman 1, 2, 3… ${weighted ? "La entrada es el peso y 0 significa que no hay arista." : "Una entrada distinta de 0 es una arista."}`
      : `Una arista por línea: A-B${weighted ? ` ${weightHint}` : ""}. Un nombre solo es un nodo aislado. Admite A->B, A B y A, B.`
  return (
    <>
      {allowMatrix && <SelectField label="Cómo escribes el grafo" value={format} onChange={(v) => set("formato", v)} options={FORMATS} />}
      {allowUndirected && (
        <SelectField label="Tipo de grafo" value={values.dirigido === "si" ? "si" : "no"} onChange={(v) => set("dirigido", v)} options={KINDS} />
      )}
      <TextAreaField
        label={format === "matriz" ? "Matriz de adyacencia" : "Aristas"}
        value={values.grafo}
        onChange={(v) => set("grafo", v)}
        rows={rows}
        error={error}
        hint={hint}
      />
    </>
  )
}
