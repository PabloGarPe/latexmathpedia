// Caminos y circuitos eulerianos (Hierholzer) y hamiltonianos (vuelta atrás).
import { connectedComponents, neighbours, type Graph } from "../graphs/graph.ts"

export type EulerResult = {
  kind: "circuit" | "trail" | "none"
  // Nodos del recorrido, en orden (en un circuito, el primero y el último coinciden).
  path: number[]
  // Índices de las aristas en el orden del recorrido.
  edgeOrder: number[]
  // Por qué sí o por qué no, una frase cada razón.
  reasons: string[]
  oddNodes: number[]
}

// Recorrido euleriano: pasa por todas las aristas una sola vez. Los nodos sin aristas no cuentan para la conexión.
export function euler(graph: Graph): EulerResult {
  const n = graph.names.length
  const name = (i: number) => graph.names[i]
  const none = (reasons: string[], oddNodes: number[] = []): EulerResult => ({ kind: "none", path: [], edgeOrder: [], reasons, oddNodes })
  if (graph.edges.length === 0) return none(["El grafo no tiene aristas: no hay nada que recorrer."])

  const withEdges = new Set(graph.edges.flatMap((edge) => [edge.from, edge.to]))
  const connected = connectedComponents(graph).filter((component) => component.some((node) => withEdges.has(node))).length === 1
  const reasons: string[] = []
  let start = -1
  let kind: "circuit" | "trail" | "none" = "none"
  let oddNodes: number[] = []

  if (graph.directed) {
    const outs = Array<number>(n).fill(0)
    const ins = Array<number>(n).fill(0)
    for (const { from, to } of graph.edges) {
      outs[from]++
      ins[to]++
    }
    const plus = [...Array(n).keys()].filter((i) => outs[i] - ins[i] === 1)
    const minus = [...Array(n).keys()].filter((i) => ins[i] - outs[i] === 1)
    const unbalanced = [...Array(n).keys()].filter((i) => Math.abs(outs[i] - ins[i]) > 1)
    const balanced = [...Array(n).keys()].every((i) => outs[i] === ins[i])
    oddNodes = [...Array(n).keys()].filter((i) => outs[i] !== ins[i])
    if (!connected) reasons.push("Las aristas no forman un único grupo conexo (como grafo no dirigido).")
    if (balanced) {
      reasons.push("Todos los nodos tienen grado de entrada igual al de salida.")
      if (connected) {
        kind = "circuit"
        start = [...withEdges][0]
      }
    } else if (unbalanced.length === 0 && plus.length === 1 && minus.length === 1) {
      reasons.push(`Solo ${name(plus[0])} tiene una salida más que entradas y solo ${name(minus[0])} una entrada más que salidas: el camino va de ${name(plus[0])} a ${name(minus[0])}.`)
      if (connected) {
        kind = "trail"
        start = plus[0]
      }
    } else {
      reasons.push(`Los grados de entrada y salida no cuadran en ${oddNodes.map(name).join(", ")}: haría falta que todos estén equilibrados, o que solo uno sobre en salida y otro en entrada.`)
    }
  } else {
    const degree = Array<number>(n).fill(0)
    for (const { from, to } of graph.edges) {
      degree[from]++
      degree[to]++
    }
    oddNodes = [...Array(n).keys()].filter((i) => degree[i] % 2 === 1)
    if (!connected) reasons.push("Las aristas no forman un único grupo conexo.")
    if (oddNodes.length === 0) {
      reasons.push("Todos los nodos tienen grado par.")
      if (connected) {
        kind = "circuit"
        start = [...withEdges][0]
      }
    } else if (oddNodes.length === 2) {
      reasons.push(`Exactamente dos nodos tienen grado impar (${oddNodes.map(name).join(" y ")}): el camino empieza en uno y termina en el otro.`)
      if (connected) {
        kind = "trail"
        start = oddNodes[0]
      }
    } else {
      reasons.push(`Hay ${oddNodes.length} nodos de grado impar (${oddNodes.map(name).join(", ")}); solo puede haber 0 (circuito) o 2 (camino).`)
    }
  }
  if (kind === "none") return none(reasons, oddNodes)
  if (connected) reasons.push("Las aristas forman un único grupo conexo.")

  // Hierholzer: se avanza por aristas sin usar hasta quedar atascado y se vuelve hacia atrás cosiendo los ciclos.
  const incident: [number, number][][] = Array.from({ length: n }, () => [])
  graph.edges.forEach((edge, index) => {
    incident[edge.from].push([edge.to, index])
    if (!graph.directed && edge.from !== edge.to) incident[edge.to].push([edge.from, index])
  })
  const used = new Set<number>()
  const pointer = Array<number>(n).fill(0)
  const stack: { node: number; via: number }[] = [{ node: start, via: -1 }]
  const nodes: number[] = []
  const edgesBack: number[] = []
  while (stack.length > 0) {
    const top = stack[stack.length - 1]
    let advanced = false
    while (pointer[top.node] < incident[top.node].length) {
      const [next, index] = incident[top.node][pointer[top.node]++]
      if (used.has(index)) continue
      used.add(index)
      stack.push({ node: next, via: index })
      advanced = true
      break
    }
    if (!advanced) {
      stack.pop()
      nodes.push(top.node)
      if (top.via >= 0) edgesBack.push(top.via)
    }
  }
  return { kind, path: nodes.reverse(), edgeOrder: edgesBack.reverse(), reasons, oddNodes }
}

export const MAX_HAMILTON_NODES = 20
const MAX_STEPS = 3_000_000

export type HamiltonResult = {
  path: number[] | null
  cycle: number[] | null
  // true si la búsqueda se cortó por tardar demasiado: «no hay» puede no ser cierto.
  incomplete: boolean
  steps: number
}

// Camino y ciclo hamiltonianos por vuelta atrás: se va extendiendo el camino con un nodo sin visitar adyacente al último.
export function hamilton(graph: Graph): HamiltonResult {
  const n = graph.names.length
  const adjacent = neighbours(graph).map((list, i) => list.filter((j) => j !== i))
  let steps = 0
  let incomplete = false

  const search = (starts: number[], needCycle: boolean): number[] | null => {
    const visited = Array<boolean>(n).fill(false)
    const path: number[] = []
    const extend = (node: number): boolean => {
      if (++steps > MAX_STEPS) {
        incomplete = true
        return false
      }
      visited[node] = true
      path.push(node)
      if (path.length === n) {
        if (!needCycle || adjacent[node].includes(path[0])) return true
      } else {
        for (const next of adjacent[node]) if (!visited[next] && extend(next)) return true
      }
      visited[node] = false
      path.pop()
      return false
    }
    for (const start of starts) if (extend(start)) return [...path]
    return null
  }

  const path = search([...Array(n).keys()], false)
  // El ciclo se puede empezar en cualquier nodo, así que basta con probar desde el primero.
  const cycle = n >= (graph.directed ? 2 : 3) ? search([0], true) : null
  return { path, cycle: cycle ? [...cycle, cycle[0]] : null, incomplete, steps }
}
