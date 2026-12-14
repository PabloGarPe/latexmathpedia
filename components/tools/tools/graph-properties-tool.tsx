"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField } from "@/components/tools/fields"
import { GraphFields, useGraph } from "@/components/tools/graph-fields"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MatrixTable } from "@/components/tools/matrix-table"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { degreeSummary, reachabilityByPowers, stronglyConnected, warshall } from "@/lib/tools/discrete/graph-properties"
import { adjacencyMatrix, connectedComponents, diagramOf, nodeList, type Graph } from "@/lib/tools/graphs/graph"

const METHODS = [
  { value: "potencias", label: "Potencias booleanas de la matriz" },
  { value: "warshall", label: "Algoritmo de Warshall" },
] as const

const DEFAULTS = { grafo: "1->2\n2->3\n3->1\n3->4\n4->5", formato: "aristas", dirigido: "si", metodo: "warshall" }

export function GraphPropertiesTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const graph = useGraph(values)
  return (
    <ToolLayout
      inputs={
        <>
          <GraphFields values={values} setValue={setValue} error={graph.ok ? null : graph.error} />
          <SelectField
            label="Matriz de accesibilidad con"
            value={values.metodo === "potencias" ? "potencias" : "warshall"}
            onChange={(v) => setValue("metodo", v)}
            options={METHODS}
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {graph.ok ? <Results graph={graph.value} method={values.metodo === "potencias" ? "potencias" : "warshall"} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

const yesNo = (value: boolean) => (value ? "sí" : "no")

function Results({ graph, method }: { graph: Graph; method: "potencias" | "warshall" }) {
  const summary = useMemo(() => degreeSummary(graph), [graph])
  const matrix = useMemo(() => adjacencyMatrix(graph), [graph])
  const powers = useMemo(() => reachabilityByPowers(graph), [graph])
  const warshallRun = useMemo(() => warshall(graph), [graph])
  const components = useMemo(() => connectedComponents(graph), [graph])
  const reachability = warshallRun.reachability
  const strong = useMemo(() => (graph.directed ? stronglyConnected(graph, reachability) : []), [graph, reachability])
  const diagram = diagramOf(graph)
  const n = graph.names.length
  const loops = graph.edges.filter((edge) => edge.from === edge.to).length
  const everything = reachability.every((row) => row.every(Boolean))
  const strongOne = graph.directed ? strong.length === 1 : components.length === 1

  return (
    <>
      <ResultCard
        label={
          graph.directed
            ? strongOne
              ? "Fuertemente conexo"
              : components.length === 1
                ? "Débilmente conexo, no fuertemente"
                : "No conexo"
            : components.length === 1
              ? "Conexo"
              : "No conexo"
        }
        value={
          graph.directed
            ? `${strong.length} ${strong.length === 1 ? "componente fuertemente conexa" : "componentes fuertemente conexas"}`
            : `${components.length} ${components.length === 1 ? "componente conexa" : "componentes conexas"}`
        }
        detail={
          graph.directed
            ? `Componentes: ${strong.map((component) => `{${nodeList(graph, component)}}`).join(" · ")}. Cada nodo alcanza a todos los de su componente y a ninguno más que también lo alcance.`
            : `Componentes: ${components.map((component) => `{${nodeList(graph, component)}}`).join(" · ")}.`
        }
      />
      <StatGrid>
        <Stat label="Nodos" value={n} />
        <Stat label={graph.directed ? "Arcos" : "Aristas"} value={graph.edges.length} />
        <Stat label="Bucles" value={loops} />
        <Stat label="Grado mínimo / máximo" value={`${summary.min} / ${summary.max}`} />
        <Stat label="Regular" value={summary.regular === null ? "no" : `sí (${summary.regular})`} />
        <Stat label="Alcanza a todos" value={yesNo(everything)} />
      </StatGrid>
      <GraphDrawing
        nodes={diagram.nodes}
        edges={diagram.edges}
        directed={graph.directed}
        layout="circle"
        label="Grafo"
        caption={graph.directed ? "Grafo dirigido." : "Grafo no dirigido."}
      />
      <DataTable
        caption={
          graph.directed
            ? `Grados: la suma de los grados de entrada (${summary.rows.reduce((a, r) => a + r.inDegree, 0)}) es igual a la de salida y a los ${graph.edges.length} arcos.`
            : `Grados: su suma es ${summary.sum} = 2 · ${graph.edges.length} (lema del apretón de manos; un bucle suma 2).`
        }
        columns={graph.directed ? ["Nodo", "Entrada", "Salida", "Grado total"] : ["Nodo", "Grado"]}
        rows={summary.rows.map((row) => ({
          key: row.node,
          cells: graph.directed ? [graph.names[row.node], row.inDegree, row.outDegree, row.degree] : [graph.names[row.node], row.degree],
        }))}
      />
      <p className="text-sm text-muted-foreground">
        Secuencia de grados: <span className="font-mono">({summary.sequence.join(", ")})</span>
        {summary.isolated.length > 0 && <>. Nodos aislados: {nodeList(graph, summary.isolated)}.</>}
      </p>
      <MatrixTable names={graph.names} matrix={matrix} caption="Matriz de adyacencia A" />
      <MatrixTable
        names={graph.names}
        matrix={reachability}
        caption={`Matriz de accesibilidad: un 1 en (i, j) indica que hay un camino de longitud 1 o más de ${graph.directed ? "i a j" : "i a j (y de j a i)"}. Un 1 en la diagonal significa que el nodo está en un ciclo.`}
      />
      {method === "potencias" ? (
        <Steps title={`Potencias booleanas (${powers.steps.length})`}>
          <p>
            Aᵏ tiene un 1 en (i, j) si hay un camino de exactamente k pasos. La unión A ∨ A² ∨ … ∨ Aᵏ se detiene cuando ya no aparecen caminos nuevos (como
            mucho k = n).
          </p>
          {powers.steps.map((step) => (
            <div key={step.k} className="space-y-2">
              <MatrixTable
                names={graph.names}
                matrix={step.power}
                caption={`A^${step.k} (caminos de exactamente ${step.k} ${step.k === 1 ? "paso" : "pasos"})`}
              />
              {step.k > 1 && <MatrixTable names={graph.names} matrix={step.accumulated} caption={`A ∨ … ∨ A^${step.k} (acumulada)`} />}
            </div>
          ))}
        </Steps>
      ) : (
        <Steps title={`Algoritmo de Warshall (${warshallRun.steps.length} pasos)`}>
          <p>
            En el paso k se permite pasar por los nodos 1…k: W[i][j] pasa a 1 si ya valía 1, o si W[i][k] = 1 y W[k][j] = 1. Cada paso cuesta n² y el total n³.
            Se marcan las celdas que cambian.
          </p>
          {warshallRun.steps.map((step) => (
            <MatrixTable
              key={step.k}
              names={graph.names}
              matrix={step.matrix}
              marked={step.added}
              caption={`Paso ${step.k + 1}, k = ${graph.names[step.k]}: ${step.added.length === 0 ? "no cambia nada" : `se añaden ${step.added.map(([i, j]) => `(${graph.names[i]}, ${graph.names[j]})`).join(", ")}`}.`}
            />
          ))}
        </Steps>
      )}
    </>
  )
}
