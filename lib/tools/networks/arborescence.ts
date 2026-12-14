// Arborescencia de coste mínimo (Chu-Liu/Edmonds): el árbol dirigido de menor coste que parte de una raíz y llega a todos
// los nodos. Se elige para cada nodo el arco de entrada más barato; si forman ciclos, se contraen restando a los arcos que
// entran el coste del arco elegido que llega al mismo nodo, y se repite. Después se deshacen las contracciones. Pura.
import type { Graph } from "../graphs/graph.ts"
import { dist } from "./format.ts"
import type { Search } from "./shortest.ts"

export type ArborescenceStep = {
  kind: "start" | "choose" | "contract" | "expand" | "done"
  // Aristas (índices del grafo original) que se resaltan.
  edges: number[]
  // Nodos originales del ciclo que se contrae o se deshace.
  cycleNodes: number[]
  note: string
}

export type ArborescenceResult = { steps: ArborescenceStep[]; tree: number[]; cost: number; rounds: number }

type CurrentEdge = { from: number; to: number; w: number; orig: number }

type Level = {
  n: number
  edges: CurrentEdge[]
  chosen: (CurrentEdge | null)[]
  cycles: number[][]
  // Nodos originales de cada nodo actual.
  members: number[][]
}

const MAX_ROUNDS = 100

