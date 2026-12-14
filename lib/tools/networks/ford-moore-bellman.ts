// Algoritmo de Ford-Moore-Bellman: caminos mínimos desde un nodo en un grafo dirigido con costes de cualquier signo,
// por niveles (en el nivel k, los mejores caminos de a lo sumo k arcos) y con detección del ciclo de coste negativo.
import type { Graph } from "../graphs/graph.ts"
import { dist } from "./format.ts"
import { negativeCycleFrom, type NegativeCycle } from "./shortest.ts"

export type LevelStep = {
  // Nivel k: distancias con caminos de a lo sumo k arcos (0 es el estado inicial).
  level: number
  dist: number[]
  predNode: (number | null)[]
  predEdge: (number | null)[]
  // Nodos cuya etiqueta ha mejorado en este nivel.
  changed: number[]
  note: string
}

export type FmbResult = {
  steps: LevelStep[]
  dist: number[]
  predNode: (number | null)[]
  predEdge: (number | null)[]
  negativeCycle: NegativeCycle | null
}

// Cada nivel calcula d_k(j) = min(d_{k-1}(j), min_i d_{k-1}(i) + c_ij) usando solo el nivel anterior. Sin ciclos de
// coste negativo alcanzables, d_k deja de cambiar en k ≤ n − 1; si todavía cambia en k = n, hay un ciclo negativo.
export function fordMooreBellman(graph: Graph, source: number): FmbResult {
  const n = graph.names.length
  const name = (i: number) => graph.names[i]
  const d = Array<number>(n).fill(Infinity)
  const predNode = Array<number | null>(n).fill(null)
  const predEdge = Array<number | null>(n).fill(null)
  d[source] = 0
  const snapshot = (level: number, changed: number[], note: string): LevelStep => ({ level, dist: [...d], predNode: [...predNode], predEdge: [...predEdge], changed, note })
  const steps: LevelStep[] = [snapshot(0, [], `Nivel 0: solo ${name(source)} es alcanzable, con distancia 0.`)]
  let negativeCycle: NegativeCycle | null = null
  for (let level = 1; level <= n; level++) {
    const previous = [...d]
    const changed: number[] = []
    const notes: string[] = []
    graph.edges.forEach((edge, i) => {
      if (previous[edge.from] === Infinity) return
      const candidate = previous[edge.from] + (edge.weight ?? 1)
      if (candidate < d[edge.to]) {
        const at = changed.indexOf(edge.to)
        if (at < 0) changed.push(edge.to)
        d[edge.to] = candidate
        predNode[edge.to] = edge.from
        predEdge[edge.to] = i
      }
    })
    for (const j of changed) notes.push(`${name(j)}: ${previous[j] === Infinity ? "∞" : dist(previous[j])} → ${dist(d[j])} por ${name(predNode[j] as number)}`)
    if (changed.length === 0) {
      steps.push(snapshot(level, [], `Nivel ${level}: no mejora ninguna distancia, así que ya son las mínimas (no hay ciclos de coste negativo alcanzables).`))
      return { steps, dist: d, predNode, predEdge, negativeCycle: null }
    }
    if (level === n) {
      negativeCycle = negativeCycleFrom(graph, predNode, predEdge, changed[0])
      steps.push(
        snapshot(
          level,
          changed,
          `Nivel ${level}: todavía mejoran distancias (${notes.join("; ")}). Un camino sin repetir nodos tiene como mucho ${n - 1} arcos, así que hay un ciclo de coste negativo alcanzable desde ${name(source)}.`,
        ),
      )
    } else {
      steps.push(snapshot(level, changed, `Nivel ${level}: mejoran ${notes.join("; ")}.`))
    }
  }
  return { steps, dist: d, predNode, predEdge, negativeCycle }
}
