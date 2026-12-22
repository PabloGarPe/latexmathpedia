"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { graphColoring, MAX_COLORING_NODES, MAX_QUEENS, MAX_SUBSET_ITEMS, nQueens, subsetSum } from "@/lib/tools/algorithms/backtracking"
import { parseNumberList } from "@/lib/tools/parse-number"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "reinas", label: "N reinas" },
  { value: "subconjuntos", label: "Suma de subconjuntos" },
  { value: "coloreado", label: "Coloreado de grafos con m colores" },
] as const

const DEFAULTS = { modo: "reinas", n: "8", valores: "3 34 4 12 5 2", objetivo: "9", grafo: "A-B\nB-C\nC-A\nC-D\nD-E", m: "3" }

type Mode = (typeof MODES)[number]["value"]

export function BacktrackingTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = (MODES.some((m) => m.value === values.modo) ? values.modo : "reinas") as Mode
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Problema" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "reinas" && <NumberField label="Tamaño del tablero n" value={values.n} onChange={(v) => setValue("n", v)} hint={`De 1 a ${MAX_QUEENS}.`} />}
          {mode === "subconjuntos" && (
            <>
              <TextField label="Valores (enteros positivos)" value={values.valores} onChange={(v) => setValue("valores", v)} hint={`Separados por espacios; hasta ${MAX_SUBSET_ITEMS}.`} />
              <NumberField label="Suma objetivo" value={values.objetivo} onChange={(v) => setValue("objetivo", v)} />
            </>
          )}
          {mode === "coloreado" && (
            <>
              <TextAreaField label="Aristas" value={values.grafo} onChange={(v) => setValue("grafo", v)} rows={6} hint={`Una por línea, «A-B». Hasta ${MAX_COLORING_NODES} vértices.`} />
              <NumberField label="Número de colores m" value={values.m} onChange={(v) => setValue("m", v)} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      <Results mode={mode} values={values} />
    </ToolLayout>
  )
}

function Cost({ nodes, unpruned }: { nodes: number; unpruned: number }) {
  return (
    <StatGrid>
      <Stat label="Nodos visitados (con poda)" value={nodes.toLocaleString("es-ES")} />
      <Stat label="Nodos del árbol completo" value={unpruned.toLocaleString("es-ES")} />
      <Stat label="Fracción visitada" value={`${((nodes / unpruned) * 100).toFixed(4).replace(".", ",")} %`} />
    </StatGrid>
  )
}

function Results({ mode, values }: { mode: Mode; values: Record<string, string> }) {
  if (mode === "reinas") {
    const n = parseIntegerIn(values.n, "El tamaño", 1, MAX_QUEENS)
    return n.ok ? <Queens n={n.value} /> : <InvalidNotice>{n.error}</InvalidNotice>
  }
  if (mode === "subconjuntos") {
    const list = parseNumberList(values.valores)
    const target = Number(values.objetivo.replace(",", "."))
    if (list.invalid || list.values.length === 0 || list.values.length > MAX_SUBSET_ITEMS || list.values.some((v) => !Number.isInteger(v) || v < 1) || !Number.isInteger(target) || target < 0) return <InvalidNotice>Valores enteros positivos (hasta {MAX_SUBSET_ITEMS}) y una suma objetivo entera.</InvalidNotice>
    return <Subsets values={list.values} target={target} />
  }
  const names: string[] = []
  const edges: [number, number][] = []
  const id = (s: string) => {
    let i = names.indexOf(s)
    if (i < 0) (names.push(s), (i = names.length - 1))
    return i
  }
  for (const line of values.grafo.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const parts = line.split(/\s*-\s*|\s+/).filter(Boolean)
    if (parts.length === 1) id(parts[0])
    else if (parts.length === 2 && parts[0] !== parts[1]) edges.push([id(parts[0]), id(parts[1])])
    else return <InvalidNotice>«{line}» no es una arista «A-B».</InvalidNotice>
  }
  const m = parseIntegerIn(values.m, "El número de colores", 1, 8)
  if (names.length === 0 || names.length > MAX_COLORING_NODES || !m.ok) return <InvalidNotice>{!m.ok ? m.error : `El grafo debe tener entre 1 y ${MAX_COLORING_NODES} vértices.`}</InvalidNotice>
  return <Coloring names={names} edges={edges} m={m.value} />
}

function Queens({ n }: { n: number }) {
  const r = useMemo(() => nQueens(n), [n])
  return (
    <>
      <ResultCard label={`${n} reinas en un tablero ${n}×${n}`} value={`${r.solutions} solución${r.solutions === 1 ? "" : "es"}`} detail={r.first ? `Primera en orden lexicográfico: columnas ${r.first.map((c) => c + 1).join(", ")} (fila a fila).` : "No hay forma de colocarlas sin que se ataquen."} />
      <Cost nodes={r.nodes} unpruned={r.unprunedNodes} />
      {r.first && (
        <DataTable caption="Primera solución (Q = reina)" columns={["", ...Array.from({ length: n }, (_, c) => String(c + 1))]} rows={r.first.map((col, row) => ({ key: row, cells: [String(row + 1), ...Array.from({ length: n }, (_, c) => (c === col ? "Q" : "·"))] }))} />
      )}
      <Callout>Se coloca una reina por fila y se poda cada rama en cuanto una reina ataca a otra por columna o diagonal. El árbol completo tiene nⁿ hojas; con poda se visita una fracción minúscula.</Callout>
    </>
  )
}

function Subsets({ values, target }: { values: number[]; target: number }) {
  const r = useMemo(() => subsetSum(values, target), [values, target])
  return (
    <>
      <ResultCard label={`Subconjuntos con suma ${target}`} value={`${r.solutions.length} solución${r.solutions.length === 1 ? "" : "es"}`} detail="Se decide para cada valor si entra o no; se poda cuando la suma ya se pasa o cuando, con todo lo que queda, no llegaría al objetivo." />
      <Cost nodes={r.nodes} unpruned={r.unprunedNodes} />
      {r.solutions.length > 0 && <DataTable caption="Soluciones" columns={["#", "Valores", "Posiciones"]} rows={r.solutions.slice(0, 50).map((s, i) => ({ key: i, cells: [String(i + 1), s.map((k) => values[k]).join(" + ") || "(vacío)", s.map((k) => k + 1).join(", ")] }))} />}
    </>
  )
}

function Coloring({ names, edges, m }: { names: string[]; edges: [number, number][]; m: number }) {
  const r = useMemo(() => graphColoring(names.length, edges, m), [names, edges, m])
  return (
    <>
      <ResultCard label={`Coloreados válidos con ${m} colores`} value={r.count.toLocaleString("es-ES")} detail={r.first ? `El primero: ${names.map((nm, i) => `${nm} = ${r.first![i] + 1}`).join(", ")}.` : "No se puede colorear el grafo con tan pocos colores."} />
      <Cost nodes={r.nodes} unpruned={r.unprunedNodes} />
    </>
  )
}
