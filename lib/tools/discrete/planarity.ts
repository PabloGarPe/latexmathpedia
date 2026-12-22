// Planaridad (apuntes de AMD, tema de grafos): fórmula de Euler V − E + F = 1 + C, cotas E ≤ 3V − 6 y E ≤ 2V − 4 (bipartitos),
// presencia de K₅ y K₃,₃ y un test **exacto** para grafos pequeños: un grafo conexo es plano si y solo si alguna
// distribución cíclica de los vecinos de cada vértice (sistema de rotación) da V − E + F = 2 al trazar las caras.
// Antes se simplifica sin cambiar la planaridad: se quitan los vértices de grado ≤ 1 y se «suprimen» los de grado 2.
import type { Graph } from "../graphs/graph.ts"

export const MAX_ROTATIONS = 3_000_000

export type PlanarityResult = {
  vertices: number
  edges: number
  components: number
  // Grafo simple subyacente (sin lazos ni aristas repetidas): lo que se estudia.
  simpleEdges: number
  loops: number
  repeated: number
  // `null` si la búsqueda exacta no cabe en el límite.
  planar: boolean | null
  reason: string
  // Caras de un dibujo plano: 1 + C − V + E (solo si es plano).
  faces: number | null
  bipartite: boolean
  edgeBound: { limit: number; holds: boolean; kind: "3V−6" | "2V−4" } | null
  containsK5: boolean
  containsK33: boolean
}

type Adjacency = Set<number>[]

function simpleAdjacency(graph: Graph): { adjacency: Adjacency; loops: number; repeated: number } {
  const adjacency: Adjacency = graph.names.map(() => new Set<number>())
  let loops = 0
  let repeated = 0
  for (const { from, to } of graph.edges) {
    if (from === to) {
      loops++
      continue
    }
    if (adjacency[from].has(to)) repeated++
    adjacency[from].add(to)
    adjacency[to].add(from)
  }
  return { adjacency, loops, repeated }
}

function componentsOf(adjacency: Adjacency): number[][] {
  const seen = new Set<number>()
  const out: number[][] = []
  for (let start = 0; start < adjacency.length; start++) {
    if (seen.has(start)) continue
    const stack = [start]
    const component: number[] = []
    seen.add(start)
    while (stack.length) {
      const v = stack.pop()!
      component.push(v)
      for (const w of adjacency[v]) if (!seen.has(w)) (seen.add(w), stack.push(w))
    }
    out.push(component)
  }
  return out
}

function isBipartite(adjacency: Adjacency): boolean {
  const color = new Array<number>(adjacency.length).fill(-1)
  for (let s = 0; s < adjacency.length; s++) {
    if (color[s] >= 0) continue
    color[s] = 0
    const queue = [s]
    for (let i = 0; i < queue.length; i++) {
      for (const w of adjacency[queue[i]]) {
        if (color[w] < 0) (color[w] = 1 - color[queue[i]], queue.push(w))
        else if (color[w] === color[queue[i]]) return false
      }
    }
  }
  return true
}

const edgeCount = (adjacency: Adjacency) => adjacency.reduce((s, set) => s + set.size, 0) / 2

// Quita grados ≤ 1 y suprime los de grado 2 hasta que no se pueda más: la planaridad no cambia.
function reduce(adjacency: Adjacency): Adjacency {
  const adj: Adjacency = adjacency.map((set) => new Set(set))
  let changed = true
  while (changed) {
    changed = false
    for (let v = 0; v < adj.length; v++) {
      const d = adj[v].size
      if (d === 0) continue
      if (d === 1) {
        const [w] = [...adj[v]]
        adj[w].delete(v)
        adj[v].clear()
        changed = true
      } else if (d === 2) {
        const [a, b] = [...adj[v]]
        adj[a].delete(v)
        adj[b].delete(v)
        adj[v].clear()
        adj[a].add(b)
        adj[b].add(a)
        changed = true
      }
    }
  }
  return adj
}

