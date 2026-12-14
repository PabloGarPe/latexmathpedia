"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { GraphFields, useGraph } from "@/components/tools/graph-fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { NodeSelect, nodeIndex, pathText, StepNote } from "@/components/tools/network-parts"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Stepper } from "@/components/tools/stepper"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { diagramOf, type Graph } from "@/lib/tools/graphs/graph"
import { fordMooreBellman } from "@/lib/tools/networks/ford-moore-bellman"
import { dist } from "@/lib/tools/networks/format"
import { pathTo } from "@/lib/tools/networks/shortest"
import { stepIndex } from "@/lib/tools/structures/ops"

const DEFAULTS = {
  grafo: "S-A 1\nA-B 2\nB-C -5\nC-A 1\nC-T 3",
  formato: "aristas",
  dirigido: "si",
  origen: "",
  destino: "",
  paso: "",
}

export function FordMooreBellmanTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const graph = useGraph(values, true, { directed: true })
  const restart = (key: keyof typeof DEFAULTS, value: string) => {
    setValue(key, value)
    setValue("paso", "")
  }
  const names = graph.ok ? graph.value.names : []
  return (
    <ToolLayout
      inputs={
        <>
          <GraphFields values={values} setValue={(key, value) => restart(key as keyof typeof DEFAULTS, value)} error={graph.ok ? null : graph.error} weighted allowUndirected={false} rows={9} />
          {graph.ok && (
            <>
              <NodeSelect label="Origen" names={names} value={values.origen} onChange={(v) => restart("origen", v)} />
              <NodeSelect label="Destino" names={names} value={values.destino} onChange={(v) => restart("destino", v)} fallback={names.length - 1} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {graph.ok ? (
        <Results graph={graph.value} source={nodeIndex(names, values.origen)} target={nodeIndex(names, values.destino, names.length - 1)} paso={values.paso} onStep={(i) => setValue("paso", String(i))} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({ graph, source, target, paso, onStep }: { graph: Graph; source: number; target: number; paso: string; onStep: (i: number) => void }) {
  const run = useMemo(() => fordMooreBellman(graph, source), [graph, source])
  const name = (i: number) => graph.names[i]
  const count = run.steps.length
  const current = stepIndex(paso, count)
  const step = run.steps[current]
  const last = current === count - 1
  const cycle = run.negativeCycle
  const trace = cycle ? null : pathTo(run.predNode, run.predEdge, source, target)
  const total = run.dist[target]
  const showCycle = last && cycle
  const diagram = diagramOf(graph, {
    highlightedEdges: showCycle ? cycle.edges : last && trace ? trace.edges : step.predEdge.flatMap((e) => (e === null ? [] : [e])),
    highlightedNodes: showCycle ? cycle.nodes : last && trace ? trace.nodes : graph.names.flatMap((_, i) => (step.dist[i] < Infinity ? [i] : [])),
    colors: graph.names.map((_, i) => (step.changed.includes(i) ? (showCycle ? 3 : 2) : undefined)) as number[],
    nodeLabels: graph.names.map((n, i) => `${n}: ${dist(step.dist[i])}`),
  })
  return (
    <>
      <ResultCard
        statement={<span className="text-sm">Ford-Moore-Bellman desde {name(source)}, nivel a nivel.</span>}
        label={cycle ? "Hay un ciclo de coste negativo" : `Distancia mínima de ${name(source)} a ${name(target)}`}
        value={cycle ? `Coste ${dist(cycle.cost)}` : dist(total)}
        detail={
          cycle
            ? `Ciclo ${[...cycle.nodes, cycle.nodes[0]].map(name).join(" → ")}: cada vuelta resta ${dist(-cycle.cost)}, así que las distancias no tienen mínimo.`
            : trace
              ? `Camino: ${pathText(graph.names, trace.nodes)}.`
              : `No hay camino de ${name(source)} a ${name(target)}.`
        }
      />
      <Stepper count={count} index={current} onChange={onStep} />
      <StepNote title={current === 0 ? "Nivel 0" : `Nivel ${current} de ${count - 1}`}>{step.note}</StepNote>
      <GraphDrawing
        nodes={diagram.nodes}
        edges={diagram.edges}
        directed
        layout="layers"
        startId={name(source)}
        label={`Grafo con las distancias del nivel ${current}`}
        caption={
          showCycle
            ? "En rosa, los nodos que siguen mejorando; resaltado, el ciclo de coste negativo."
            : last && trace
              ? `Resaltado, el camino mínimo de ${name(source)} a ${name(target)}.`
              : "Cada nodo lleva su distancia en este nivel. Verde: mejora en este nivel. Los arcos resaltados son los predecesores actuales."
        }
      />
      <DataTable
        caption="Distancia de cada nodo en cada nivel (caminos de a lo sumo k arcos). En negrita, las que mejoran"
        columns={["Nivel", ...graph.names]}
        rows={run.steps.slice(0, current + 1).map((s) => ({
          key: s.level,
          highlighted: s.level === current,
          cells: [s.level, ...graph.names.map((_, j) => (s.changed.includes(j) ? <strong key={j}>{dist(s.dist[j])}</strong> : dist(s.dist[j])))],
        }))}
      />
      <StatGrid>
        <Stat label="Niveles calculados" value={count - 1} />
        <Stat label="Máximo sin ciclo negativo" value={`${graph.names.length - 1} niveles`} />
        <Stat label="Arcos" value={graph.edges.length} />
      </StatGrid>
    </>
  )
}
