// Caminos mínimos desde un nodo (Dijkstra, Bellman-Ford) y entre todos los pares (Floyd-Warshall), con la traza de cada
// paso para dibujarla. Pura. Un grafo sin pesos cuenta cada arista como 1; uno no dirigido se recorre en los dos sentidos.
import type { Graph } from "../graphs/graph.ts"
import { dist } from "./format.ts"

export type Arc = { from: number; to: number; cost: number; edge: number }

export function arcsOf(graph: Graph): Arc[] {
  const arcs: Arc[] = []
  graph.edges.forEach((edge, i) => {
    const cost = edge.weight ?? 1
    arcs.push({ from: edge.from, to: edge.to, cost, edge: i })
    if (!graph.directed && edge.from !== edge.to) arcs.push({ from: edge.to, to: edge.from, cost, edge: i })
  })
  return arcs
}

export type PathTrace = { nodes: number[]; edges: number[] }

// El camino de `source` a `target` siguiendo los predecesores; null si no se llega.
export function pathTo(predNode: (number | null)[], predEdge: (number | null)[], source: number, target: number): PathTrace | null {
  const nodes = [target]
  const edges: number[] = []
  let current = target
  while (current !== source) {
    const before = predNode[current]
    const edge = predEdge[current]
    if (before === null || edge === null || nodes.length > predNode.length) return null
    edges.unshift(edge)
    nodes.unshift(before)
    current = before
  }
  return { nodes, edges }
}

export type LabelStep = {
  // Nodo cuya etiqueta se fija (Dijkstra) o pasada (Bellman-Ford); null en el estado inicial y al final.
  chosen: number | null
  pass: number
  dist: number[]
  predNode: (number | null)[]
  predEdge: (number | null)[]
  settled: boolean[]
  // Nodos cuya etiqueta ha mejorado en este paso.
  updated: number[]
  // Aristas usadas en este paso para mejorar (las que ahora son el último arco de un camino).
  relaxed: number[]
  note: string
}

export type Search<T> = ({ ok: true } & T) | { ok: false; error: string }

export type DijkstraResult = { steps: LabelStep[]; dist: number[]; predNode: (number | null)[]; predEdge: (number | null)[] }

export function dijkstra(graph: Graph, source: number): Search<DijkstraResult> {
  const n = graph.names.length
  const arcs = arcsOf(graph)
  const negative = arcs.find((arc) => arc.cost < 0)
  if (negative) {
    const edge = graph.edges[negative.edge]
    return { ok: false, error: `Dijkstra no vale con pesos negativos (${graph.names[edge.from]}–${graph.names[edge.to]} pesa ${dist(negative.cost)}): usa Bellman-Ford.` }
  }
  const d = Array<number>(n).fill(Infinity)
  const predNode = Array<number | null>(n).fill(null)
  const predEdge = Array<number | null>(n).fill(null)
  const settled = Array<boolean>(n).fill(false)
  d[source] = 0
  const name = (i: number) => graph.names[i]
  const snapshot = (chosen: number | null, updated: number[], relaxed: number[], note: string): LabelStep => ({
    chosen,
    pass: 0,
    dist: [...d],
    predNode: [...predNode],
    predEdge: [...predEdge],
    settled: [...settled],
    updated,
    relaxed,
    note,
  })
  const steps: LabelStep[] = [snapshot(null, [], [], `Etiqueta provisional: ${name(source)} = 0 y el resto ∞. Ninguna es definitiva todavía.`)]
  for (;;) {
    let u = -1
    for (let i = 0; i < n; i++) if (!settled[i] && d[i] < Infinity && (u < 0 || d[i] < d[u])) u = i
    if (u < 0) break
    settled[u] = true
    const updated: number[] = []
    const relaxed: number[] = []
    const notes: string[] = []
    for (const arc of arcs) {
      if (arc.from !== u || settled[arc.to]) continue
      const candidate = d[u] + arc.cost
      if (candidate < d[arc.to]) {
        notes.push(`${name(arc.to)}: ${d[arc.to] === Infinity ? "∞" : dist(d[arc.to])} → ${dist(d[u])} + ${dist(arc.cost)} = ${dist(candidate)}`)
        d[arc.to] = candidate
        predNode[arc.to] = u
        predEdge[arc.to] = arc.edge
        const at = updated.indexOf(arc.to)
        if (at >= 0) relaxed.splice(at, 1, arc.edge)
        else {
          updated.push(arc.to)
          relaxed.push(arc.edge)
        }
      }
    }
    steps.push(
      snapshot(
        u,
        updated,
        relaxed,
        `Se fija ${name(u)} con distancia ${dist(d[u])}, la menor de las provisionales.${notes.length ? ` Mejoran: ${notes.join("; ")}.` : " No mejora ninguna etiqueta."}`,
      ),
    )
  }
  const unreachable = graph.names.filter((_, i) => d[i] === Infinity)
  steps.push(snapshot(null, [], [], unreachable.length ? `Quedan sin etiqueta ${unreachable.join(", ")}: no se llega a ellos desde ${name(source)}.` : "Todos los nodos tienen etiqueta definitiva."))
  return { ok: true, steps, dist: d, predNode, predEdge }
}