// ¿Tiene el componente (grafo conexo con vértices de grado ≥ 3) un sistema de rotación con V − E + F = 2?
function planarByRotations(adjacency: Adjacency, vertices: number[]): boolean | null {
  const index = new Map(vertices.map((v, i) => [v, i]))
  const neighbours = vertices.map((v) => [...adjacency[v]].map((w) => index.get(w)!))
  const n = vertices.length
  const edges = neighbours.reduce((s, list) => s + list.length, 0) / 2
  const target = edges - n + 2
  let total = 1
  for (const list of neighbours) {
    for (let k = 2; k < list.length; k++) total *= k
    if (total > MAX_ROTATIONS) return null
  }
  // Para cada vértice, todas las ordenaciones cíclicas de sus vecinos (el primero fijo).
  const orders = neighbours.map((list) => cyclicOrders(list))
  const pick = new Array<number>(n).fill(0)
  const dartId = new Map<string, number>()
  neighbours.forEach((list, u) => list.forEach((v) => dartId.set(`${u},${v}`, dartId.size)))
  const succ = new Array<number>(dartId.size).fill(0)
  const seen = new Array<number>(dartId.size).fill(0)
  let stamp = 0

  const countFaces = () => {
    // next(u→v) = v→(vecino que sigue a u en la rotación de v)
    for (let u = 0; u < n; u++) {
      for (const v of neighbours[u]) {
        const order = orders[v][pick[v]]
        const i = order.indexOf(u)
        succ[dartId.get(`${u},${v}`)!] = dartId.get(`${v},${order[(i + 1) % order.length]}`)!
      }
    }
    stamp++
    let faces = 0
    for (let d = 0; d < succ.length; d++) {
      if (seen[d] === stamp) continue
      faces++
      let cursor = d
      while (seen[cursor] !== stamp) (seen[cursor] = stamp, (cursor = succ[cursor]))
    }
    return faces
  }

  const search = (v: number): boolean => {
    if (v === n) return countFaces() === target
    for (let k = 0; k < orders[v].length; k++) {
      pick[v] = k
      if (search(v + 1)) return true
    }
    return false
  }
  return search(0)
}

function cyclicOrders(list: number[]): number[][] {
  if (list.length <= 2) return [list]
  const [first, ...rest] = list
  const out: number[][] = []
  const permute = (prefix: number[], remaining: number[]) => {
    if (remaining.length === 0) return void out.push([first, ...prefix])
    remaining.forEach((x, i) => permute([...prefix, x], [...remaining.slice(0, i), ...remaining.slice(i + 1)]))
  }
  permute([], rest)
  return out
}

// ¿Contiene K₅ o K₃,₃ como subgrafo?
function hasClique(adjacency: Adjacency, size: number): boolean {
  const n = adjacency.length
  const grow = (chosen: number[], from: number): boolean => {
    if (chosen.length === size) return true
    for (let v = from; v < n; v++) if (chosen.every((u) => adjacency[u].has(v)) && grow([...chosen, v], v + 1)) return true
    return false
  }
  return grow([], 0)
}

function hasK33(adjacency: Adjacency): boolean {
  const n = adjacency.length
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      for (let c = b + 1; c < n; c++) {
        const common = [...adjacency[a]].filter((v) => adjacency[b].has(v) && adjacency[c].has(v) && v !== a && v !== b && v !== c)
        if (common.length >= 3) return true
      }
    }
  }
  return false
}

export function planarity(graph: Graph): PlanarityResult {
  const { adjacency, loops, repeated } = simpleAdjacency(graph)
  const n = adjacency.length
  const m = edgeCount(adjacency)
  const comps = componentsOf(adjacency)
  const bipartite = isBipartite(adjacency)
  const containsK5 = hasClique(adjacency, 5)
  const containsK33 = hasK33(adjacency)
  const edgeBound = n >= 3 ? (bipartite ? { limit: 2 * n - 4, holds: m <= 2 * n - 4, kind: "2V−4" as const } : { limit: 3 * n - 6, holds: m <= 3 * n - 6, kind: "3V−6" as const }) : null
  const base = { vertices: n, edges: graph.edges.length, components: comps.length, simpleEdges: m, loops, repeated, bipartite, edgeBound, containsK5, containsK33 }
  const fail = (reason: string): PlanarityResult => ({ ...base, planar: false, reason, faces: null })
  if (containsK5) return fail("Contiene K₅ como subgrafo: por el teorema de Kuratowski no es plano.")
  if (containsK33) return fail("Contiene K₃,₃ como subgrafo: por el teorema de Kuratowski no es plano.")
  if (edgeBound && !edgeBound.holds) return fail(`Tiene ${m} aristas y el máximo de un grafo plano ${bipartite ? "bipartito " : ""}con ${n} vértices es ${edgeBound.limit} (${edgeBound.kind}).`)

  const reduced = reduce(adjacency)
  for (const component of componentsOf(reduced)) {
    if (component.length < 5) continue
    const verdict = planarByRotations(reduced, component)
    if (verdict === null) return { ...base, planar: null, reason: "El grafo es demasiado grande para la búsqueda exacta (tras simplificarlo quedan demasiadas formas de ordenar los vecinos).", faces: null }
    if (!verdict) return fail("Ninguna forma de ordenar los vecinos alrededor de cada vértice da un dibujo sin cruces: tiene una subdivisión de K₅ o K₃,₃ (teorema de Kuratowski).")
  }
  return { ...base, planar: true, reason: "Se puede dibujar en el plano sin que se crucen las aristas.", faces: 1 + comps.length - n + m }
}
