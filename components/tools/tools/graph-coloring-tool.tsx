"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField } from "@/components/tools/fields"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { GraphFields, useGraph } from "@/components/tools/graph-fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { bipartite, chromaticNumber, greedyColoring, MAX_CHROMATIC_NODES, maxClique, type GreedyOrder } from "@/lib/tools/discrete/coloring"
import { degreeSummary } from "@/lib/tools/discrete/graph-properties"
import { diagramOf, nodeList, type Graph } from "@/lib/tools/graphs/graph"

const ORDERS = [
  { value: "natural", label: "El orden en que escribes los nodos" },
  { value: "grado", label: "De mayor a menor grado (Welsh–Powell)" },
] as const

const SHOWN = [
  { value: "exacto", label: "Coloreado óptimo" },
  { value: "voraz", label: "Coloreado voraz" },
  { value: "bipartito", label: "Los dos lados (bipartito)" },
] as const

type Shown = (typeof SHOWN)[number]["value"]

const DEFAULTS = { grafo: "1-2\n2-3\n3-4\n4-5\n5-1\n1-3", formato: "aristas", dirigido: "no", orden: "grado", ver: "exacto" }

const colorName = (color: number) => `C${color + 1}`

export function GraphColoringTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const graph = useGraph(values)
  const order: GreedyOrder = values.orden === "natural" ? "natural" : "grado"
  const shown: Shown = SHOWN.some((item) => item.value === values.ver) ? (values.ver as Shown) : "exacto"
  return (
    <ToolLayout
      inputs={
        <>
          <GraphFields values={values} setValue={setValue} error={graph.ok ? null : graph.error} allowUndirected={false} />
          <SelectField label="Orden del coloreado voraz" value={order} onChange={(v) => setValue("orden", v)} options={ORDERS} />
          <SelectField label="Colorear el dibujo con" value={shown} onChange={(v) => setValue("ver", v)} options={SHOWN} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {graph.ok ? <Results graph={{ ...graph.value, directed: false }} order={order} shown={shown} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ graph, order, shown }: { graph: Graph; order: GreedyOrder; shown: Shown }) {
  const loops = graph.edges.filter((edge) => edge.from === edge.to)
  const side = useMemo(() => bipartite(graph), [graph])
  const greedy = useMemo(() => greedyColoring(graph, order), [graph, order])
  const small = graph.names.length <= MAX_CHROMATIC_NODES
  const chromatic = useMemo(() => (small && loops.length === 0 ? chromaticNumber(graph) : null), [graph, small, loops.length])
  const clique = useMemo(() => (graph.names.length <= 30 && loops.length === 0 ? maxClique(graph) : null), [graph, loops.length])
  const maxDegree = degreeSummary(graph).max

  if (loops.length > 0) {
    return (
      <ResultCard
        label="Coloreado de vértices"
        value="No se puede colorear"
        detail={`Un nodo con un bucle (${nodeList(
          graph,
          loops.map((edge) => edge.from),
        )}) es adyacente a sí mismo, así que ningún coloreado propio es posible.`}
      />
    )
  }

  const colors = shown === "exacto" && chromatic ? chromatic.colors : shown === "bipartito" && side.bipartite ? side.side : greedy.colors
  const diagram = diagramOf(graph, { colors })
  const captionFor =
    shown === "exacto" && chromatic
      ? `Coloreado con ${chromatic.number} colores, el mínimo.`
      : shown === "bipartito"
        ? side.bipartite
          ? "Los dos colores son los dos lados del grafo bipartito."
          : "No es bipartito: se muestra el coloreado voraz."
        : `Coloreado voraz con ${greedy.count} colores.`

  return (
    <>
      <ResultCard
        label="Número cromático χ(G)"
        value={chromatic ? (chromatic.exact ? String(chromatic.number) : `≤ ${chromatic.number}`) : `≤ ${greedy.count}`}
        detail={
          chromatic
            ? chromatic.exact
              ? `Hacen falta ${chromatic.number} colores y no menos${clique ? `: hay un clique de ${clique.length} nodos (${nodeList(graph, clique)}), todos adyacentes entre sí${clique.length === chromatic.number ? ", y eso ya fuerza esos colores" : ""}.` : "."}`
              : "La búsqueda se cortó por tardar demasiado: se da la mejor cota superior encontrada."
            : `La búsqueda exacta se hace hasta ${MAX_CHROMATIC_NODES} nodos; con ${graph.names.length} se da la cota del coloreado voraz.`
        }
      />
      <StatGrid>
        <Stat label="Bipartito" value={side.bipartite ? "sí" : "no"} />
        <Stat label="Voraz usa" value={`${greedy.count} ${greedy.count === 1 ? "color" : "colores"}`} />
        <Stat label="Cota Δ + 1" value={maxDegree + 1} />
        {clique && <Stat label="Clique máximo ω" value={clique.length} />}
      </StatGrid>
      <GraphDrawing nodes={diagram.nodes} edges={diagram.edges} directed={false} layout="circle" label="Grafo coloreado" caption={captionFor} />
      <div className="rounded-xl border bg-card p-4 text-sm">
        <h2 className="mb-1 font-semibold">{side.bipartite ? "El grafo es bipartito" : "El grafo no es bipartito"}</h2>
        {side.sides ? (
          <p className="text-muted-foreground">
            Lados: {"{"}
            {nodeList(graph, side.sides[0])}
            {"}"} y {"{"}
            {nodeList(graph, side.sides[1])}
            {"}"}. Toda arista une un nodo de cada lado (equivale a χ ≤ 2 y a no tener ciclos impares).
          </p>
        ) : (
          <p className="text-muted-foreground">
            Tiene el ciclo impar {side.oddCycle!.map((i) => graph.names[i]).join(" – ")}
            {side.oddCycle!.length > 1 ? ` – ${graph.names[side.oddCycle![0]]}` : ""} (
            {side.oddCycle!.length === 1 ? "un bucle" : `longitud ${side.oddCycle!.length}`}), y un ciclo impar necesita 3 colores.
          </p>
        )}
      </div>
      <DataTable
        caption={`Coloreado voraz paso a paso (${order === "grado" ? "de mayor a menor grado" : "orden de lectura"}): cada nodo toma el menor color que no usa ningún vecino ya coloreado.`}
        columns={["Nodo", "Colores de los vecinos", "Color"]}
        rows={greedy.steps.map((step) => ({
          key: step.node,
          cells: [graph.names[step.node], step.forbidden.length === 0 ? "—" : step.forbidden.map(colorName).join(", "), colorName(step.color)],
        }))}
      />
      <Steps title="Cómo se hace a mano">
        <p>
          Un coloreado propio asigna un color a cada nodo sin que dos adyacentes lo compartan. El número cromático χ(G) es el mínimo de colores. Se cumple ω(G)
          ≤ χ(G) ≤ Δ(G) + 1 (el clique máximo obliga a usar tantos colores como nodos tiene, y el coloreado voraz nunca pasa del grado máximo más uno).
        </p>
        <p>
          El voraz no siempre es óptimo y depende del orden; el exacto se busca con ramificación y poda (DSATUR): se colorea primero el nodo con más colores
          prohibidos y solo se prueban los colores que mejoran la mejor solución. Un grafo es bipartito si y solo si χ ≤ 2, es decir, si no tiene ciclos de
          longitud impar.
        </p>
      </Steps>
    </>
  )
}
