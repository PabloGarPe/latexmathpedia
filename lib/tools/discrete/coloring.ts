// Grafos bipartitos y coloreado de vértices: voraz, número cromático exacto (si es pequeño) y cotas.
import { undirectedNeighbours, type Graph } from "../graphs/graph.ts"

export type BipartiteResult = {
  bipartite: boolean
  // Los dos lados (solo si es bipartito); cada nodo del lado de su componente que se pintó primero con 0.
  sides: [number[], number[]] | null
  side: number[]
  // Un ciclo impar (nodos en orden, sin repetir el primero) si no es bipartito.
  oddCycle: number[] | null
}

// 2-coloreado por anchura. Un bucle ya impide que sea bipartito.
export function bipartite(graph: Graph): BipartiteResult {
  const n = graph.names.length
  const adjacent = undirectedNeighbours(graph)
  const side = Array<number>(n).fill(-1)
  const parent = Array<number>(n).fill(-1)
  const depth = Array<number>(n).fill(0)
  for (let start = 0; start < n; start++) {
    if (side[start] >= 0) continue
    side[start] = 0
    const queue = [start]
    for (let q = 0; q < queue.length; q++) {
      const node = queue[q]
      for (const next of adjacent[node]) {
        if (side[next] < 0) {
          side[next] = 1 - side[node]
          parent[next] = node
          depth[next] = depth[node] + 1
          queue.push(next)
        } else if (side[next] === side[node]) {
          // Los dos caminos hasta el ancestro común, más esta arista, forman el ciclo impar.
          let a = node
          let b = next
          const left = [a]
          const right = [b]
          while (a !== b) {
            if (depth[a] >= depth[b]) {
              a = parent[a]
              left.push(a)
            } else {
              b = parent[b]
              right.push(b)
            }
          }
          const cycle = node === next ? [node] : [...left, ...right.slice(0, -1).reverse()]
          return { bipartite: false, sides: null, side, oddCycle: cycle }
        }
      }
    }
  }
  const all = [...Array(n).keys()]
  return { bipartite: true, sides: [all.filter((i) => side[i] === 0), all.filter((i) => side[i] === 1)], side, oddCycle: null }
}

export type ColoringStep = { node: number; forbidden: number[]; color: number }
export type GreedyOrder = "natural" | "grado"

// Coloreado voraz: cada nodo, por el orden elegido, toma el menor color que no usa ningún vecino ya coloreado.
// «grado» es Welsh–Powell (de mayor a menor grado; a igualdad, el orden de lectura).
export function greedyColoring(graph: Graph, order: GreedyOrder): { colors: number[]; steps: ColoringStep[]; count: number; sequence: number[] } {
  const n = graph.names.length
  const adjacent = undirectedNeighbours(graph).map((list, i) => list.filter((j) => j !== i))
  const sequence = [...Array(n).keys()]
  if (order === "grado") sequence.sort((a, b) => adjacent[b].length - adjacent[a].length || a - b)
  const colors = Array<number>(n).fill(-1)
  const steps: ColoringStep[] = []
  for (const node of sequence) {
    const forbidden = [...new Set(adjacent[node].map((next) => colors[next]).filter((c) => c >= 0))].sort((a, b) => a - b)
    let color = 0
    while (forbidden.includes(color)) color++
    colors[node] = color
    steps.push({ node, forbidden, color })
  }
  return { colors, steps, count: n === 0 ? 0 : Math.max(...colors) + 1, sequence }
}

export const MAX_CHROMATIC_NODES = 24
const MAX_STEPS = 2_000_000

export type ChromaticResult = {
  // Número cromático si la búsqueda terminó; si no, la mejor cota superior hallada.
  number: number
  exact: boolean
  colors: number[]
  lowerBound: number
}

// Un clique grande (cota inferior del número cromático): búsqueda exhaustiva con poda, para grafos pequeños.
export function maxClique(graph: Graph): number[] {
  const n = graph.names.length
  const adjacent = undirectedNeighbours(graph).map((list, i) => new Set(list.filter((j) => j !== i)))
  let best: number[] = n > 0 ? [0] : []
  const grow = (current: number[], candidates: number[]) => {
    if (current.length > best.length) best = [...current]
    for (const [index, node] of candidates.entries()) {
      if (current.length + candidates.length - index <= best.length) return
      grow([...current, node], candidates.slice(index + 1).filter((other) => adjacent[node].has(other)))
    }
  }
  grow([], [...Array(n).keys()])
  return best
}

// Número cromático exacto: DSATUR con ramificación y poda (se prueba cada color permitido para el nodo más
// saturado). Parte de la cota superior voraz y de la cota inferior del clique.
export function chromaticNumber(graph: Graph): ChromaticResult {
  const n = graph.names.length
  const adjacent = undirectedNeighbours(graph).map((list, i) => list.filter((j) => j !== i))
  const clique = maxClique(graph)
  let best = greedyColoring(graph, "grado")
  let bestCount = best.count
  let bestColors = best.colors
  const lowerBound = n === 0 ? 0 : clique.length
  let steps = 0
  let exact = true
  const colors = Array<number>(n).fill(-1)

  const branch = (colored: number, used: number) => {
    if (bestCount === lowerBound) return
    if (++steps > MAX_STEPS) {
      exact = false
      return
    }
    if (colored === n) {
      bestCount = used
      bestColors = [...colors]
      return
    }
    // Nodo sin colorear con más colores distintos entre sus vecinos (a igualdad, el de más grado).
    let pick = -1
    let pickSat = -1
    for (let node = 0; node < n; node++) {
      if (colors[node] >= 0) continue
      const sat = new Set(adjacent[node].map((next) => colors[next]).filter((c) => c >= 0)).size
      if (sat > pickSat || (sat === pickSat && adjacent[node].length > adjacent[pick].length)) {
        pick = node
        pickSat = sat
      }
    }
    const forbidden = new Set(adjacent[pick].map((next) => colors[next]).filter((c) => c >= 0))
    for (let color = 0; color <= used && color < bestCount - 1; color++) {
      if (forbidden.has(color)) continue
      colors[pick] = color
      branch(colored + 1, Math.max(used, color + 1))
      colors[pick] = -1
      if (!exact || bestCount === lowerBound) return
    }
  }
  if (n > 0 && bestCount > lowerBound) branch(0, 0)
  return { number: bestCount, exact, colors: bestColors, lowerBound }
}
