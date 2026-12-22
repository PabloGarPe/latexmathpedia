"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { GraphFields, useGraph } from "@/components/tools/graph-fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { planarity } from "@/lib/tools/discrete/planarity"
import { diagramOf } from "@/lib/tools/graphs/graph"

const DEFAULTS = { grafo: "1-2\n1-3\n1-4\n1-5\n2-3\n3-4\n4-5\n5-2", formato: "aristas", dirigido: "no" }

export function PlanarityTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const graph = useGraph(values)
  return (
    <ToolLayout
      inputs={
        <>
          <GraphFields values={values} setValue={setValue} error={graph.ok ? null : graph.error} allowUndirected={false} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {graph.ok ? <Results graph={{ ...graph.value, directed: false }} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ graph }: { graph: Parameters<typeof planarity>[0] }) {
  const r = planarity(graph)
  const value = r.planar === null ? "No se ha podido decidir" : r.planar ? "Es plano" : "No es plano"
  return (
    <>
      <ResultCard label="Planaridad" value={value} detail={r.reason} />
      <DataTable
        caption="Datos del grafo y condiciones"
        columns={["Dato", "Valor"]}
        rows={[
          { key: "v", cells: ["Vértices V", String(r.vertices)] },
          { key: "e", cells: ["Aristas E (grafo simple)", String(r.simpleEdges)] },
          { key: "c", cells: ["Componentes conexas C", String(r.components)] },
          { key: "f", cells: ["Caras F = 1 + C − V + E (si es plano)", r.faces == null ? "—" : String(r.faces)] },
          { key: "b", cells: ["¿Bipartito?", r.bipartite ? "Sí" : "No"] },
          ...(r.edgeBound ? [{ key: "cota", cells: [`Cota E ≤ ${r.edgeBound.kind} = ${r.edgeBound.limit}`, r.edgeBound.holds ? "Se cumple" : "No se cumple: no es plano"] }] : []),
          { key: "k5", cells: ["Contiene K₅", r.containsK5 ? "Sí" : "No"] },
          { key: "k33", cells: ["Contiene K₃,₃", r.containsK33 ? "Sí" : "No"] },
        ]}
      />
      {(r.loops > 0 || r.repeated > 0) && <Callout>Los lazos ({r.loops}) y las aristas repetidas ({r.repeated}) no afectan a la planaridad y no se cuentan.</Callout>}
      <GraphDrawing {...diagramOf(graph)} directed={false} layout="circle" label="Dibujo del grafo" />
      <Callout>Las cotas E ≤ 3V − 6 y E ≤ 2V − 4 son solo condiciones necesarias: que se cumplan no basta. El veredicto «es plano» sale de la búsqueda exacta y el de «no es plano», del teorema de Kuratowski (subdivisión de K₅ o K₃,₃).</Callout>
    </>
  )
}
