"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField } from "@/components/tools/fields"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { GraphFields, useGraph } from "@/components/tools/graph-fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { NodeSelect, nodeIndex, StepNote } from "@/components/tools/network-parts"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Callout } from "@/components/tools/callout"
import { Stepper } from "@/components/tools/stepper"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { diagramOf, type Graph } from "@/lib/tools/graphs/graph"
import { maxFlow, minCut, type Strategy } from "@/lib/tools/networks/flow"
import { stepIndex } from "@/lib/tools/structures/ops"

const DEFAULTS = {
  grafo: "s-v1 16\ns-v2 13\nv2-v1 4\nv1-v3 12\nv3-v2 9\nv2-v4 14\nv4-v3 7\nv3-t 20\nv4-t 4",
  formato: "aristas",
  dirigido: "si",
  origen: "",
  destino: "",
  busqueda: "bfs",
  paso: "",
}

const STRATEGIES = [
  { value: "bfs", label: "En anchura (camino con menos arcos)" },
  { value: "dfs", label: "En profundidad" },
] as const

export function MaxFlowTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const graph = useGraph(values, true, { directed: true, edgeListOnly: true })
  const strategy: Strategy = values.busqueda === "dfs" ? "dfs" : "bfs"
  const restart = (key: keyof typeof DEFAULTS, value: string) => {
    setValue(key, value)
    setValue("paso", "")
  }
  const names = graph.ok ? graph.value.names : []
  return (
    <ToolLayout
      inputs={
        <>
          <GraphFields
            values={values}
            setValue={(key, value) => restart(key as keyof typeof DEFAULTS, value)}
            error={graph.ok ? null : graph.error}
            weighted
            allowUndirected={false}
            allowMatrix={false}
            weightHint="5 (con su capacidad)"
            rows={9}
          />
          {graph.ok && (
            <>
              <NodeSelect label="Origen (fuente)" names={names} value={values.origen} onChange={(v) => restart("origen", v)} />
              <NodeSelect label="Destino (sumidero)" names={names} value={values.destino} onChange={(v) => restart("destino", v)} fallback={names.length - 1} />
            </>
          )}
          <SelectField label="Cómo se busca el camino de aumento" value={strategy} onChange={(v) => restart("busqueda", v)} options={STRATEGIES} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {graph.ok ? (
        <Results graph={graph.value} source={nodeIndex(names, values.origen)} sink={nodeIndex(names, values.destino, names.length - 1)} strategy={strategy} paso={values.paso} onStep={(i) => setValue("paso", String(i))} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({ graph, source, sink, strategy, paso, onStep }: { graph: Graph; source: number; sink: number; strategy: Strategy; paso: string; onStep: (i: number) => void }) {
  const run = useMemo(() => maxFlow(graph, source, sink, strategy), [graph, source, sink, strategy])
  if (!run.ok) return <Callout tone="warning">{run.error}</Callout>
  const name = (i: number) => graph.names[i]
  const count = run.steps.length
  const current = stepIndex(paso, count)
  const step = run.steps[current]
  const last = current === count - 1
  const onPath = step.arcs.map((arc) => arc.edge)
  const cut = minCut(graph, run)
  // En el último paso se marca el corte mínimo: S (alcanzable desde el origen en la red residual) y T.
  const diagram = diagramOf(graph, {
    highlightedEdges: last ? cut.edges : onPath,
    highlightedNodes: last ? [] : (step.nodes ?? []),
    colors: graph.names.map((_, i) => (last ? (cut.source.includes(i) ? 0 : 3) : i === source ? 1 : i === sink ? 2 : undefined)) as number[],
    edgeLabels: Object.fromEntries(graph.edges.map((_, i) => [i, `${step.flow[i]}/${run.capacity[i]}`])),
  })
  const saturated = graph.edges.filter((_, i) => step.flow[i] === run.capacity[i] && run.capacity[i] > 0).length
  return (
    <>
      <ResultCard
        statement={<span className="text-sm">Flujo máximo de {name(source)} a {name(sink)} con caminos de aumento {strategy === "bfs" ? "en anchura (Edmonds-Karp)" : "en profundidad"}.</span>}
        label="Flujo máximo"
        value={String(run.value)}
        detail={
          <>
            Se alcanza con {count - 2} {count - 2 === 1 ? "camino de aumento" : "caminos de aumento"}. Corte mínimo: S = {"{"}
            {cut.source.map(name).join(", ")}
            {"}"}, T = {"{"}
            {cut.sink.map(name).join(", ")}
            {"}"}, de capacidad {cut.capacity} (la misma cifra).
          </>
        }
      />
      <Stepper count={count} index={current} onChange={onStep} />
      <StepNote title={current === 0 ? "Flujo inicial" : last ? "Resultado" : `Camino de aumento ${current} de ${count - 2}`}>{step.note}</StepNote>
      <GraphDrawing
        nodes={diagram.nodes}
        edges={diagram.edges}
        directed
        layout="layers"
        startId={name(source)}
        label={`Red con el flujo del paso ${current}`}
        caption={
          last
            ? `Corte mínimo: los nodos azul claro (S) se alcanzan desde ${name(source)} en la red residual y los rosas (T) no. Los arcos de S a T, resaltados, están saturados y suman ${cut.capacity}.`
            : "Cada arco muestra flujo/capacidad. Resaltado: el camino de aumento de este paso. Ámbar: el origen. Verde: el destino."
        }
      />
      <StatGrid>
        <Stat label="Valor del flujo hasta aquí" value={String(step.value)} />
        <Stat label="Arcos saturados" value={`${saturated} de ${graph.edges.length}`} />
        {last ? <Stat label="Capacidad del corte mínimo" value={String(cut.capacity)} /> : <Stat label="Camino de este paso" value={step.amount > 0 ? `+${step.amount}` : "—"} />}
      </StatGrid>
      <DataTable
        caption="Flujo por arco en este paso"
        columns={["Arco", "Flujo", "Capacidad", "Libre"]}
        rows={graph.edges.map((edge, i) => ({
          key: i,
          highlighted: onPath.includes(i),
          cells: [`${name(edge.from)} → ${name(edge.to)}`, step.flow[i], run.capacity[i], run.capacity[i] - step.flow[i]],
        }))}
      />
    </>
  )
}