export type NegativeCycle = { nodes: number[]; edges: number[]; cost: number }

// Ciclo al que lleva seguir los predecesores desde `start` (un nodo cuya etiqueta sigue mejorando). Devuelve los nodos
// en el sentido de los arcos y las aristas que los unen.
export function negativeCycleFrom(graph: Graph, predNode: (number | null)[], predEdge: (number | null)[], start: number): NegativeCycle | null {
  let inside = start
  for (let i = 0; i < predNode.length; i++) {
    const before = predNode[inside]
    if (before === null) return null
    inside = before
  }
  const nodes = [inside]
  for (let current = inside; ; ) {
    const before = predNode[current]
    if (before === null || nodes.length > predNode.length) return null
    if (before === inside) break
    nodes.unshift(before)
    current = before
  }
  const edges: number[] = []
  for (let i = 0; i < nodes.length; i++) {
    const edge = predEdge[nodes[(i + 1) % nodes.length]]
    if (edge === null) return null
    edges.push(edge)
  }
  const cost = edges.reduce((sum, edge) => sum + (graph.edges[edge].weight ?? 1), 0)
  return { nodes, edges, cost }
}

export type BellmanFordResult = {
  steps: LabelStep[]
  dist: number[]
  predNode: (number | null)[]
  predEdge: (number | null)[]
  negativeCycle: NegativeCycle | null
}

// Bellman-Ford: pasadas sobre todos los arcos, en el orden en que se escribieron, hasta que no mejora nada. Si en la
// pasada n todavía mejora algo, hay un ciclo de coste negativo alcanzable desde el origen.
export function bellmanFord(graph: Graph, source: number): BellmanFordResult {
  const n = graph.names.length
  const arcs = arcsOf(graph)
  const d = Array<number>(n).fill(Infinity)
  const predNode = Array<number | null>(n).fill(null)
  const predEdge = Array<number | null>(n).fill(null)
  d[source] = 0
  const name = (i: number) => graph.names[i]
  const snapshot = (pass: number, updated: number[], relaxed: number[], note: string): LabelStep => ({
    chosen: null,
    pass,
    dist: [...d],
    predNode: [...predNode],
    predEdge: [...predEdge],
    settled: Array<boolean>(n).fill(false),
    updated,
    relaxed,
    note,
  })
  const steps: LabelStep[] = [snapshot(0, [], [], `Etiquetas iniciales: ${name(source)} = 0 y el resto ∞.`)]
  let negativeCycle: NegativeCycle | null = null
  for (let pass = 1; pass <= n; pass++) {
    const updated: number[] = []
    const relaxed: number[] = []
    const notes: string[] = []
    for (const arc of arcs) {
      if (d[arc.from] === Infinity) continue
      const candidate = d[arc.from] + arc.cost
      if (candidate < d[arc.to]) {
        notes.push(`${name(arc.to)}: ${d[arc.to] === Infinity ? "∞" : dist(d[arc.to])} → ${dist(d[arc.from])} + ${dist(arc.cost)} = ${dist(candidate)}`)
        d[arc.to] = candidate
        predNode[arc.to] = arc.from
        predEdge[arc.to] = arc.edge
        const at = updated.indexOf(arc.to)
        if (at >= 0) relaxed.splice(at, 1, arc.edge)
        else {
          updated.push(arc.to)
          relaxed.push(arc.edge)
        }
      }
    }
    if (updated.length === 0) {
      steps.push(snapshot(pass, [], [], `Pasada ${pass}: no mejora ninguna etiqueta, así que son las distancias mínimas.`))
      return { steps, dist: d, predNode, predEdge, negativeCycle: null }
    }
    if (pass === n) {
      negativeCycle = negativeCycleFrom(graph, predNode, predEdge, updated[0])
      steps.push(
        snapshot(
          pass,
          updated,
          relaxed,
          `Pasada ${pass}: todavía mejoran etiquetas (${notes.join("; ")}). Sin ciclos negativos bastarían ${n - 1} pasadas, así que hay un ciclo de coste negativo alcanzable desde ${name(source)}.`,
        ),
      )
    } else {
      steps.push(snapshot(pass, updated, relaxed, `Pasada ${pass}: mejoran ${notes.join("; ")}.`))
    }
  }
  return { steps, dist: d, predNode, predEdge, negativeCycle }
}

