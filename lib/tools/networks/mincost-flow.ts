// Flujo de coste mínimo con el algoritmo de Klein (cancelación de ciclos): se parte de un flujo cualquiera del valor
// pedido (con caminos de aumento, sin mirar los costes) y, mientras la red residual tenga un ciclo de coste negativo, se
// envía flujo por él, lo que baja el coste. Sin ciclos negativos en la residual, el flujo es de coste mínimo. Pura.
import type { Graph } from "../graphs/graph.ts"
import { dist } from "./format.ts"
import { capacitiesOf, maxFlow, type ResidualArc } from "./flow.ts"
import type { Search } from "./shortest.ts"

export type KleinStep = {
  kind: "initial" | "cancel" | "final"
  flow: number[]
  cost: number
  value: number
  // Ciclo cancelado en este paso: nodos en orden, arcos residuales, coste por unidad (negativo) y unidades enviadas.
  cycle: { nodes: number[]; arcs: ResidualArc[]; unitCost: number; amount: number } | null
  note: string
}

export type MinCostFlowResult = { steps: KleinStep[]; flow: number[]; cost: number; value: number; capacity: number[]; costs: number[]; maxValue: number }

export const MAX_CANCELLATIONS = 300

// Costes por unidad de cada arista (el segundo número, tras la capacidad): enteros.
export function costsOf(graph: Graph): Search<{ costs: number[] }> {
  const costs: number[] = []
  for (const edge of graph.edges) {
    const cost = edge.extra?.[0]
    if (cost === undefined || !Number.isInteger(cost)) return { ok: false, error: `El coste de ${graph.names[edge.from]}→${graph.names[edge.to]} tiene que ser un número entero.` }
    costs.push(cost)
  }
  return { ok: true, costs }
}

export const flowCost = (flow: number[], costs: number[]) => flow.reduce((sum, f, i) => sum + f * costs[i], 0)

type Residual = { edge: number; forward: boolean; from: number; to: number; cost: number; room: number }

function residualArcs(graph: Graph, flow: number[], capacity: number[], costs: number[]): Residual[] {
  const arcs: Residual[] = []
  graph.edges.forEach((edge, i) => {
    if (edge.from === edge.to) return
    if (capacity[i] - flow[i] > 0) arcs.push({ edge: i, forward: true, from: edge.from, to: edge.to, cost: costs[i], room: capacity[i] - flow[i] })
    if (flow[i] > 0) arcs.push({ edge: i, forward: false, from: edge.to, to: edge.from, cost: -costs[i], room: flow[i] })
  })
  return arcs
}

// Un ciclo de coste negativo de la red residual (Bellman-Ford con todas las distancias a 0), o null.
function negativeResidualCycle(graph: Graph, arcs: Residual[]): Residual[] | null {
  const n = graph.names.length
  const d = Array<number>(n).fill(0)
  const pred = Array<Residual | null>(n).fill(null)
  for (let pass = 1; pass <= n; pass++) {
    let changed = -1
    for (const arc of arcs) {
      if (d[arc.from] + arc.cost < d[arc.to]) {
        d[arc.to] = d[arc.from] + arc.cost
        pred[arc.to] = arc
        changed = arc.to
      }
    }
    if (changed < 0) return null
    if (pass === n) {
      let inside = changed
      for (let i = 0; i < n; i++) inside = (pred[inside] as Residual).from
      const cycle: Residual[] = []
      let at = inside
      do {
        const arc = pred[at] as Residual
        cycle.unshift(arc)
        at = arc.from
      } while (at !== inside)
      return cycle
    }
  }
  return null
}

// `value` es el flujo a enviar del origen al destino (null: el máximo posible).
export function minimumCostFlow(graph: Graph, source: number, sink: number, value: number | null): Search<MinCostFlowResult> {
  const capacities = capacitiesOf(graph)
  if (!capacities.ok) return capacities
  const costRead = costsOf(graph)
  if (!costRead.ok) return costRead
  const { capacity } = capacities
  const { costs } = costRead
  if (source === sink) return { ok: false, error: "El origen y el destino tienen que ser nodos distintos." }
  const name = (i: number) => graph.names[i]
  const best = maxFlow(graph, source, sink, "bfs", capacity)
  if (!best.ok) return best
  const wanted = value ?? best.value
  if (!Number.isInteger(wanted) || wanted < 0) return { ok: false, error: "El flujo a enviar tiene que ser un entero no negativo." }
  if (wanted > best.value) return { ok: false, error: `No se pueden enviar ${wanted} unidades de ${name(source)} a ${name(sink)}: el flujo máximo es ${best.value}.` }
  const start = maxFlow(graph, source, sink, "bfs", capacity, wanted)
  if (!start.ok) return start
  const flow = [...start.flow]
  let cost = flowCost(flow, costs)
  const paths = start.steps.filter((s) => s.nodes).map((s) => `${s.nodes!.map(name).join("→")} (+${s.amount})`)
  const steps: KleinStep[] = [
    {
      kind: "initial",
      flow: [...flow],
      cost,
      value: wanted,
      cycle: null,
      note: `Flujo inicial de valor ${wanted}, hallado con caminos de aumento sin mirar los costes${paths.length ? `: ${paths.join(", ")}` : ""}. Coste ${dist(cost)}.`,
    },
  ]
  for (;;) {
    const cycle = negativeResidualCycle(graph, residualArcs(graph, flow, capacity, costs))
    if (!cycle) break
    if (steps.length > MAX_CANCELLATIONS) return { ok: false, error: `Hacen falta más de ${MAX_CANCELLATIONS} cancelaciones de ciclos.` }
    const amount = Math.min(...cycle.map((arc) => arc.room))
    const unitCost = cycle.reduce((sum, arc) => sum + arc.cost, 0)
    for (const arc of cycle) flow[arc.edge] += arc.forward ? amount : -amount
    cost += amount * unitCost
    const text = cycle.map((arc) => `${name(arc.from)}→${name(arc.to)}${arc.forward ? "" : " (devuelve flujo)"} (${dist(arc.cost)})`).join(", ")
    steps.push({
      kind: "cancel",
      flow: [...flow],
      cost,
      value: wanted,
      cycle: { nodes: cycle.map((arc) => arc.from), arcs: cycle.map((arc) => ({ edge: arc.edge, forward: arc.forward })), unitCost, amount },
      note: `Ciclo de coste negativo en la red residual: ${text}. Cuesta ${dist(unitCost)} por unidad y caben ${amount}, así que el coste baja ${dist(-unitCost * amount)} y queda en ${dist(cost)}.`,
    })
  }
  steps.push({
    kind: "final",
    flow: [...flow],
    cost,
    value: wanted,
    cycle: null,
    note: `La red residual ya no tiene ciclos de coste negativo: el flujo de valor ${wanted} es de coste mínimo, ${dist(cost)}.`,
  })
  return { ok: true, steps, flow, cost, value: wanted, capacity, costs, maxValue: best.value }
}
