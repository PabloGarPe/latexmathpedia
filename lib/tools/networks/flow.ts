// Flujo máximo con caminos de aumento (Ford-Fulkerson; con búsqueda en anchura es Edmonds-Karp) y la red residual de
// cada paso. Las capacidades son enteros no negativos. Pura.
import type { Graph } from "../graphs/graph.ts"
import type { Search } from "./shortest.ts"

export type Strategy = "bfs" | "dfs"

// Un arco de la red residual: la arista original y si se recorre hacia delante (capacidad que queda) o hacia atrás
// (flujo que se puede devolver).
export type ResidualArc = { edge: number; forward: boolean }

export type FlowStep = {
  // Camino de aumento de este paso (null en el flujo inicial y en el último paso, cuando ya no hay).
  nodes: number[] | null
  arcs: ResidualArc[]
  amount: number
  flow: number[]
  value: number
  note: string
}

export type MaxFlowResult = {
  steps: FlowStep[]
  flow: number[]
  capacity: number[]
  value: number
  // Nodos alcanzables desde el origen en la red residual final: el lado S del corte mínimo.
  reachable: boolean[]
}

export const MAX_AUGMENTATIONS = 400

// Capacidades de las aristas (el peso) comprobando que son enteros no negativos.
export function capacitiesOf(graph: Graph): Search<{ capacity: number[] }> {
  const capacity: number[] = []
  for (const edge of graph.edges) {
    const value = edge.weight
    if (value === null || !Number.isInteger(value) || value < 0) {
      return { ok: false, error: `La capacidad de ${graph.names[edge.from]}→${graph.names[edge.to]} tiene que ser un entero no negativo.` }
    }
    capacity.push(value)
  }
  return { ok: true, capacity }
}

// Con `limit` se detiene al llegar a ese valor (el flujo inicial del flujo de coste mínimo).
export function maxFlow(graph: Graph, source: number, sink: number, strategy: Strategy, capacities?: number[], limit = Infinity): Search<MaxFlowResult> {
  let capacity = capacities
  if (!capacity) {
    const read = capacitiesOf(graph)
    if (!read.ok) return read
    capacity = read.capacity
  }
  if (source === sink) return { ok: false, error: "El origen y el destino tienen que ser nodos distintos." }
  const n = graph.names.length
  const name = (i: number) => graph.names[i]
  const flow = Array<number>(graph.edges.length).fill(0)
  // Arcos que salen de cada nodo en la red residual, por orden de arista.
  const out: { edge: number; forward: boolean; to: number }[][] = Array.from({ length: n }, () => [])
  graph.edges.forEach((edge, i) => {
    if (edge.from === edge.to) return
    out[edge.from].push({ edge: i, forward: true, to: edge.to })
    out[edge.to].push({ edge: i, forward: false, to: edge.from })
  })
  const room = (arc: { edge: number; forward: boolean }) => (arc.forward ? capacity[arc.edge] - flow[arc.edge] : flow[arc.edge])
  const arcText = (arc: ResidualArc) => `${name(graph.edges[arc.edge].from)}→${name(graph.edges[arc.edge].to)}`

  const findPath = (): { nodes: number[]; arcs: ResidualArc[] } | null => {
    const via: ({ edge: number; forward: boolean; from: number } | null)[] = Array(n).fill(null)
    const seen = Array<boolean>(n).fill(false)
    seen[source] = true
    const frontier = [source]
    while (frontier.length > 0) {
      const u = strategy === "bfs" ? (frontier.shift() as number) : (frontier.pop() as number)
      if (u === sink) break
      const arcs = strategy === "dfs" ? [...out[u]].reverse() : out[u]
      for (const arc of arcs) {
        if (seen[arc.to] || room(arc) <= 0) continue
        seen[arc.to] = true
        via[arc.to] = { edge: arc.edge, forward: arc.forward, from: u }
        frontier.push(arc.to)
      }
      if (seen[sink] && strategy === "bfs") break
    }
    if (!seen[sink]) return null
    const nodes = [sink]
    const arcs: ResidualArc[] = []
    for (let at = sink; at !== source; ) {
      const step = via[at] as { edge: number; forward: boolean; from: number }
      arcs.unshift({ edge: step.edge, forward: step.forward })
      nodes.unshift(step.from)
      at = step.from
    }
    return { nodes, arcs }
  }

  let value = 0
  const steps: FlowStep[] = [{ nodes: null, arcs: [], amount: 0, flow: [...flow], value, note: `Se parte del flujo nulo: ${name(source)} no envía nada a ${name(sink)}.` }]
  while (value < limit) {
    const path = findPath()
    if (!path) break
    if (steps.length > MAX_AUGMENTATIONS) {
      return { ok: false, error: `Hacen falta más de ${MAX_AUGMENTATIONS} caminos de aumento: prueba con la búsqueda en anchura o con capacidades menores.` }
    }
    const amount = Math.min(limit - value, ...path.arcs.map(room))
    for (const arc of path.arcs) flow[arc.edge] += arc.forward ? amount : -amount
    value += amount
    const detail = path.arcs.map((arc) => `${arcText(arc)}${arc.forward ? "" : " (hacia atrás)"}`).join(", ")
    steps.push({
      nodes: path.nodes,
      arcs: path.arcs,
      amount,
      flow: [...flow],
      value,
      note: `Camino de aumento ${path.nodes.map(name).join(" → ")} por ${detail}. Sobra como mínimo ${amount}, así que se envían ${amount} unidades más: el flujo vale ${value}.`,
    })
  }
  const reachable = Array<boolean>(n).fill(false)
  reachable[source] = true
  const queue = [source]
  for (let cursor = 0; cursor < queue.length; cursor++) {
    for (const arc of out[queue[cursor]]) {
      if (!reachable[arc.to] && room(arc) > 0) {
        reachable[arc.to] = true
        queue.push(arc.to)
      }
    }
  }
  steps.push({
    nodes: null,
    arcs: [],
    amount: 0,
    flow: [...flow],
    value,
    note:
      value >= limit
        ? `Se ha llegado al flujo pedido, ${value}.`
        : `Ya no hay camino de ${name(source)} a ${name(sink)} en la red residual: el flujo máximo es ${value}.`,
  })
  return { ok: true, steps, flow, capacity, value, reachable }
}

export type MinCut = {
  // Lado S (alcanzable desde el origen en la red residual final) y lado T.
  source: number[]
  sink: number[]
  // Aristas de S a T: todas saturadas.
  edges: number[]
  capacity: number
}

// Corte mínimo que deja el último paso de Ford-Fulkerson: S son los nodos alcanzables desde el origen en la red residual
// final. Su capacidad es igual al flujo máximo.
export function minCut(graph: Graph, result: MaxFlowResult): MinCut {
  const source = result.reachable.flatMap((reached, i) => (reached ? [i] : []))
  const sink = result.reachable.flatMap((reached, i) => (reached ? [] : [i]))
  const edges = graph.edges.flatMap((edge, i) => (result.reachable[edge.from] && !result.reachable[edge.to] ? [i] : []))
  return { source, sink, edges, capacity: edges.reduce((sum, i) => sum + result.capacity[i], 0) }
}
