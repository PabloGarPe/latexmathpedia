// Cálculos de las animaciones de Modelos de Optimización de Redes: caminos de menor valor, flujo máximo y árbol de
// unión de valor mínimo. Puro. Las redes 1–5, la de F, 1, 2, S y la de F, 1, 2, 3, S son las de los apuntes.
import { dijkstra } from "../tools/networks/shortest.ts"
import { kruskal, prim } from "../tools/networks/spanning.ts"

export type Point = [number, number]
// [desde, hasta, peso]; `bend` curva el arco (positivo, hacia su izquierda).
export type Link = { from: number; to: number; weight: number; bend?: number }
export type Net = { names: string[]; at: Point[]; links: Link[] }

const net = (names: string, at: Point[], links: [string, string, number, number?][]): Net => {
  const list = names.split(" ")
  return { names: list, at, links: links.map(([from, to, weight, bend]) => ({ from: list.indexOf(from), to: list.indexOf(to), weight, bend })) }
}
export const graphOf = ({ names, links }: Net, directed: boolean) => ({ names, directed, weighted: true, edges: links.map(({ from, to, weight }) => ({ from, to, weight })) })

// ---- Caminos de menor valor ----
export const WAVES = {
  mapa: net("r a b c d e", [[0.4, 3], [3, 5.2], [3, 0.8], [6, 4.6], [6.6, 1], [9.4, 3.2]], [["r", "a", 2], ["r", "b", 7], ["a", "b", 3], ["a", "c", 8], ["b", "c", 2], ["b", "d", 6], ["c", "d", 3], ["c", "e", 5], ["d", "e", 1]]),
  apuntes: net("1 2 3 4 5", [[3.2, 4.8], [6.4, 4.8], [5.2, 1], [9.4, 3.2], [0.5, 1]], [["1", "2", 2, 0.16], ["2", "1", 2, 0.16], ["1", "3", 3], ["4", "2", 4], ["3", "4", 2], ["1", "5", 8], ["5", "3", 7, 0.13], ["3", "5", 7, 0.13]]),
} satisfies Record<string, Net>
export type WaveId = keyof typeof WAVES
// La red de los apuntes con un arco negativo: p₄₂ = −4.
export const NEGATIVE: Net = { ...WAVES.apuntes, links: WAVES.apuntes.links.map((link) => (link.weight === 4 ? { ...link, weight: -4 } : link)) }

export type Labels = { d: number[]; from: (number | null)[] }

// Cuándo llega a cada vértice una ola que sale del 0 y avanza una unidad de valor por segundo.
export function arrivals(network: Net): Labels {
  const result = dijkstra(graphOf(network, true), 0)
  if (!result.ok) throw new Error(result.error)
  return { d: result.dist, from: result.predNode }
}

// La ola en el instante `t`: qué vértices ha alcanzado, qué parte de cada arco ha recorrido y las etiquetas d e I que
// tienen los demás (el mejor camino que pasa solo por vértices ya alcanzados).
export function waveAt(network: Net, t: number): Labels & { closed: boolean[]; filled: number[] } {
  const { d: times, from: parents } = arrivals(network)
  const closed = times.map((time) => time <= t)
  const d = times.map((time, i) => (closed[i] ? time : Infinity))
  const from = parents.map((parent, i) => (closed[i] ? parent : null))
  for (const link of network.links) {
    if (!closed[link.from] || closed[link.to] || times[link.from] + link.weight >= d[link.to]) continue
    d[link.to] = times[link.from] + link.weight
    from[link.to] = link.from
  }
  // Una ola que llega tarde se para: el vértice de destino ya estaba alcanzado.
  const filled = network.links.map((link) => (closed[link.from] ? Math.min(Math.max((Math.min(t, times[link.to]) - times[link.from]) / link.weight, 0), 1) : 0))
  return { d, from, closed, filled }
}

