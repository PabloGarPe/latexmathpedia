"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField } from "@/components/tools/fields"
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
import { minimumCostFlow } from "@/lib/tools/networks/mincost-flow"
import { parseNumber } from "@/lib/tools/parse-number"
import { stepIndex } from "@/lib/tools/structures/ops"

const DEFAULTS = {
  grafo: "s-a 4 2\ns-b 2 2\na-b 2 1\na-t 3 6\nb-t 5 3",
  formato: "aristas",
  dirigido: "si",
  origen: "",
  destino: "",
  valor: "5",
  paso: "",
}

export function MinCostFlowTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const graph = useGraph(values, true, { directed: true, edgeListOnly: true, weightCount: 2 })
  const restart = (key: keyof typeof DEFAULTS, value: string) => {
    setValue(key, value)
    setValue("paso", "")
  }
  const names = graph.ok ? graph.value.names : []
  const wanted = values.valor.trim() === "" ? null : parseNumber(values.valor)
  const wantedError = values.valor.trim() !== "" && (wanted === null || !Number.isInteger(wanted) || wanted < 0) ? "Escribe un entero no negativo (o déjalo vacío para el flujo máximo)." : null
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
            weightHint="5 2 (capacidad y coste por unidad)"
            rows={9}
          />
          {graph.ok && (
            <>
              <NodeSelect label="Origen" names={names} value={values.origen} onChange={(v) => restart("origen", v)} />
              <NodeSelect label="Destino" names={names} value={values.destino} onChange={(v) => restart("destino", v)} fallback={names.length - 1} />
            </>
          )}
          <NumberField label="Flujo a enviar" value={values.valor} onChange={(v) => restart("valor", v)} error={wantedError} hint="Vacío: el máximo posible." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {graph.ok && !wantedError ? (
        <Results graph={graph.value} source={nodeIndex(names, values.origen)} sink={nodeIndex(names, values.destino, names.length - 1)} wanted={wanted} paso={values.paso} onStep={(i) => setValue("paso", String(i))} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({ graph, source, sink, wanted, paso, onStep }: { graph: Graph; source: number; sink: number; wanted: number | null; paso: string; onStep: (i: number) => void }) {
  const run = useMemo(() => minimumCostFlow(graph, source, sink, wanted), [graph, source, sink, wanted])
  if (!run.ok) return <Callout tone="warning">{run.error}</Callout>
  const name = (i: number) => graph.names[i]
  const count = run.steps.length
  const current = stepIndex(paso, count)
  const step = run.steps[current]
  const last = current === count - 1
  const cycleEdges = step.cycle ? step.cycle.arcs.map((arc) => arc.edge) : []
  const diagram = diagramOf(graph, {
    highlightedEdges: cycleEdges,
    highlightedNodes: step.cycle ? step.cycle.nodes : [],
    colors: graph.names.map((_, i) => (i === source ? 1 : i === sink ? 2 : undefined)) as number[],
    edgeLabels: Object.fromEntries(graph.edges.map((_, i) => [i, `${step.flow[i]}/${run.capacity[i]} (${dist(run.costs[i])})`])),
  })
  const title = step.kind === "initial" ? "Flujo inicial" : step.kind === "final" ? "Resultado" : `Ciclo cancelado ${current} de ${count - 2}`
  return (
    <>
      <ResultCard
        statement={<span className="text-sm">Enviar {run.value} {run.value === 1 ? "unidad" : "unidades"} de {name(source)} a {name(sink)} al menor coste (algoritmo de Klein).</span>}
        label={last ? "Coste mínimo" : "Coste del flujo en este paso"}
        value={dist(step.cost)}
        detail={last ? `Se parte de un flujo de coste ${dist(run.steps[0].cost)} y se cancelan ${count - 2} ${count - 2 === 1 ? "ciclo" : "ciclos"} de coste negativo.` : `El mínimo, ${dist(run.cost)}, se alcanza en el último paso.`}
      />
      <Stepper count={count} index={current} onChange={onStep} />
      <StepNote title={title}>{step.note}</StepNote>
      <GraphDrawing
        nodes={diagram.nodes}
        edges={diagram.edges}
        directed
        layout="layers"
        startId={name(source)}
        label={`Red con el flujo del paso ${current}`}
        caption="Cada arco muestra flujo/capacidad y, entre paréntesis, el coste por unidad. Resaltado: el ciclo que se cancela en este paso. Ámbar: el origen. Verde: el destino."
      />
      <StatGrid>
        <Stat label="Flujo enviado" value={run.value} />
        <Stat label="Flujo máximo de la red" value={run.maxValue} />
        <Stat label="Ahorro hasta aquí" value={dist(run.steps[0].cost - step.cost)} />
      </StatGrid>
      <DataTable
        caption="Flujo por arco en este paso"
        columns={["Arco", "Flujo", "Capacidad", "Coste unitario", "Coste"]}
        rows={graph.edges.map((edge, i) => ({
          key: i,
          highlighted: cycleEdges.includes(i),
          cells: [`${name(edge.from)} → ${name(edge.to)}`, step.flow[i], run.capacity[i], dist(run.costs[i]), dist(step.flow[i] * run.costs[i])],
        }))}
      />
    </>
  )
}
