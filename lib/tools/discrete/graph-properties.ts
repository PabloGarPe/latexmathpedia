// Propiedades básicas de un grafo: grados, componentes, matrices de accesibilidad (potencias booleanas y Warshall).
import { adjacencyMatrix, connectedComponents, type Graph } from "../graphs/graph.ts"

export type DegreeRow = { node: number; degree: number; inDegree: number; outDegree: number; loops: number }

// Grado de cada nodo. En un grafo no dirigido un bucle suma 2; en uno dirigido, el grado es entrada + salida.
export function degrees(graph: Graph): DegreeRow[] {
  const rows: DegreeRow[] = graph.names.map((_, node) => ({ node, degree: 0, inDegree: 0, outDegree: 0, loops: 0 }))
  for (const { from, to } of graph.edges) {
    if (graph.directed) {
      rows[from].outDegree++
      rows[to].inDegree++
    } else {
      rows[from].degree++
      rows[to].degree++
    }
    if (from === to) rows[from].loops++
  }
  if (graph.directed) for (const row of rows) row.degree = row.inDegree + row.outDegree
  return rows
}

export type DegreeSummary = {
  rows: DegreeRow[]
  sum: number
  // Secuencia de grados en orden no creciente.
  sequence: number[]
  regular: number | null
  min: number
  max: number
  isolated: number[]
}

export function degreeSummary(graph: Graph): DegreeSummary {
  const rows = degrees(graph)
  const all = rows.map((row) => row.degree)
  return {
    rows,
    sum: all.reduce((a, b) => a + b, 0),
    sequence: [...all].sort((a, b) => b - a),
    regular: all.every((d) => d === all[0]) ? all[0] : null,
    min: Math.min(...all),
    max: Math.max(...all),
    isolated: rows.filter((row) => row.degree === 0).map((row) => row.node),
  }
}

export type BoolMatrix = boolean[][]

export const toBool = (matrix: number[][]): BoolMatrix => matrix.map((row) => row.map((v) => v !== 0))

export function booleanProduct(a: BoolMatrix, b: BoolMatrix): BoolMatrix {
  const n = a.length
  return a.map((row, i) => Array.from({ length: n }, (_, j) => row.some((v, k) => v && b[k][j])))
}

export type PowerStep = { k: number; power: BoolMatrix; accumulated: BoolMatrix }

// Potencias booleanas A, A², A³… y su unión acumulada, hasta que ya no aparece ningún camino nuevo (como mucho n).
export function reachabilityByPowers(graph: Graph): { steps: PowerStep[]; reachability: BoolMatrix } {
  const base = toBool(adjacencyMatrix(graph))
  const n = base.length
  const steps: PowerStep[] = []
  let power = base
  let accumulated = base
  steps.push({ k: 1, power, accumulated })
  for (let k = 2; k <= n; k++) {
    power = booleanProduct(power, base)
    const next = accumulated.map((row, i) => row.map((v, j) => v || power[i][j]))
    const grew = next.some((row, i) => row.some((v, j) => v !== accumulated[i][j]))
    accumulated = next
    steps.push({ k, power, accumulated })
    if (!grew) break
  }
  return { steps, reachability: accumulated }
}

export type WarshallStep = { k: number; matrix: BoolMatrix; added: [number, number][] }

// Warshall: tras el paso k, W[i][j] = 1 si hay un camino de i a j que solo pasa por los nodos 1..k.
export function warshall(graph: Graph): { initial: BoolMatrix; steps: WarshallStep[]; reachability: BoolMatrix } {
  const initial = toBool(adjacencyMatrix(graph))
  const n = initial.length
  let current = initial.map((row) => [...row])
  const steps: WarshallStep[] = []
  for (let k = 0; k < n; k++) {
    const next = current.map((row) => [...row])
    const added: [number, number][] = []
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (!current[i][j] && current[i][k] && current[k][j]) {
          next[i][j] = true
          added.push([i, j])
        }
      }
    }
    steps.push({ k, matrix: next, added })
    current = next
  }
  return { initial, steps, reachability: current }
}

// Componentes fuertemente conexas de un grafo dirigido: i y j están juntos si cada uno alcanza al otro.
export function stronglyConnected(graph: Graph, reachability: BoolMatrix): number[][] {
  const n = graph.names.length
  const placed = new Set<number>()
  const components: number[][] = []
  for (let i = 0; i < n; i++) {
    if (placed.has(i)) continue
    const component = [i, ...Array.from({ length: n }, (_, j) => j).filter((j) => j !== i && reachability[i][j] && reachability[j][i])]
    component.forEach((j) => placed.add(j))
    components.push(component.sort((a, b) => a - b))
  }
  return components
}