export type LabelStep = Labels & { closed: boolean[]; chosen: number | null; improved: number[]; ignored: number | null }
// Dijkstra y Ford-Moore-Bellman como en los apuntes. Solo cambia una cosa: si mejora un vértice que ya había salido de V',
// el segundo lo vuelve a meter (`reopen`).
export function labelSteps(network: Net, reopen: boolean): LabelStep[] {
  const n = network.names.length
  const d = Array<number>(n).fill(Infinity)
  const from = Array<number | null>(n).fill(null)
  const closed = Array.from({ length: n }, (_, i) => i === 0)
  d[0] = 0
  for (const link of network.links) if (link.from === 0) [d[link.to], from[link.to]] = [link.weight, 0]
  const steps: LabelStep[] = []
  const save = (chosen: number | null, improved: number[], ignored: number | null) => steps.push({ d: [...d], from: [...from], closed: [...closed], chosen, improved, ignored })
  save(null, [], null)
  while (closed.includes(false)) {
    const v = closed.reduce((best, done, i) => (!done && (best < 0 || d[i] < d[best]) ? i : best), -1)
    closed[v] = true
    const improved: number[] = []
    let ignored: number | null = null
    for (const link of network.links) {
      if (link.from !== v || d[v] + link.weight >= d[link.to]) continue
      if (closed[link.to] && !reopen) ignored = link.to
      else {
        ;[d[link.to], from[link.to], closed[link.to]] = [d[v] + link.weight, v, false]
        improved.push(link.to)
      }
    }
    save(v, improved, ignored)
  }
  return steps
}

// Un circuito a → b → c → a colgado del camino r → a → b → s. El último arco se elige.
export const LOOP = { net: (back: number) => net("r a b c s", [[0.4, 1.2], [3.2, 1.2], [6.6, 1.2], [4.9, 4.6], [9.4, 1.2]], [["r", "a", 3], ["a", "b", 2], ["b", "c", 1], ["c", "a", back], ["b", "s", 1]]), straight: 6, lap: (back: number) => 3 + back }

// ---- Flujo máximo ----
export const PIPES = {
  apuntes: net("F 1 2 3 S", [[0.4, 2.1], [3.5, 2.1], [6.5, 2.1], [6.5, 5.4], [9.6, 2.1]], [["F", "1", 2], ["1", "2", 3], ["2", "S", 2], ["1", "3", 4], ["3", "S", 1], ["F", "2", 3, -0.18]]),
  mil: net("F 1 2 S", [[0.4, 3], [5, 5.2], [5, 0.8], [9.6, 3]], [["F", "2", 1000], ["2", "1", 1], ["1", "S", 1000], ["F", "1", 1000], ["2", "S", 1000]]),
} satisfies Record<string, Net>
export type PipesId = keyof typeof PIPES
// La red del primer ejemplo de cuasicamino, con el flujo de valor 7 que trae.
export const DETOUR = { net: net("F 1 2 S", [[0.4, 1], [5, 5], [5, 1], [9.6, 1]], [["F", "1", 5], ["F", "2", 5], ["2", "1", 2], ["1", "S", 4], ["2", "S", 8]]), flow: [2, 5, 2, 4, 3] }
// Mandar δ más por F → 1 ← 2 → S: por el arco negativo pasa δ menos.
export const detourFlow = (delta: number) => DETOUR.flow.map((flow, i) => flow + (i === 0 || i === 4 ? delta : i === 2 ? -delta : 0))

export type Hop = { link: number; forward: boolean; slack: number }
// Cómo se puede ir de `u` a `v`: hacia delante si el arco no está saturado, hacia atrás si lleva flujo. Si no se puede,
// `slack` es 0; null si no hay arco que los una.
export function hop({ links }: Net, flow: number[], u: number, v: number): Hop | null {
  const hops = links.flatMap((link, i): Hop[] => (link.from === u && link.to === v ? [{ link: i, forward: true, slack: link.weight - flow[i] }] : link.from === v && link.to === u ? [{ link: i, forward: false, slack: flow[i] }] : []))
  return hops.sort((a, b) => b.slack - a.slack)[0] ?? null
}
export function hopsOf(network: Net, flow: number[], path: number[]): Hop[] {
  return path.slice(1).flatMap((v, i) => hop(network, flow, path[i], v) ?? [])
}
export const slackOf = (hops: Hop[]) => Math.min(...hops.map(({ slack }) => slack))
export function push(flow: number[], hops: Hop[]): number[] {
  const amount = slackOf(hops)
  const next = [...flow]
  for (const { link, forward } of hops) next[link] += forward ? amount : -amount
  return next
}
// Los vértices a los que se llega desde F por cuasicaminos de flujo aumentable.
export function reachable(network: Net, flow: number[]): boolean[] {
  const seen = network.names.map((_, i) => i === 0)
  const queue = [0]
  for (let u = queue.shift(); u !== undefined; u = queue.shift()) {
    seen.forEach((done, v) => {
      if (done || !(hop(network, flow, u, v)?.slack ?? 0)) return
      seen[v] = true
      queue.push(v)
    })
  }
  return seen
}
// El cuasicamino aumentable con más arcos: la peor elección posible, a propósito.
export function longestAugmenting(network: Net, flow: number[]): number[] | null {
  let best: number[] | null = null
  const sink = network.names.length - 1
  const visit = (path: number[]) => {
    const u = path[path.length - 1]
    if (u === sink) {
      if (!best || path.length > best.length) best = path
      return
    }
    for (let v = 1; v <= sink; v++) if (!path.includes(v) && (hop(network, flow, u, v)?.slack ?? 0) > 0) visit([...path, v])
  }
  visit([0])
  return best
}
export const flowValue = ({ links }: Net, flow: number[]) => links.reduce((sum, link, i) => sum + (link.from === 0 ? flow[i] : 0), 0)