export type FloydStep = {
  // Nodo intermedio permitido en este paso (null en la matriz inicial).
  k: number | null
  dist: number[][]
  next: (number | null)[][]
  changed: [number, number][]
  note: string
}

export type FloydResult = { steps: FloydStep[]; dist: number[][]; next: (number | null)[][]; negativeNodes: number[] }

// Floyd-Warshall: en el paso k se permite pasar por los nodos 1…k. `next[i][j]` es el nodo que sigue a i en el camino mínimo a j.
export function floyd(graph: Graph): FloydResult {
  const n = graph.names.length
  const d = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 0 : Infinity)))
  const next = Array.from({ length: n }, () => Array<number | null>(n).fill(null))
  for (const arc of arcsOf(graph)) {
    if (arc.cost < d[arc.from][arc.to]) {
      d[arc.from][arc.to] = arc.cost
      if (arc.from !== arc.to) next[arc.from][arc.to] = arc.to
    }
  }
  const copy = () => ({ dist: d.map((row) => [...row]), next: next.map((row) => [...row]) })
  const steps: FloydStep[] = [{ k: null, ...copy(), changed: [], note: "Matriz inicial: 0 en la diagonal, el peso de cada arco y ∞ donde no hay arco." }]
  for (let k = 0; k < n; k++) {
    const changed: [number, number][] = []
    for (let i = 0; i < n; i++) {
      if (d[i][k] === Infinity) continue
      for (let j = 0; j < n; j++) {
        if (d[k][j] === Infinity) continue
        const through = d[i][k] + d[k][j]
        if (through < d[i][j]) {
          d[i][j] = through
          next[i][j] = next[i][k]
          changed.push([i, j])
        }
      }
    }
    steps.push({
      k,
      ...copy(),
      changed,
      note: changed.length
        ? `Se permite pasar por ${graph.names[k]}: mejoran ${changed.map(([i, j]) => `${graph.names[i]}→${graph.names[j]} (${dist(d[i][j])})`).join(", ")}.`
        : `Se permite pasar por ${graph.names[k]}: no mejora ninguna distancia.`,
    })
  }
  const negativeNodes = d.flatMap((row, i) => (row[i] < 0 ? [i] : []))
  return { steps, dist: d, next, negativeNodes }
}

// Camino de i a j con la matriz `next` de Floyd; null si no hay (o si hay un ciclo negativo de por medio).
export function floydPath(next: (number | null)[][], i: number, j: number): PathTrace | null {
  if (i === j) return { nodes: [i], edges: [] }
  const nodes = [i]
  let current = i
  while (current !== j) {
    const following = next[current][j]
    if (following === null || nodes.length > next.length) return null
    nodes.push(following)
    current = following
  }
  return { nodes, edges: [] }
}
