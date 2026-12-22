// Vuelta atrás (Algoritmia, bloque 2): n reinas, suma de subconjuntos y coloreado de grafos con m colores. Cada uno cuenta los nodos del
// árbol de búsqueda que visita con poda y los que tendría sin ella (el árbol completo), que es lo que mide la ganancia de podar.
export const MAX_QUEENS = 12

export type QueensResult = { solutions: number; first: number[] | null; nodes: number; unprunedNodes: number }

export function nQueens(n: number): QueensResult {
  let solutions = 0
  let nodes = 0
  let first: number[] | null = null
  const cols = new Array<number>(n).fill(-1)
  const place = (row: number) => {
    nodes++
    if (row === n) {
      solutions++
      if (!first) first = [...cols]
      return
    }
    for (let c = 0; c < n; c++) {
      let safe = true
      for (let r = 0; r < row && safe; r++) if (cols[r] === c || Math.abs(cols[r] - c) === row - r) safe = false
      if (!safe) continue
      cols[row] = c
      place(row + 1)
      cols[row] = -1
    }
  }
  place(0)
  // Sin poda: una reina en cada fila en cualquier columna, nⁿ hojas.
  let unpruned = 0
  for (let k = 0; k <= n; k++) unpruned += n ** k
  return { solutions, first, nodes, unprunedNodes: unpruned }
}

export type SubsetResult = { solutions: number[][]; nodes: number; unprunedNodes: number }

export const MAX_SUBSET_ITEMS = 20

// Valores positivos: se poda si la suma ya se pasa o si, con todo lo que queda, no se llega al objetivo.
export function subsetSum(values: number[], target: number, limit = 200): SubsetResult {
  const n = values.length
  const suffix = new Array<number>(n + 1).fill(0)
  for (let i = n - 1; i >= 0; i--) suffix[i] = suffix[i + 1] + values[i]
  const solutions: number[][] = []
  let nodes = 0
  const chosen: number[] = []
  const go = (i: number, sum: number) => {
    nodes++
    if (sum === target) {
      if (solutions.length < limit) solutions.push([...chosen])
      return
    }
    if (i === n || sum > target || sum + suffix[i] < target) return
    chosen.push(i)
    go(i + 1, sum + values[i])
    chosen.pop()
    go(i + 1, sum)
  }
  go(0, 0)
  return { solutions, nodes, unprunedNodes: 2 ** (n + 1) - 1 }
}

export type ColoringResult = { count: number; first: number[] | null; nodes: number; unprunedNodes: number }

export const MAX_COLORING_NODES = 14

export function graphColoring(n: number, edges: [number, number][], m: number): ColoringResult {
  const adjacent: number[][] = Array.from({ length: n }, () => [])
  for (const [a, b] of edges) (adjacent[a].push(b), adjacent[b].push(a))
  const color = new Array<number>(n).fill(-1)
  let count = 0
  let nodes = 0
  let first: number[] | null = null
  const go = (v: number) => {
    nodes++
    if (v === n) {
      count++
      if (!first) first = [...color]
      return
    }
    for (let c = 0; c < m; c++) {
      if (adjacent[v].some((u) => u < v && color[u] === c)) continue
      color[v] = c
      go(v + 1)
      color[v] = -1
    }
  }
  go(0)
  let unpruned = 0
  for (let k = 0; k <= n; k++) unpruned += m ** k
  return { count, first, nodes, unprunedNodes: unpruned }
}
