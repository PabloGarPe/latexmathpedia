"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField } from "@/components/tools/fields"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { GraphFields, useGraph } from "@/components/tools/graph-fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { DistanceMatrix, NodeSelect, nodeIndex, pathText, StepNote } from "@/components/tools/network-parts"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Stepper } from "@/components/tools/stepper"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { diagramOf, type Graph } from "@/lib/tools/graphs/graph"
import { dist } from "@/lib/tools/networks/format"
import { bellmanFord, dijkstra, floyd, floydPath, pathTo, type PathTrace } from "@/lib/tools/networks/shortest"
import { stepIndex } from "@/lib/tools/structures/ops"

const DEFAULTS = {
  grafo: "A-B 7\nA-C 9\nA-F 14\nB-C 10\nB-D 15\nC-D 11\nC-F 2\nD-E 6\nE-F 9",
  formato: "aristas",
  dirigido: "no",
  metodo: "dijkstra",
  origen: "",
  destino: "",
  paso: "",
}

const METHODS = [
  { value: "dijkstra", label: "Dijkstra (pesos no negativos)" },
  { value: "bellman", label: "Bellman-Ford (admite pesos negativos)" },
  { value: "floyd", label: "Floyd-Warshall (todos los pares)" },
] as const

type Method = (typeof METHODS)[number]["value"]

export function ShortestPathsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const graph = useGraph(values, true)
  const method: Method = METHODS.some((m) => m.value === values.metodo) ? (values.metodo as Method) : "dijkstra"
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
          <GraphFields
            values={values}
            setValue={(key, value) => restart(key as keyof typeof DEFAULTS, value)}
            error={graph.ok ? null : graph.error}
            weighted
            rows={9}
          />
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
        <Results
          graph={graph.value}
          method={method}
          source={nodeIndex(names, values.origen)}
          target={nodeIndex(names, values.destino, names.length - 1)}
          paso={values.paso}
          onStep={(i) => setValue("paso", String(i))}
        />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

type LabelRun = {
  count: number
  dist: (step: number) => number[]
  note: (step: number) => string
  settled: (step: number) => boolean[]
  chosen: (step: number) => number | null
  updated: (step: number) => number[]
  treeEdges: (step: number) => number[]
  final: { dist: number[]; predNode: (number | null)[]; predEdge: (number | null)[] }
  cycle: { nodes: number[]; edges: number[]; cost: number } | null
}

function Results({ graph, method, source, target, paso, onStep }: { graph: Graph; method: Method; source: number; target: number; paso: string; onStep: (i: number) => void }) {
  const name = (i: number) => graph.names[i]
  const run = useMemo(() => {
    if (method === "dijkstra") {
      const result = dijkstra(graph, source)
      return result.ok ? { kind: "labels" as const, result } : { kind: "error" as const, error: result.error }
    }
    if (method === "bellman") return { kind: "bellman" as const, result: bellmanFord(graph, source) }
    return { kind: "floyd" as const, result: floyd(graph) }
  }, [graph, method, source])

  if (run.kind === "error") return <Callout tone="warning">{run.error}</Callout>

  if (run.kind === "floyd") {
    const { result } = run
    const current = stepIndex(paso, result.steps.length)
    const step = result.steps[current]
    const last = current === result.steps.length - 1
    const trace = last && result.negativeNodes.length === 0 ? floydPath(result.next, source, target) : null
    const total = result.dist[source][target]
    const diagram = diagramOf(graph, { highlightedEdges: trace ? edgesOfPath(graph, trace.nodes) : [], highlightedNodes: trace ? trace.nodes : [] })
    return (
      <>
        <ResultCard
          statement={<span className="text-sm">Floyd-Warshall: la distancia mínima entre todos los pares de nodos.</span>}
          label={result.negativeNodes.length ? "Hay ciclos de coste negativo" : `Distancia mínima de ${name(source)} a ${name(target)}`}
          value={result.negativeNodes.length ? `En ${result.negativeNodes.map(name).join(", ")}` : dist(total)}
          detail={
            result.negativeNodes.length
              ? "Un valor negativo en la diagonal indica un ciclo de coste negativo: las distancias de los nodos que pasan por él no están definidas."
              : trace
                ? `Camino: ${pathText(graph.names, trace.nodes)}.`
                : total === Infinity
                  ? `No hay camino de ${name(source)} a ${name(target)}.`
                  : undefined
          }
        />
        <Stepper count={result.steps.length} index={current} onChange={onStep} />
        <StepNote title={step.k === null ? "Matriz inicial" : `Paso ${current} de ${result.steps.length - 1}`}>{step.note}</StepNote>
        <DistanceMatrix
          names={graph.names}
          matrix={step.dist}
          marked={step.changed}
          negative={last ? result.negativeNodes : []}
          caption={step.k === null ? "Distancias directas." : `Distancias pasando como mucho por ${graph.names.slice(0, step.k + 1).join(", ")}. Las celdas marcadas son las que han mejorado.`}
        />
        <GraphDrawing
          nodes={diagram.nodes}
          edges={diagram.edges}
          directed={graph.directed}
          layout={graph.directed ? "layers" : "circle"}
          label="Grafo con el camino mínimo marcado"
          caption={trace ? `Camino mínimo de ${name(source)} a ${name(target)} en azul.` : "El camino mínimo aparece al llegar al último paso."}
        />
        <PathsTable graph={graph} source={source} dists={result.dist[source]} path={(j) => (result.negativeNodes.length ? null : floydPath(result.next, source, j))} />
      </>
    )
  }

  const labelRun: LabelRun =
    run.kind === "labels"
      ? {
          count: run.result.steps.length,
          dist: (i) => run.result.steps[i].dist,
          note: (i) => run.result.steps[i].note,
          settled: (i) => run.result.steps[i].settled,
          chosen: (i) => run.result.steps[i].chosen,
          updated: (i) => run.result.steps[i].updated,
          treeEdges: (i) => run.result.steps[i].predEdge.flatMap((e) => (e === null ? [] : [e])),
          final: run.result,
          cycle: null,
        }
      : {
          count: run.result.steps.length,
          dist: (i) => run.result.steps[i].dist,
          note: (i) => run.result.steps[i].note,
          settled: (i) => run.result.steps[i].settled,
          chosen: () => null,
          updated: (i) => run.result.steps[i].updated,
          treeEdges: (i) => run.result.steps[i].predEdge.flatMap((e) => (e === null ? [] : [e])),
          final: run.result,
          cycle: run.result.negativeCycle,
        }
  return <LabelResults graph={graph} method={method} source={source} target={target} run={labelRun} paso={paso} onStep={onStep} />
}

