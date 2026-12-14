// Árbol de expansión de coste mínimo: Prim (crece desde un nodo) y Kruskal (ordena las aristas y descarta las que
// cierran un ciclo). Pura, con la traza de cada paso. Un grafo sin pesos cuenta cada arista como 1; los bucles nunca entran.
import type { Graph } from "../graphs/graph.ts"
import { dist } from "./format.ts"

const weightOf = (graph: Graph, edge: number) => graph.edges[edge].weight ?? 1

export type PrimStep = {
  // Nodo que entra en el árbol en este paso (el inicial en el paso 0; null al terminar).
  node: number | null
  // Arista que lo trae.
  edge: number | null
  inTree: boolean[]
  treeEdges: number[]
  // Aristas que unen el árbol con nodos de fuera: de ellas sale la siguiente.
  candidates: number[]
  total: number
  note: string
}

export type PrimResult = { steps: PrimStep[]; treeEdges: number[]; total: number; spansAll: boolean }

export function prim(graph: Graph, start: number): PrimResult {
  const n = graph.names.length
  const name = (i: number) => graph.names[i]
  const edgeName = (e: number) => `${name(graph.edges[e].from)}–${name(graph.edges[e].to)}`
  const inTree = Array<boolean>(n).fill(false)
  const treeEdges: number[] = []
  let total = 0
  const crossing = () => graph.edges.flatMap((edge, i) => (inTree[edge.from] !== inTree[edge.to] ? [i] : []))
  const snapshot = (node: number | null, edge: number | null, note: string): PrimStep => ({ node, edge, inTree: [...inTree], treeEdges: [...treeEdges], candidates: crossing(), total, note })
  inTree[start] = true
  const steps: PrimStep[] = [snapshot(start, null, `Se empieza en ${name(start)}.`)]
  for (;;) {
    const candidates = steps[steps.length - 1].candidates
    if (candidates.length === 0) break
    let best = candidates[0]
    for (const edge of candidates) if (weightOf(graph, edge) < weightOf(graph, best)) best = edge
    const { from, to } = graph.edges[best]
    const entering = inTree[from] ? to : from
    inTree[entering] = true
    treeEdges.push(best)
    total += weightOf(graph, best)
    steps.push(
      snapshot(
        entering,
        best,
        `De las ${candidates.length} aristas que salen del árbol (${candidates.map((e) => `${edgeName(e)} = ${dist(weightOf(graph, e))}`).join(", ")}), la más barata es ${edgeName(best)} (${dist(weightOf(graph, best))}): entra ${name(entering)}.`,
      ),
    )
  }
  const spansAll = inTree.every(Boolean)
  steps.push(
    snapshot(
      null,
      null,
      spansAll
        ? `Ya están los ${n} nodos en el árbol: coste total ${dist(total)}.`
        : `No hay más aristas que salgan del árbol, pero faltan ${graph.names.filter((_, i) => !inTree[i]).join(", ")}: el grafo no es conexo y solo se cubre la componente de ${name(start)} (coste ${dist(total)}).`,
    ),
  )
  return { steps, treeEdges, total, spansAll }
}

export type KruskalStep = {
  // Arista examinada (null en el estado inicial y al terminar).
  edge: number | null
  accepted: boolean | null
  treeEdges: number[]
  // Componente de cada nodo (el menor índice de su conjunto).
  component: number[]
  total: number
  note: string
}

export type KruskalResult = { order: number[]; steps: KruskalStep[]; treeEdges: number[]; total: number; components: number }

export function kruskal(graph: Graph): KruskalResult {
  const n = graph.names.length
  const name = (i: number) => graph.names[i]
  const edgeName = (e: number) => `${name(graph.edges[e].from)}–${name(graph.edges[e].to)}`
  // Orden estable: a igual peso, el orden en que se escribieron.
  const order = graph.edges.map((_, i) => i).sort((a, b) => weightOf(graph, a) - weightOf(graph, b) || a - b)
  const parent = Array.from({ length: n }, (_, i) => i)
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])))
  const components = () => parent.map((_, i) => Math.min(...parent.map((__, j) => j).filter((j) => find(j) === find(i))))
  const treeEdges: number[] = []
  let total = 0
  let left = n
  const snapshot = (edge: number | null, accepted: boolean | null, note: string): KruskalStep => ({ edge, accepted, treeEdges: [...treeEdges], component: components(), total, note })
  const steps: KruskalStep[] = [snapshot(null, null, `Aristas ordenadas por peso: ${order.map((e) => `${edgeName(e)} (${dist(weightOf(graph, e))})`).join(", ")}. Cada nodo empieza solo en su componente.`)]
  for (const edge of order) {
    if (left === 1) break
    const { from, to } = graph.edges[edge]
    const a = find(from)
    const b = find(to)
    if (a === b) {
      steps.push(snapshot(edge, false, `${edgeName(edge)} (${dist(weightOf(graph, edge))}): ${name(from)} y ${name(to)} ya están en la misma componente, así que cerraría un ciclo. Se descarta.`))
      continue
    }
    parent[Math.max(a, b)] = Math.min(a, b)
    left--
    treeEdges.push(edge)
    total += weightOf(graph, edge)
    steps.push(snapshot(edge, true, `${edgeName(edge)} (${dist(weightOf(graph, edge))}): une dos componentes distintas, se acepta. Coste acumulado ${dist(total)}.`))
  }
  steps.push(
    snapshot(
      null,
      null,
      left === 1
        ? `Con ${n - 1} aristas el árbol ya conecta los ${n} nodos: coste total ${dist(total)}.`
        : `Se han examinado todas las aristas y quedan ${left} componentes: el grafo no es conexo. Es un bosque de expansión de coste ${dist(total)}.`,
    ),
  )
  return { order, steps, treeEdges, total, components: left }
}