export function minimumArborescence(graph: Graph, root: number): Search<ArborescenceResult> {
  const names = graph.names
  const nameOfMembers = (members: number[]) => (members.length === 1 ? names[members[0]] : `{${members.map((i) => names[i]).join(", ")}}`)
  const edgeName = (e: number) => `${names[graph.edges[e].from]}→${names[graph.edges[e].to]}`
  const weight = (e: number) => graph.edges[e].weight ?? 1
  if (!graph.directed) return { ok: false, error: "Una arborescencia es un árbol dirigido: escribe el grafo con arcos (A->B)." }

  let n = names.length
  let currentRoot = root
  let edges: CurrentEdge[] = graph.edges.flatMap((edge, i) => (edge.from !== edge.to && edge.to !== root ? [{ from: edge.from, to: edge.to, w: weight(i), orig: i }] : []))
  let members: number[][] = names.map((_, i) => [i])
  const levels: Level[] = []
  const steps: ArborescenceStep[] = [{ kind: "start", edges: [], cycleNodes: [], note: `Se busca el árbol dirigido de menor coste que sale de ${names[root]} y llega a todos los nodos.` }]

  let base: number[] = []
  for (let round = 1; ; round++) {
    if (round > MAX_ROUNDS) return { ok: false, error: "Demasiadas contracciones." }
    const chosen: (CurrentEdge | null)[] = Array(n).fill(null)
    for (const edge of edges) {
      const best = chosen[edge.to]
      if (edge.to !== currentRoot && (best === null || edge.w < best.w || (edge.w === best.w && edge.orig < best.orig))) chosen[edge.to] = edge
    }
    const missing = chosen.flatMap((edge, v) => (v !== currentRoot && edge === null ? [v] : []))
    if (missing.length > 0) {
      const lost = missing.flatMap((v) => members[v])
      return { ok: false, error: `No existe la arborescencia: no llega ningún arco a ${lost.map((i) => names[i]).join(", ")} (o solo llegan desde ${names[root]} pasando por la raíz), así que ${lost.length === 1 ? "no es alcanzable" : "no son alcanzables"} desde ${names[root]}.` }
    }
    // Ciclos del grafo funcional «cada nodo apunta al origen de su arco elegido».
    const state = Array<number>(n).fill(0)
    const cycles: number[][] = []
    for (let start = 0; start < n; start++) {
      if (state[start] !== 0) continue
      const path: number[] = []
      let v = start
      while (v !== currentRoot && state[v] === 0) {
        state[v] = 1
        path.push(v)
        v = (chosen[v] as CurrentEdge).from
      }
      if (v !== currentRoot && state[v] === 1) cycles.push(path.slice(path.indexOf(v)))
      for (const u of path) state[u] = 2
    }
    const chosenText = chosen.flatMap((edge, v) => (edge ? [`${nameOfMembers(members[v])}: ${edgeName(edge.orig)} (${dist(edge.w)})`] : []))
    const reduced = round > 1 ? " Los pesos son los reducidos tras las contracciones." : ""
    if (cycles.length === 0) {
      base = chosen.flatMap((edge) => (edge ? [edge.orig] : []))
      levels.push({ n, edges, chosen, cycles, members })
      steps.push({
        kind: "choose",
        edges: base,
        cycleNodes: [],
        note: `Se elige para cada nodo el arco de entrada más barato: ${chosenText.join("; ")}.${reduced} No forman ningún ciclo, así que ${round === 1 ? "ya es la arborescencia mínima" : "es la arborescencia del grafo contraído"}.`,
      })
      break
    }
    steps.push({
      kind: "choose",
      edges: chosen.flatMap((edge) => (edge ? [edge.orig] : [])),
      cycleNodes: cycles.flatMap((cycle) => cycle.flatMap((v) => members[v])),
      note: `Se elige para cada nodo el arco de entrada más barato: ${chosenText.join("; ")}.${reduced} Forman ${cycles.length === 1 ? "un ciclo" : `${cycles.length} ciclos`}: ${cycles.map((cycle) => cycle.map((v) => nameOfMembers(members[v])).join(" → ")).join(" y ")}.`,
    })
    // Contracción: cada ciclo pasa a ser un nodo y los arcos que entran restan el coste del arco elegido en su destino.
    const component = Array<number>(n).fill(-1)
    const nextMembers: number[][] = []
    cycles.forEach((cycle) => {
      cycle.forEach((v) => (component[v] = nextMembers.length))
      nextMembers.push(cycle.flatMap((v) => members[v]))
    })
    for (let v = 0; v < n; v++) {
      if (component[v] < 0) {
        component[v] = nextMembers.length
        nextMembers.push(members[v])
      }
    }
    const inCycle = new Set(cycles.flat())
    const nextEdges: CurrentEdge[] = []
    for (const edge of edges) {
      const from = component[edge.from]
      const to = component[edge.to]
      if (from === to || edge.to === currentRoot) continue
      nextEdges.push({ from, to, w: inCycle.has(edge.to) ? edge.w - (chosen[edge.to] as CurrentEdge).w : edge.w, orig: edge.orig })
    }
    levels.push({ n, edges, chosen, cycles, members })
    steps.push({
      kind: "contract",
      edges: [],
      cycleNodes: cycles.flatMap((cycle) => cycle.flatMap((v) => members[v])),
      note: `Se contrae ${cycles.map((cycle) => nameOfMembers(cycle.flatMap((v) => members[v]))).join(" y ")} en ${cycles.length === 1 ? "un solo nodo" : "un nodo cada uno"}. A cada arco que entra en el ciclo se le resta el peso del arco elegido que llega a su mismo nodo (así elegir uno u otro cuesta lo mismo que cambiarlo dentro del ciclo).`,
    })
    n = nextMembers.length
    currentRoot = component[currentRoot]
    edges = nextEdges
    members = nextMembers
  }

  // Deshacer las contracciones, de la última a la primera.
  let solution = [...base]
  for (let k = levels.length - 2; k >= 0; k--) {
    const level = levels[k]
    const added: number[] = []
    const notes: string[] = []
    for (const cycle of level.cycles) {
      const cycleNodes = cycle.flatMap((v) => level.members[v])
      const entering = solution.find((e) => cycleNodes.includes(graph.edges[e].to) && !cycleNodes.includes(graph.edges[e].from))
      if (entering === undefined) return { ok: false, error: "No se ha podido deshacer una contracción." }
      const target = (level.edges.find((edge) => edge.orig === entering) as CurrentEdge).to
      const kept: number[] = []
      let dropped = -1
      for (const v of cycle) {
        const own = level.chosen[v] as CurrentEdge
        if (v === target) dropped = own.orig
        else kept.push(own.orig)
      }
      added.push(...kept)
      notes.push(
        `Se deshace ${nameOfMembers(cycleNodes)}: entra por ${edgeName(entering)}, así que se conservan los arcos del ciclo ${kept.map(edgeName).join(", ")} y se descarta ${edgeName(dropped)}, que llegaba al mismo nodo`,
      )
    }
    solution = [...solution, ...added]
    steps.push({ kind: "expand", edges: [...solution], cycleNodes: level.cycles.flatMap((cycle) => cycle.flatMap((v) => level.members[v])), note: `${notes.join(". ")}.` })
  }
  const tree = [...solution].sort((a, b) => a - b)
  const cost = tree.reduce((sum, e) => sum + weight(e), 0)
  steps.push({ kind: "done", edges: tree, cycleNodes: [], note: `Arborescencia mínima con raíz ${names[root]}: ${tree.map(edgeName).join(", ")}. Coste total ${dist(cost)}.` })
  return { ok: true, steps, tree, cost, rounds: levels.length }
}