function edgesOfPath(graph: Graph, nodes: number[]): number[] {
  const edges: number[] = []
  for (let i = 0; i + 1 < nodes.length; i++) {
    const at = graph.edges.findIndex((e) => (e.from === nodes[i] && e.to === nodes[i + 1]) || (!graph.directed && e.from === nodes[i + 1] && e.to === nodes[i]))
    if (at >= 0) edges.push(at)
  }
  return edges
}

function LabelResults({ graph, method, source, target, run, paso, onStep }: { graph: Graph; method: Method; source: number; target: number; run: LabelRun; paso: string; onStep: (i: number) => void }) {
  const name = (i: number) => graph.names[i]
  const current = stepIndex(paso, run.count)
  const last = current === run.count - 1
  const trace: PathTrace | null = !run.cycle ? pathTo(run.final.predNode, run.final.predEdge, source, target) : null
  const total = run.final.dist[target]
  const stepDist = run.dist(current)
  const chosen = run.chosen(current)
  const settled = run.settled(current)
  const updated = run.updated(current)
  const colors = graph.names.map((_, i) => (i === chosen ? 1 : updated.includes(i) ? 2 : undefined)) as (number | undefined)[]
  const showCycle = last && run.cycle
  const highlightedEdges = showCycle ? run.cycle!.edges : last && trace ? trace.edges : run.treeEdges(current)
  const highlightedNodes = showCycle ? run.cycle!.nodes : last && trace ? trace.nodes : graph.names.flatMap((_, i) => (method === "dijkstra" ? (settled[i] ? [i] : []) : stepDist[i] < Infinity ? [i] : []))
  const diagram = diagramOf(graph, {
    colors: colors as number[],
    highlightedEdges,
    highlightedNodes,
    nodeLabels: graph.names.map((n, i) => `${n}: ${dist(stepDist[i])}`),
  })
  const label = method === "dijkstra" ? "Dijkstra" : "Bellman-Ford"
  const heading = current === 0 ? "Estado inicial" : `Paso ${current} de ${run.count - 1}`
  return (
    <>
      <ResultCard
        statement={<span className="text-sm">{label} desde {name(source)}{method === "bellman" ? ", pasada a pasada" : ""}.</span>}
        label={run.cycle ? "Hay un ciclo de coste negativo" : `Distancia mínima de ${name(source)} a ${name(target)}`}
        value={run.cycle ? `Coste ${dist(run.cycle.cost)}` : dist(total)}
        detail={
          run.cycle
            ? `Ciclo ${[...run.cycle.nodes, run.cycle.nodes[0]].map(name).join(" → ")}: cada vuelta resta ${dist(-run.cycle.cost)}, así que las distancias no tienen mínimo.`
            : trace
              ? `Camino: ${pathText(graph.names, trace.nodes)}.`
              : `No hay camino de ${name(source)} a ${name(target)}.`
        }
      />
      <Stepper count={run.count} index={current} onChange={onStep} />
      <StepNote title={heading}>{run.note(current)}</StepNote>
      <GraphDrawing
        nodes={diagram.nodes}
        edges={diagram.edges}
        directed={graph.directed}
        layout={graph.directed ? "layers" : "circle"}
        startId={name(source)}
        label={`Grafo con las etiquetas de distancia del paso ${current}`}
        caption={
          showCycle
            ? "En azul, el ciclo de coste negativo."
            : last && trace
              ? `En azul, el camino mínimo de ${name(source)} a ${name(target)}.`
              : `${method === "dijkstra" ? "Trazo azul: nodos ya fijados." : "Trazo azul: nodos ya alcanzados."} Ámbar: el nodo que se trata. Verde: etiqueta que acaba de mejorar. Las aristas azules forman el árbol de caminos.`
        }
      />
      <StatGrid>
        <Stat label="Nodos alcanzables" value={`${run.final.dist.filter((d) => d < Infinity).length} de ${graph.names.length}`} />
        <Stat label={graph.directed ? "Arcos" : "Aristas"} value={graph.edges.length} />
        {method === "bellman" && <Stat label="Pasadas hechas" value={run.count - 1} />}
      </StatGrid>
      {!run.cycle && <PathsTable graph={graph} source={source} dists={run.final.dist} path={(j) => pathTo(run.final.predNode, run.final.predEdge, source, j)} />}
    </>
  )
}

function PathsTable({ graph, source, dists, path }: { graph: Graph; source: number; dists: number[]; path: (j: number) => PathTrace | null }) {
  return (
    <DataTable
      caption={`Camino mínimo de ${graph.names[source]} a cada nodo`}
      columns={["Nodo", "Distancia", "Camino"]}
      rows={graph.names.map((n, j) => {
        const found = dists[j] === Infinity ? null : path(j)
        return { key: n, cells: [n, dist(dists[j]), found ? pathText(graph.names, found.nodes) : "—"] }
      })}
    />
  )
}
