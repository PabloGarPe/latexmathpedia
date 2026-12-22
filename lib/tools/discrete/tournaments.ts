// Torneos (apuntes de AMD, tema de grafos): un torneo es un grafo dirigido con exactamente un arco entre cada par de
// vértices. Todo torneo tiene un camino hamiltoniano (Rédei) que se construye insertando los vértices de uno en uno, y
// es fuertemente conexo si y solo si tiene un circuito hamiltoniano (Camion).
import type { Graph } from "../graphs/graph.ts"

export type TournamentCheck = { ok: true; wins: boolean[][] } | { ok: false; problem: string }

export function checkTournament(graph: Graph): TournamentCheck {
  const n = graph.names.length
  if (!graph.directed) return { ok: false, problem: "Un torneo es un grafo dirigido: usa flechas (A->B)." }
  if (n < 2) return { ok: false, problem: "Hacen falta al menos 2 vértices." }
  const wins = Array.from({ length: n }, () => new Array<boolean>(n).fill(false))
  for (const { from, to } of graph.edges) {
    if (from === to) return { ok: false, problem: `${graph.names[from]} tiene un lazo: en un torneo no hay lazos.` }
    if (wins[from][to]) return { ok: false, problem: `El arco ${graph.names[from]}→${graph.names[to]} está repetido.` }
    wins[from][to] = true
  }
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (wins[i][j] && wins[j][i]) return { ok: false, problem: `Hay arcos en los dos sentidos entre ${graph.names[i]} y ${graph.names[j]}.` }
      if (!wins[i][j] && !wins[j][i]) return { ok: false, problem: `Falta el arco entre ${graph.names[i]} y ${graph.names[j]}: en un torneo cada par de vértices tiene exactamente uno.` }
    }
  }
  return { ok: true, wins }
}

export type InsertionStep = { vertex: number; path: number[]; position: number }

// Camino hamiltoniano por inserción: el vértice v entra en el primer hueco i del camino actual con p_{i−1} → v → p_i
// (al principio si v → p₀, al final si p_last → v). Siempre existe un hueco.
export function hamiltonianPath(wins: boolean[][]): { path: number[]; steps: InsertionStep[] } {
  const path: number[] = []
  const steps: InsertionStep[] = []
  for (let v = 0; v < wins.length; v++) {
    let position = path.length
    if (path.length > 0) {
      if (wins[v][path[0]]) position = 0
      else if (!wins[path[path.length - 1]][v]) {
        // p_last ← v: hay un i con p_i → v y v → p_{i+1}.
        position = path.findIndex((p, i) => wins[p][v] && wins[v][path[i + 1]]) + 1
      }
    }
    path.splice(position, 0, v)
    steps.push({ vertex: v, path: [...path], position })
  }
  return { path, steps }
}

export const scores = (wins: boolean[][]) => wins.map((row) => row.filter(Boolean).length)

// Componentes fuertemente conexas por cierre transitivo (n pequeño).
export function strongComponents(wins: boolean[][]): number[][] {
  const n = wins.length
  const reach = wins.map((row, i) => row.map((x, j) => x || i === j))
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) if (reach[i][k]) for (let j = 0; j < n; j++) if (reach[k][j]) reach[i][j] = true
  const done = new Set<number>()
  const out: number[][] = []
  for (let i = 0; i < n; i++) {
    if (done.has(i)) continue
    const group = [...Array(n).keys()].filter((j) => reach[i][j] && reach[j][i])
    group.forEach((j) => done.add(j))
    out.push(group)
  }
  return out
}

// Circuito hamiltoniano de un torneo fuertemente conexo: se parte de un camino hamiltoniano y se cierra al estilo de
// Camion. Búsqueda en profundidad con poda (n ≤ 16 en la interfaz).
export function hamiltonianCircuit(wins: boolean[][]): number[] | null {
  const n = wins.length
  if (n < 3) return null
  const used = new Array<boolean>(n).fill(false)
  const path = [0]
  used[0] = true
  const extend = (): boolean => {
    if (path.length === n) return wins[path[n - 1]][0]
    const last = path[path.length - 1]
    for (let v = 1; v < n; v++) {
      if (used[v] || !wins[last][v]) continue
      used[v] = true
      path.push(v)
      if (extend()) return true
      path.pop()
      used[v] = false
    }
    return false
  }
  return extend() ? [...path] : null
}

// Números de caminos hamiltonianos: por el teorema de Rédei es impar en todo torneo.
export function countHamiltonianPaths(wins: boolean[][]): number {
  const n = wins.length
  const used = new Array<boolean>(n).fill(false)
  let count = 0
  const walk = (last: number, length: number) => {
    if (length === n) return void count++
    for (let v = 0; v < n; v++) if (!used[v] && (last < 0 || wins[last][v])) (used[v] = true, walk(v, length + 1), (used[v] = false))
  }
  walk(-1, 0)
  return count
}

// Un torneo es transitivo si no tiene ciclos: sus puntuaciones son 0, 1, …, n − 1.
export const isTransitive = (wins: boolean[][]) => [...scores(wins)].sort((a, b) => a - b).every((s, i) => s === i)

// Condición de Landau: s₁ ≤ … ≤ sₙ son las puntuaciones de algún torneo si y solo si Σ_{i≤k} sᵢ ≥ C(k, 2) y la suma total es C(n, 2).
export function landau(sorted: number[]): boolean {
  const n = sorted.length
  let sum = 0
  for (let k = 1; k <= n; k++) {
    sum += sorted[k - 1]
    if (sum < (k * (k - 1)) / 2) return false
  }
  return sum === (n * (n - 1)) / 2
}