// Los arcos que salen de B y los que entran, lo que cabe por los primeros y el flujo neto.
export function cutOf({ links }: Net, flow: number[], inside: boolean[]) {
  const out = links.flatMap((link, i) => (inside[link.from] && !inside[link.to] ? [i] : []))
  const back = links.flatMap((link, i) => (!inside[link.from] && inside[link.to] ? [i] : []))
  const sum = (list: number[]) => list.reduce((total, i) => total + flow[i], 0)
  return { out, back, capacity: out.reduce((total, i) => total + links[i].weight, 0), net: sum(out) - sum(back) }
}

// ---- Árbol de unión de valor mínimo ----
export const TOWNS = net(
  "A B C D E F G H",
  [[0.6, 4.4], [3.4, 5.5], [6.4, 5.3], [9.4, 4.6], [1.4, 0.8], [4.5, 2.3], [7, 1.8], [9.4, 0.7]],
  [["A", "B", 4], ["A", "E", 10], ["B", "E", 8], ["B", "C", 6], ["B", "F", 7], ["C", "F", 5], ["C", "D", 11], ["C", "G", 9], ["D", "G", 12], ["D", "H", 13], ["E", "F", 3], ["F", "G", 2], ["G", "H", 1]],
)
export const costOf = (edges: number[]) => edges.reduce((sum, i) => sum + TOWNS.links[i].weight, 0)
export const primOrder = (start: number) => prim(graphOf(TOWNS, false), start).treeEdges
export const KRUSKAL = kruskal(graphOf(TOWNS, false)).treeEdges
// Las aristas que Kruskal ha descartado al llevar `count` puestas: más baratas que la última y fuera del árbol.
export const discarded = (count: number) => TOWNS.links.flatMap((link, i) => (count > 0 && link.weight < TOWNS.links[KRUSKAL[count - 1]].weight && !KRUSKAL.includes(i) ? [i] : []))

export const BAD_TREE = ["AE", "BE", "BF", "BC", "CG", "DG", "DH"].map((pair) => TOWNS.links.findIndex(({ from, to }) => TOWNS.names[from] + TOWNS.names[to] === pair))
// Las aristas del árbol que forman ciclo con `edge`: la cadena que ya unía sus extremos.
export function cycleWith(tree: number[], edge: number): number[] {
  const { from, to } = TOWNS.links[edge]
  const visit = (node: number, used: number[]): number[] | null => {
    if (node === to) return used
    for (const i of tree) {
      const link = TOWNS.links[i]
      if (used.includes(i) || (link.from !== node && link.to !== node)) continue
      const found = visit(link.from === node ? link.to : link.from, [...used, i])
      if (found) return found
    }
    return null
  }
  return visit(from, []) ?? []
}
export const dearest = (edges: number[]) => edges.reduce((best, i) => (TOWNS.links[i].weight > TOWNS.links[best].weight ? i : best), edges[0])

// Las aristas con un extremo en la zona y otro fuera, de la más barata a la más cara.
export const border = (inside: boolean[]) =>
  TOWNS.links
    .flatMap((link, i) => (inside[link.from] !== inside[link.to] ? [i] : []))
    .sort((a, b) => TOWNS.links[a].weight - TOWNS.links[b].weight)
