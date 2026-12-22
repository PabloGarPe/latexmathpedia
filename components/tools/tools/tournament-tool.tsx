"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { GraphFields, useGraph } from "@/components/tools/graph-fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { checkTournament, hamiltonianCircuit, hamiltonianPath, isTransitive, scores, strongComponents } from "@/lib/tools/discrete/tournaments"
import { diagramOf, type Graph } from "@/lib/tools/graphs/graph"

const DEFAULTS = { grafo: "1->2\n2->3\n3->1\n1->4\n2->4\n4->3", formato: "aristas", dirigido: "si" }
const MAX_CIRCUIT = 16

export function TournamentTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const graph = useGraph(values, false, { directed: true })
  return (
    <ToolLayout
      inputs={
        <>
          <GraphFields values={values} setValue={setValue} error={graph.ok ? null : graph.error} allowUndirected={false} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {graph.ok ? <Results graph={{ ...graph.value, directed: true }} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ graph }: { graph: Graph }) {
  const check = checkTournament(graph)
  if (!check.ok) return <InvalidNotice>{check.problem}</InvalidNotice>
  const { wins } = check
  const n = wins.length
  const name = (i: number) => graph.names[i]
  const { path, steps } = hamiltonianPath(wins)
  const components = strongComponents(wins)
  const strong = components.length === 1
  const circuit = strong && n >= 3 && n <= MAX_CIRCUIT ? hamiltonianCircuit(wins) : null
  const s = scores(wins)
  const edges = path.slice(0, -1).map((v, i) => graph.edges.findIndex((e) => e.from === v && e.to === path[i + 1]))
  return (
    <>
      <ResultCard label="Camino hamiltoniano (teorema de Rédei)" value={path.map(name).join(" → ")} detail={`Todo torneo tiene uno. ${strong ? "Además es fuertemente conexo" : `No es fuertemente conexo (${components.length} componentes fuertes)`}${strong && n >= 3 ? ", así que por el teorema de Camion tiene un circuito hamiltoniano." : "."}`} />
      {circuit && <Callout>{`Circuito hamiltoniano: ${[...circuit, circuit[0]].map(name).join(" → ")}.`}</Callout>}
      {strong && n > MAX_CIRCUIT && <Callout>Con más de {MAX_CIRCUIT} vértices no se calcula el circuito, aunque existe.</Callout>}
      <DataTable
        caption="Puntuaciones (victorias = grado de salida)"
        columns={["Vértice", "Gana a", "Puntuación"]}
        rows={[...Array(n).keys()].map((i) => ({ key: `${i}`, cells: [name(i), [...Array(n).keys()].filter((j) => wins[i][j]).map(name).join(", ") || "—", String(s[i])] }))}
      />
      <p className="text-sm text-muted-foreground">{isTransitive(wins) ? "Es transitivo (sin ciclos): sus puntuaciones son 0, 1, …, n − 1 y el camino hamiltoniano es único." : `Hay ciclos: no es transitivo. Componentes fuertes: ${components.map((c) => `{${c.map(name).join(", ")}}`).join(" ")}.`}</p>
      <GraphDrawing {...diagramOf(graph, { highlightedEdges: edges.filter((e) => e >= 0), highlightedNodes: path })} directed layout="circle" label="Torneo con el camino hamiltoniano resaltado" />
      <Steps title="Construcción por inserción">
        {steps.map((step) => (
          <p key={step.vertex}>
            Se inserta <strong>{name(step.vertex)}</strong>: {step.path.map(name).join(" → ")}
          </p>
        ))}
      </Steps>
    </>
  )
}
