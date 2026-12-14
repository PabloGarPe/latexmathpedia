"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { SelectField } from "@/components/tools/fields"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { GraphFields, useGraph } from "@/components/tools/graph-fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { euler, hamilton, MAX_HAMILTON_NODES } from "@/lib/tools/discrete/euler-hamilton"
import { diagramOf, nodeList, type Graph } from "@/lib/tools/graphs/graph"

const VIEWS = [
  { value: "euler", label: "Recorrido euleriano" },
  { value: "hamilton", label: "Ciclo o camino hamiltoniano" },
] as const

const DEFAULTS = { grafo: "A-B\nB-C\nC-D\nD-A\nA-C", formato: "aristas", dirigido: "no", ver: "euler" }

export function EulerHamiltonTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const graph = useGraph(values)
  const view = values.ver === "hamilton" ? "hamilton" : "euler"
  return (
    <ToolLayout
      inputs={
        <>
          <GraphFields values={values} setValue={setValue} error={graph.ok ? null : graph.error} />
          <SelectField label="Resaltar en el dibujo" value={view} onChange={(v) => setValue("ver", v)} options={VIEWS} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {graph.ok ? <Results graph={graph.value} view={view} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

const arrow = (graph: Graph) => (graph.directed ? " → " : " – ")

function Results({ graph, view }: { graph: Graph; view: "euler" | "hamilton" }) {
  const eulerRun = useMemo(() => euler(graph), [graph])
  const small = graph.names.length <= MAX_HAMILTON_NODES
  const hamiltonRun = useMemo(() => (small ? hamilton(graph) : null), [graph, small])
  const sep = arrow(graph)

  // Aristas del recorrido que se resalta y su número de orden.
  const highlightedEdges: number[] = []
  const edgeLabels: Record<number, string> = {}
  const highlightedNodes: number[] = []
  if (view === "euler" && eulerRun.kind !== "none") {
    eulerRun.edgeOrder.forEach((index, step) => {
      highlightedEdges.push(index)
      edgeLabels[index] = edgeLabels[index] ? `${edgeLabels[index]}, ${step + 1}` : String(step + 1)
    })
    highlightedNodes.push(eulerRun.path[0])
  } else if (view === "hamilton" && hamiltonRun) {
    const route = hamiltonRun.cycle ?? hamiltonRun.path
    route?.forEach((node, step) => {
      if (step === 0) return
      const previous = route[step - 1]
      const index = graph.edges.findIndex(
        (edge) => (edge.from === previous && edge.to === node) || (!graph.directed && edge.from === node && edge.to === previous),
      )
      if (index >= 0) {
        highlightedEdges.push(index)
        edgeLabels[index] = String(step)
      }
    })
    if (route) highlightedNodes.push(route[0])
  }
  const diagram = diagramOf(graph, { highlightedEdges, edgeLabels, highlightedNodes })

  const eulerTitle =
    eulerRun.kind === "circuit"
      ? "Tiene circuito euleriano"
      : eulerRun.kind === "trail"
        ? "Tiene camino euleriano (no cerrado)"
        : "No tiene recorrido euleriano"
  const hamiltonTitle = !hamiltonRun
    ? "Grafo demasiado grande"
    : hamiltonRun.cycle
      ? "Tiene ciclo hamiltoniano"
      : hamiltonRun.path
        ? "Tiene camino hamiltoniano (no cerrado)"
        : hamiltonRun.incomplete
          ? "No se ha encontrado"
          : "No tiene camino hamiltoniano"
  const write = (path: number[]) => path.map((i) => graph.names[i]).join(sep)

  return (
    <>
      <ResultCard
        label="Euler: recorrer todas las aristas una sola vez"
        value={eulerTitle}
        detail={eulerRun.kind !== "none" ? `${eulerRun.kind === "circuit" ? "Circuito" : "Camino"}: ${write(eulerRun.path)}` : undefined}
      />
      <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        {eulerRun.reasons.map((reason) => (
          <li key={reason}>{reason}</li>
        ))}
      </ul>
      <ResultCard
        peek={false}
        label="Hamilton: pasar por todos los nodos una sola vez"
        value={hamiltonTitle}
        detail={
          !hamiltonRun
            ? `La búsqueda se hace hasta ${MAX_HAMILTON_NODES} nodos (el problema es NP-completo); aquí hay ${graph.names.length}.`
            : hamiltonRun.cycle
              ? `Ciclo: ${write(hamiltonRun.cycle)}`
              : hamiltonRun.path
                ? `Camino: ${write(hamiltonRun.path)}. No se puede cerrar para formar un ciclo.`
                : hamiltonRun.incomplete
                  ? "La búsqueda se cortó por tardar demasiado, así que no se puede asegurar que no exista."
                  : "La búsqueda exhaustiva por vuelta atrás no encuentra ningún camino que pase por todos los nodos."
        }
      />
      <StatGrid>
        <Stat label="Nodos" value={graph.names.length} />
        <Stat label={graph.directed ? "Arcos" : "Aristas"} value={graph.edges.length} />
        <Stat
          label={graph.directed ? "Nodos con entrada ≠ salida" : "Nodos de grado impar"}
          value={eulerRun.oddNodes.length === 0 ? "ninguno" : nodeList(graph, eulerRun.oddNodes)}
        />
        {hamiltonRun && <Stat label="Pasos de la búsqueda" value={hamiltonRun.steps.toLocaleString("es-ES")} />}
      </StatGrid>
      <GraphDrawing
        nodes={diagram.nodes}
        edges={diagram.edges}
        directed={graph.directed}
        layout="circle"
        label={view === "euler" ? "Grafo con el recorrido euleriano numerado" : "Grafo con el recorrido hamiltoniano numerado"}
        caption={
          highlightedEdges.length > 0
            ? `${view === "euler" ? "Recorrido euleriano" : "Recorrido hamiltoniano"} en negrita, con el orden en que se recorre cada arista; el primer nodo está resaltado.`
            : view === "euler"
              ? "No hay recorrido euleriano que resaltar."
              : "No hay recorrido hamiltoniano que resaltar."
        }
      />
      <Steps title="Cómo se decide a mano">
        <p>
          <strong>Euler.</strong> Un grafo conexo (ignorando los nodos aislados) tiene un circuito euleriano si todos los grados son pares, y un camino
          euleriano si exactamente dos son impares: empieza en uno y acaba en el otro. En un grafo dirigido, el circuito pide grado de entrada = grado de salida
          en todos los nodos, y el camino, que un nodo tenga una salida de más y otro una entrada de más. Para construirlo se usa el algoritmo de Hierholzer: se
          avanza por aristas sin recorrer hasta volver a un nodo sin salida y se van cosiendo los ciclos.
        </p>
        <p>
          <strong>Hamilton.</strong> No hay una condición que lo caracterice. Se busca por vuelta atrás: se extiende el camino con un nodo adyacente sin visitar
          y, si se atasca, se retrocede. Que cada grado sea al menos n/2 (Dirac) es una condición suficiente para el ciclo, no necesaria.
        </p>
      </Steps>
    </>
  )
}
