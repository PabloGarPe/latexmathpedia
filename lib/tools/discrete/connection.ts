// Conexión, raíces y árboles (Modelos de Optimización de Redes, temas 1–2): componentes conexas o fuertemente conexas, raíces de un
// grafo orientado, ¿es árbol, bosque o arborescencia?, niveles y altura, y puntos de corte e istmos en un grafo no orientado.
import type { Graph } from "../graphs/graph.ts"

const adjacency = (graph: Graph, mode: "out" | "undirected"): number[][] => {
  const adj: number[][] = graph.names.map(() => [])
  for (const e of graph.edges) {
    if (e.from === e.to) continue
    adj[e.from].push(e.to)
    if (mode === "undirected" || !graph.directed) adj[e.to].push(e.from)
  }
  return adj
}

export function reach(adj: number[][], start: number, skipNode = -1, skipEdge?: [number, number]): boolean[] {
  const seen = new Array<boolean>(adj.length).fill(false)
  if (start === skipNode) return seen
  const stack = [start]
  seen[start] = true
  while (stack.length) {
    const v = stack.pop()!
    for (const w of adj[v]) {
      if (w === skipNode || seen[w]) continue
      if (skipEdge && ((v === skipEdge[0] && w === skipEdge[1]) || (v === skipEdge[1] && w === skipEdge[0]))) continue
      seen[w] = true
      stack.push(w)
    }
  }
  return seen
}

export function weakComponents(graph: Graph): number[][] {
  const adj = adjacency(graph, "undirected")
  const comp = new Array<number>(adj.length).fill(-1)
  const out: number[][] = []
  for (let v = 0; v < adj.length; v++) {
    if (comp[v] >= 0) continue
    const seen = reach(adj, v)
    const members = seen.flatMap((s, i) => (s ? [i] : []))
    members.forEach((m) => (comp[m] = out.length))
    out.push(members)
  }
  return out
}

export function strongComponentsOf(graph: Graph): number[][] {
  const adj = adjacency(graph, "out")
  const reachable = adj.map((_, v) => reach(adj, v))
  const done = new Array<boolean>(adj.length).fill(false)
  const out: number[][] = []
  for (let v = 0; v < adj.length; v++) {
    if (done[v]) continue
    const members = adj.map((_, w) => w).filter((w) => reachable[v][w] && reachable[w][v])
    members.forEach((m) => (done[m] = true))
    out.push(members)
  }
  return out
}

// Raíces de un grafo orientado: los vértices desde los que se llega a todos los demás.
export const roots = (graph: Graph): number[] => {
  const adj = adjacency(graph, "out")
  return adj.flatMap((_, v) => (reach(adj, v).every(Boolean) ? [v] : []))
}

// Aristas entre componentes fuertes (el grafo condensado, que no tiene circuitos).
export function condensation(graph: Graph, components: number[][]): [number, number][] {
  const of = new Array<number>(graph.names.length).fill(0)
  components.forEach((c, i) => c.forEach((v) => (of[v] = i)))
  const seen = new Set<string>()
  const out: [number, number][] = []
  for (const e of graph.edges) {
    const a = of[e.from]
    const b = of[e.to]
    if (a !== b && !seen.has(`${a}-${b}`)) (seen.add(`${a}-${b}`), out.push([a, b]))
  }
  return out
}

export type Cut = { articulation: number[]; bridges: [number, number][] }

// Puntos de corte e istmos de un grafo no orientado, por eliminación (n ≤ 40): se quita el vértice o la arista y se cuentan componentes.
export function cutElements(graph: Graph): Cut {
  const adj = adjacency(graph, "undirected")
  const n = adj.length
  const count = (skipNode: number, skipEdge?: [number, number]) => {
    let c = 0
    const seen = new Array<boolean>(n).fill(false)
    for (let v = 0; v < n; v++) {
      if (v === skipNode || seen[v]) continue
      c++
      reach(adj, v, skipNode, skipEdge).forEach((s, i) => s && (seen[i] = true))
    }
    return c
  }
  const base = count(-1)
  const articulation: number[] = []
  for (let v = 0; v < n; v++) {
    const isolated = adj[v].length === 0
    if (!isolated && count(v) > base) articulation.push(v)
  }
  const bridges: [number, number][] = []
  const seenEdge = new Set<string>()
  for (const e of graph.edges) {
    if (e.from === e.to) continue
    const key = `${Math.min(e.from, e.to)}-${Math.max(e.from, e.to)}`
    if (seenEdge.has(key)) continue
    seenEdge.add(key)
    if (count(-1, [e.from, e.to]) > base) bridges.push([e.from, e.to])
  }
  return { articulation, bridges }
}

export type TreeKind = { loops: number; cyclomatic: number; acyclic: boolean; connected: boolean; kind: "árbol" | "bosque" | "con ciclos" }

// Grafo no orientado: número ciclomático E − V + c; es bosque si vale 0 y árbol si además es conexo.
export function treeKind(graph: Graph): TreeKind {
  const comps = weakComponents(graph).length
  const loops = graph.edges.filter((e) => e.from === e.to).length
  const cyclomatic = graph.edges.length - graph.names.length + comps
  const acyclic = cyclomatic === 0 && loops === 0
  return { loops, cyclomatic, acyclic, connected: comps === 1, kind: !acyclic ? "con ciclos" : comps === 1 ? "árbol" : "bosque" }
}

export type Arborescence = { ok: boolean; reason: string; levels: number[]; height: number; leaves: number[] }

// ¿Es el grafo orientado una arborescencia de salida con raíz r? Grado de entrada 0 en r y 1 en los demás, y todos alcanzables desde r.
export function checkArborescence(graph: Graph, root: number): Arborescence {
  const n = graph.names.length
  const indeg = new Array<number>(n).fill(0)
  const outdeg = new Array<number>(n).fill(0)
  for (const e of graph.edges) (indeg[e.to]++, outdeg[e.from]++)
  const fail = (reason: string): Arborescence => ({ ok: false, reason, levels: [], height: 0, leaves: [] })
  if (indeg[root] !== 0) return fail(`la raíz tiene ${indeg[root]} arco(s) de entrada`)
  const bad = indeg.findIndex((d, v) => v !== root && d !== 1)
  if (bad >= 0) return fail(`${graph.names[bad]} tiene grado de entrada ${indeg[bad]} (debe ser 1)`)
  const adj = adjacency(graph, "out")
  const levels = new Array<number>(n).fill(-1)
  levels[root] = 1
  const queue = [root]
  while (queue.length) {
    const v = queue.shift()!
    for (const w of adj[v]) if (levels[w] < 0) (levels[w] = levels[v] + 1, queue.push(w))
  }
  const unreached = levels.findIndex((l) => l < 0)
  if (unreached >= 0) return fail(`no se llega a ${graph.names[unreached]} desde la raíz`)
  return { ok: true, reason: "", levels, height: Math.max(...levels), leaves: outdeg.flatMap((d, v) => (d === 0 ? [v] : [])) }
}
