"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { GraphDrawing } from "@/components/tools/graph-drawing"
import { GraphFields, useGraph } from "@/components/tools/graph-fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { SelectField } from "@/components/tools/fields"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { checkArborescence, condensation, cutElements, roots, strongComponentsOf, treeKind, weakComponents } from "@/lib/tools/discrete/connection"
import { diagramOf, type Graph } from "@/lib/tools/graphs/graph"

const DEFAULTS = { grafo: "A->B\nB->C\nC->A\nC->D\nD->E", formato: "aristas", dirigido: "si", raiz: "" }

export function ConnectionTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const graph = useGraph(values)
  return (
    <ToolLayout
      inputs={
        <>
          <GraphFields values={values} setValue={setValue} error={graph.ok ? null : graph.error} />
          {graph.ok && graph.value.directed && (
            <SelectField label="Raíz a comprobar (arborescencia)" value={values.raiz} onChange={(v) => setValue("raiz", v)} options={[{ value: "", label: "Ninguna" }, ...graph.value.names.map((n) => ({ value: n, label: n }))]} />
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {graph.ok ? <Results graph={graph.value} root={values.raiz} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ graph, root }: { graph: Graph; root: string }) {
  const name = (i: number) => graph.names[i]
  const list = (xs: number[]) => (xs.length ? xs.map(name).join(", ") : "—")
  return graph.directed ? <Directed graph={graph} root={root} name={name} list={list} /> : <Undirected graph={graph} name={name} list={list} />
}

type Props = { graph: Graph; name: (i: number) => string; list: (xs: number[]) => string }

function Directed({ graph, root, name, list }: Props & { root: string }) {
  const strong = strongComponentsOf(graph)
  const weak = weakComponents(graph)
  const rs = roots(graph)
  const cond = condensation(graph, strong)
  const rootIndex = graph.names.indexOf(root)
  const arb = rootIndex >= 0 ? checkArborescence(graph, rootIndex) : null
  const kind = strong.length === 1 ? "fuertemente conexo" : weak.length === 1 ? "débilmente conexo (no fuerte)" : "no conexo"
  const sources = strong.filter((_, i) => !cond.some(([, b]) => b === i)).length
  return (
    <>
      <ResultCard label="Conexión del grafo orientado" value={kind[0].toUpperCase() + kind.slice(1)} detail={`${strong.length} componente${strong.length === 1 ? "" : "s"} fuerte${strong.length === 1 ? "" : "s"} y ${weak.length} débil${weak.length === 1 ? "" : "es"}. ${rs.length ? `Raíz${rs.length > 1 ? "ces" : ""}: ${list(rs)}; existe una arborescencia de salida desde ella.` : `No tiene raíz: ${sources === 0 ? "" : `hay ${sources} componentes sin arcos de entrada, y para tener raíz tendría que haber uno solo.`}`}`} />
      <DataTable caption="Componentes fuertemente conexas" columns={["#", "Vértices", "Tamaño"]} rows={strong.map((c, i) => ({ key: i, cells: [String(i + 1), list(c), String(c.length)] }))} />
      {cond.length > 0 && <p className="text-sm text-muted-foreground">Grafo condensado (sin circuitos): {cond.map(([a, b]) => `C${a + 1} → C${b + 1}`).join(", ")}.</p>}
      {arb && (arb.ok ? <Callout>{`${root} es raíz de una arborescencia: altura ${arb.height} niveles (la raíz está en el nivel 1), hojas: ${list(arb.leaves)}. Niveles: ${graph.names.map((n, i) => `${n}=${arb.levels[i]}`).join(", ")}.`}</Callout> : <Callout>{`No es una arborescencia con raíz ${root}: ${arb.reason}.`}</Callout>)}
      <GraphDrawing {...diagramOf(graph, { colors: strong.flatMap((c, i) => c.map((v) => [v, i] as const)).sort((a, b) => a[0] - b[0]).map(([, i]) => i), highlightedNodes: rs })} directed label="Componentes fuertes coloreadas, raíces resaltadas" />
    </>
  )
}

function Undirected({ graph, name, list }: Props) {
  const comps = weakComponents(graph)
  const tree = treeKind(graph)
  const cut = cutElements(graph)
  const bridgeIdx = graph.edges.flatMap((e, i) => (cut.bridges.some(([a, b]) => (a === e.from && b === e.to) || (a === e.to && b === e.from)) ? [i] : []))
  return (
    <>
      <ResultCard label="Conexión del grafo no orientado" value={tree.connected ? "Conexo" : `${comps.length} componentes conexas`} detail={`Número ciclomático E − V + c = ${graph.edges.length} − ${graph.names.length} + ${comps.length} = ${tree.cyclomatic}: ${tree.kind === "árbol" ? "es un árbol (conexo y sin ciclos)." : tree.kind === "bosque" ? "es un bosque (sin ciclos, no conexo)." : "tiene ciclos."}`} />
      <DataTable caption="Componentes conexas" columns={["#", "Vértices", "Tamaño"]} rows={comps.map((c, i) => ({ key: i, cells: [String(i + 1), list(c), String(c.length)] }))} />
      <DataTable caption="Elementos críticos" columns={["Elemento", "Cuáles"]} rows={[{ key: "p", cells: ["Puntos de articulación", list(cut.articulation)] }, { key: "b", cells: ["Istmos (aristas puente)", cut.bridges.map(([a, b]) => `${name(a)}–${name(b)}`).join(", ") || "—"] }]} />
      <GraphDrawing {...diagramOf(graph, { colors: comps.flatMap((c, i) => c.map((v) => [v, i] as const)).sort((a, b) => a[0] - b[0]).map(([, i]) => i), highlightedNodes: cut.articulation, highlightedEdges: bridgeIdx })} label="Componentes coloreadas; articulaciones e istmos resaltados" />
    </>
  )
}
