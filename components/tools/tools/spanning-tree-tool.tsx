"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField } from "@/components/tools/fields"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { GraphFields, useGraph } from "@/components/tools/graph-fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { NodeSelect, nodeIndex, StepNote } from "@/components/tools/network-parts"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Stepper } from "@/components/tools/stepper"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { diagramOf, type Graph } from "@/lib/tools/graphs/graph"
import { dist } from "@/lib/tools/networks/format"
import { kruskal, prim } from "@/lib/tools/networks/spanning"
import { stepIndex } from "@/lib/tools/structures/ops"

const DEFAULTS = {
  grafo: "A-B 7\nA-D 5\nB-C 8\nB-D 9\nB-E 7\nC-E 5\nD-E 15\nD-F 6\nE-F 8\nE-G 9\nF-G 11",
  formato: "aristas",
  dirigido: "no",
  metodo: "kruskal",
  raiz: "",
  paso: "",
}

const METHODS = [
  { value: "kruskal", label: "Kruskal (ordena las aristas)" },
  { value: "prim", label: "Prim (crece desde un nodo)" },
] as const

export function SpanningTreeTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const graph = useGraph(values, true, { directed: false })
  const method = values.metodo === "prim" ? "prim" : "kruskal"
  const restart = (key: keyof typeof DEFAULTS, value: string) => {
    setValue(key, value)
    setValue("paso", "")
  }
  const names = graph.ok ? graph.value.names : []
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Algoritmo" value={method} onChange={(v) => restart("metodo", v)} options={METHODS} />
          <GraphFields values={values} setValue={(key, value) => restart(key as keyof typeof DEFAULTS, value)} error={graph.ok ? null : graph.error} weighted allowUndirected={false} rows={9} />
          {graph.ok && method === "prim" && <NodeSelect label="Nodo de partida" names={names} value={values.raiz} onChange={(v) => restart("raiz", v)} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {graph.ok ? <Results graph={graph.value} method={method} start={nodeIndex(names, values.raiz)} paso={values.paso} onStep={(i) => setValue("paso", String(i))} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ graph, method, start, paso, onStep }: { graph: Graph; method: "prim" | "kruskal"; start: number; paso: string; onStep: (i: number) => void }) {
  const run = useMemo(() => (method === "prim" ? prim(graph, start) : kruskal(graph)), [graph, method, start])
  const name = (i: number) => graph.names[i]
  const edgeName = (e: number) => `${name(graph.edges[e].from)}–${name(graph.edges[e].to)}`
  const weight = (e: number) => graph.edges[e].weight ?? 1
  const count = run.steps.length
  const current = stepIndex(paso, count)
  const step = run.steps[current]
  const last = current === count - 1
  const connected = method === "prim" ? (run as ReturnType<typeof prim>).spansAll : (run as ReturnType<typeof kruskal>).components === 1
  const treeEdges = step.treeEdges
  const examined = method === "kruskal" ? (step as ReturnType<typeof kruskal>["steps"][number]).edge : null
  const rejected = method === "kruskal" && examined !== null && (step as ReturnType<typeof kruskal>["steps"][number]).accepted === false
  const candidates = method === "prim" ? (step as ReturnType<typeof prim>["steps"][number]).candidates : []
  const inTree = method === "prim" ? (step as ReturnType<typeof prim>["steps"][number]).inTree : null
  const diagram = diagramOf(graph, {
    highlightedEdges: treeEdges,
    highlightedNodes: inTree ? graph.names.flatMap((_, i) => (inTree[i] ? [i] : [])) : [],
    colors: method === "prim" ? (graph.names.map((_, i) => ((step as ReturnType<typeof prim>["steps"][number]).node === i ? 1 : undefined)) as number[]) : undefined,
    edgeLabels: Object.fromEntries(
      graph.edges.flatMap((edge, i) => {
        const text = dist(weight(i))
        return [[i, rejected && examined === i ? `${text} ✕` : examined === i ? `${text} ✓` : candidates.includes(i) ? `${text} ?` : text]]
      }),
    ),
  })
  const order = method === "kruskal" ? (run as ReturnType<typeof kruskal>).order : []
  const nextToExamine = method === "kruskal" ? run.steps.slice(1, current + 1).length : 0
  const treeRows = run.treeEdges.map((e, k) => ({ key: e, cells: [k + 1, edgeName(e), dist(weight(e))], highlighted: treeEdges.includes(e) }))
  return (
    <>
      <ResultCard
        statement={<span className="text-sm">Árbol de expansión de coste mínimo con {method === "prim" ? `Prim desde ${name(start)}` : "Kruskal"}.</span>}
        label={connected ? "Coste mínimo del árbol" : "Bosque de expansión (el grafo no es conexo)"}
        value={dist(run.total)}
        detail={`${run.treeEdges.length} ${run.treeEdges.length === 1 ? "arista" : "aristas"}: ${run.treeEdges.map(edgeName).join(", ") || "ninguna"}.`}
      />
      {!connected && (
        <Callout tone="warning">
          {method === "prim" ? `Prim solo cubre la componente de ${name(start)}.` : "Hay varias componentes conexas, así que no existe un árbol que las una todas: Kruskal devuelve un bosque, con un árbol mínimo por componente."}
        </Callout>
      )}
      <Stepper count={count} index={current} onChange={onStep} />
      <StepNote title={current === 0 ? "Inicio" : last ? "Resultado" : `Paso ${current} de ${count - 2}`}>{step.note}</StepNote>
      <GraphDrawing
        nodes={diagram.nodes}
        edges={diagram.edges}
        directed={false}
        layout="circle"
        label={`Grafo con el árbol del paso ${current}`}
        caption={
          method === "prim"
            ? "Azul: nodos y aristas ya en el árbol. Una «?» marca las aristas candidatas (las que salen del árbol); ámbar, el último nodo que ha entrado."
            : "Azul: aristas del árbol. «✓» la arista aceptada en este paso y «✕» la descartada por cerrar un ciclo."
        }
      />
      <StatGrid>
        <Stat label="Coste hasta aquí" value={dist(step.total)} />
        <Stat label="Aristas en el árbol" value={`${treeEdges.length} de ${graph.names.length - 1}`} />
        <Stat label="Nodos" value={graph.names.length} />
      </StatGrid>
      {method === "kruskal" && (
        <DataTable
          caption="Aristas por orden de peso: se acepta la que une dos componentes distintas"
          columns={["Arista", "Peso", "Decisión"]}
          rows={order.map((e, k) => {
            const done = k < nextToExamine
            const decision = run.steps[k + 1]
            const text = !done ? "—" : decision && "accepted" in decision && decision.edge === e ? (decision.accepted ? "se acepta" : "cierra un ciclo") : "no hace falta"
            return { key: e, highlighted: k + 1 === current, cells: [edgeName(e), dist(weight(e)), text] }
          })}
        />
      )}
      <DataTable caption="Aristas del árbol, en el orden en que entran" columns={["N.º", "Arista", "Peso"]} rows={treeRows} />
    </>
  )
}
