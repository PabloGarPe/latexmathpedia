"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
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
import { minimumArborescence } from "@/lib/tools/networks/arborescence"
import { dist } from "@/lib/tools/networks/format"
import { stepIndex } from "@/lib/tools/structures/ops"

const DEFAULTS = {
  grafo: "R-A 10\nR-B 12\nA-B 2\nB-C 3\nC-A 4\nC-D 6\nR-D 20",
  formato: "aristas",
  dirigido: "si",
  raiz: "",
  paso: "",
}

export function ArborescenceTool({ initial }: ToolProps) {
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
          {graph.ok && <NodeSelect label="Raíz" names={names} value={values.raiz} onChange={(v) => restart("raiz", v)} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {graph.ok ? <Results graph={graph.value} root={nodeIndex(names, values.raiz)} paso={values.paso} onStep={(i) => setValue("paso", String(i))} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ graph, root, paso, onStep }: { graph: Graph; root: number; paso: string; onStep: (i: number) => void }) {
  const run = useMemo(() => minimumArborescence(graph, root), [graph, root])
  if (!run.ok) return <Callout tone="warning">{run.error}</Callout>
  const name = (i: number) => graph.names[i]
  const weight = (e: number) => graph.edges[e].weight ?? 1
  const count = run.steps.length
  const current = stepIndex(paso, count)
  const step = run.steps[current]
  const diagram = diagramOf(graph, {
    highlightedEdges: step.edges,
    highlightedNodes: [root],
    colors: graph.names.map((_, i) => (step.cycleNodes.includes(i) ? 3 : undefined)) as number[],
  })
  const title = { start: "Inicio", choose: "Arco de entrada más barato de cada nodo", contract: "Contracción del ciclo", expand: "Se deshace la contracción", done: "Resultado" }[step.kind]
  return (
    <>
      <ResultCard
        statement={<span className="text-sm">Arborescencia de coste mínimo con raíz {name(root)} (Chu-Liu/Edmonds).</span>}
        label="Coste mínimo"
        value={dist(run.cost)}
        detail={`${run.tree.length} arcos: ${run.tree.map((e) => `${name(graph.edges[e].from)}→${name(graph.edges[e].to)}`).join(", ")}. ${run.rounds === 1 ? "Sin ciclos que contraer." : `${run.rounds - 1} ${run.rounds === 2 ? "contracción" : "contracciones"} de ciclos.`}`}
      />
      <Stepper count={count} index={current} onChange={onStep} />
      <StepNote title={title}>{step.note}</StepNote>
      <GraphDrawing
        nodes={diagram.nodes}
        edges={diagram.edges}
        directed
        layout="layers"
        startId={name(root)}
        label={`Grafo con los arcos elegidos en el paso ${current}`}
        caption="Resaltados, los arcos elegidos en este paso (la raíz con trazo marcado). En rosa, los nodos de un ciclo que se contrae o se deshace."
      />
      <StatGrid>
        <Stat label="Rondas de elección" value={run.rounds} />
        <Stat label="Nodos" value={graph.names.length} />
        <Stat label="Arcos del árbol" value={run.tree.length} />
      </StatGrid>
      <DataTable
        caption="Arcos de la arborescencia"
        columns={["Arco", "Peso original"]}
        rows={run.tree.map((e) => ({ key: e, cells: [`${name(graph.edges[e].from)} → ${name(graph.edges[e].to)}`, dist(weight(e))] }))}
      />
    </>
  )
}
