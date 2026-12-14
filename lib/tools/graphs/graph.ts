// Lectura de grafos (lista de aristas o matriz de adyacencia, dirigidos o no) y utilidades comunes. Pura, para que la
// compartan todas las herramientas de grafos (matemática discreta, caminos mínimos, árboles y flujos).

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

// `weight` es el primer número de la arista; con `weightCount` mayor que 1 (capacidad y coste, por ejemplo) los demás
// van en `extra`, en el orden en que se escriben.
export type Edge = { from: number; to: number; weight: number | null; extra?: number[] }

export type Graph = {
  // Nombre de cada nodo, en el orden en que se leen.
  names: string[]
  edges: Edge[]
  directed: boolean
  weighted: boolean
}

export type GraphFormat = "aristas" | "matriz"

export const MAX_NODES = 40
const MAX_EDGES = 400

const WEIGHT = /^[+-]?\d+(?:[.,]\d+)?$/
const toNumber = (token: string) => Number(token.replace(",", "."))

// Lista de aristas: una por línea (o separadas por «;»). Formas admitidas: `A-B`, `A->B`, `A B`, `A, B` y, con peso,
// `A-B 3` o `A B 3`. Un nombre solo es un nodo aislado. Las aristas repetidas se ignoran (en un grafo no dirigido
// A-B y B-A son la misma).
function parseEdgeList(text: string, directed: boolean, weighted: boolean, weightCount: number): Parsed<Graph> {
  const names: string[] = []
  const edges: Edge[] = []
  const seen = new Set<string>()
  const index = (name: string) => {
    let i = names.indexOf(name)
    if (i < 0) {
      names.push(name)
      i = names.length - 1
    }
    return i
  }
  const items = text.split(/[\n;]/).map((item) => item.trim()).filter((item) => item !== "" && !item.startsWith("#"))
  for (const item of items) {
    let from: string
    let to: string | null = null
    let numbers: string[] = []
    const arrow = /^(\S+?)\s*(?:<->|->|→|--|–|—|-)\s*(\S+?)((?:[\s,]+[+-]?\d+(?:[.,]\d+)?)*)$/.exec(item)
    if (arrow) {
      from = arrow[1]
      to = arrow[2]
      numbers = arrow[3].match(/[+-]?\d+(?:[.,]\d+)?/g) ?? []
    } else {
      const tokens = item.split(/[\s,]+/).filter(Boolean)
      if (tokens.length === 1) from = tokens[0]
      else if (tokens.length >= 2 && tokens.slice(2).every((token) => WEIGHT.test(token))) {
        from = tokens[0]
        to = tokens[1]
        numbers = tokens.slice(2)
      } else return { ok: false, error: `No entiendo «${item}»: escribe una arista por línea, como A-B o A B (con peso: A-B 3).` }
    }
    if (to === null) {
      index(from)
      continue
    }
    if (numbers.length > 0 && !weighted) return { ok: false, error: `La arista «${item}» lleva peso, pero el grafo no es ponderado.` }
    if (weighted && numbers.length !== weightCount) {
      return { ok: false, error: numbers.length === 0 ? `Falta el peso de «${item}»: escribe A-B 3.` : `La arista «${item}» tiene que llevar ${weightCount} ${weightCount === 1 ? "número" : "números"} después de los nodos.` }
    }
    const a = index(from)
    const b = index(to)
    const key = directed || a <= b ? `${a}|${b}` : `${b}|${a}`
    if (seen.has(key)) continue
    seen.add(key)
    edges.push(numbers.length === 0 ? { from: a, to: b, weight: null } : numbers.length === 1 ? { from: a, to: b, weight: toNumber(numbers[0]) } : { from: a, to: b, weight: toNumber(numbers[0]), extra: numbers.slice(1).map(toNumber) })
    if (names.length > MAX_NODES) return { ok: false, error: `Demasiados nodos (máximo ${MAX_NODES}).` }
    if (edges.length > MAX_EDGES) return { ok: false, error: `Demasiadas aristas (máximo ${MAX_EDGES}).` }
  }
  if (names.length === 0) return { ok: false, error: "Escribe al menos una arista o un nodo." }
  return { ok: true, value: { names, edges, directed, weighted } }
}

// Matriz de adyacencia: una fila por línea, con las entradas separadas por espacios o comas (decimales con punto).
// Los nodos se llaman 1, 2, 3… Sin pesos, cualquier entrada distinta de 0 es una arista; con pesos, la entrada es el
// peso y 0 significa que no hay arista. En un grafo no dirigido la matriz tiene que ser simétrica.
function parseMatrix(text: string, directed: boolean, weighted: boolean): Parsed<Graph> {
  const rows = text
    .split(/\r?\n/)
    .map((row) => row.trim())
    .filter((row) => row !== "" && !row.startsWith("#"))
    .map((row) => row.replace(/^[[\s]+|[\]\s]+$/g, "").split(/[\s,;]+/).filter(Boolean))
  const n = rows.length
  if (n === 0) return { ok: false, error: "Escribe la matriz: una fila por línea." }
  if (n > MAX_NODES) return { ok: false, error: `Demasiados nodos (máximo ${MAX_NODES}).` }
  const matrix: number[][] = []
  for (const [r, row] of rows.entries()) {
    if (row.length !== n) return { ok: false, error: `La matriz tiene que ser cuadrada: la fila ${r + 1} tiene ${row.length} entradas y hay ${n} filas.` }
    const values = row.map((token) => (/^[+-]?\d+(?:\.\d+)?$/.test(token) ? Number(token) : NaN))
    if (values.some((value) => !Number.isFinite(value))) return { ok: false, error: `La fila ${r + 1} tiene una entrada que no es un número.` }
    matrix.push(values)
  }
  const edges: Edge[] = []
  for (let i = 0; i < n; i++) {
    for (let j = directed ? 0 : i; j < n; j++) {
      if (!directed && matrix[i][j] !== matrix[j][i]) return { ok: false, error: `La matriz no es simétrica (posiciones ${i + 1},${j + 1} y ${j + 1},${i + 1}): elige «dirigido» o corrígela.` }
      if (matrix[i][j] !== 0) edges.push({ from: i, to: j, weight: weighted ? matrix[i][j] : null })
    }
  }
  if (edges.length > MAX_EDGES) return { ok: false, error: `Demasiadas aristas (máximo ${MAX_EDGES}).` }
  return { ok: true, value: { names: Array.from({ length: n }, (_, i) => String(i + 1)), edges, directed, weighted } }
}

// `weightCount` (solo en la lista de aristas) es cuántos números lleva cada arista cuando es ponderada: 1 por omisión;
// 2 para capacidad y coste (`A-B 5 2`).
export function parseGraph(
  text: string,
  { format, directed, weighted = false, weightCount = 1 }: { format: GraphFormat; directed: boolean; weighted?: boolean; weightCount?: number },
): Parsed<Graph> {
  return format === "matriz" ? parseMatrix(text, directed, weighted) : parseEdgeList(text, directed, weighted, weightCount)
}

// Vecinos de salida de cada nodo (en un grafo no dirigido, todos los vecinos; un bucle cuenta una vez).
export function neighbours(graph: Graph): number[][] {
  const result: number[][] = graph.names.map(() => [])
  for (const { from, to } of graph.edges) {
    if (!result[from].includes(to)) result[from].push(to)
    if (!graph.directed && !result[to].includes(from)) result[to].push(from)
  }
  return result
}

// Vecinos sin tener en cuenta la dirección.
export function undirectedNeighbours(graph: Graph): number[][] {
  return neighbours({ ...graph, directed: false })
}

export function adjacencyMatrix(graph: Graph): number[][] {
  const n = graph.names.length
  const matrix = Array.from({ length: n }, () => Array<number>(n).fill(0))
  for (const { from, to, weight } of graph.edges) {
    matrix[from][to] = graph.weighted ? (weight ?? 1) : 1
    if (!graph.directed) matrix[to][from] = graph.weighted ? (weight ?? 1) : 1
  }
  return matrix
}

// Componentes conexas (en un grafo dirigido, débilmente conexas), cada una con sus nodos en orden.
export function connectedComponents(graph: Graph): number[][] {
  const adjacent = undirectedNeighbours(graph)
  const seen = new Set<number>()
  const components: number[][] = []
  for (let start = 0; start < graph.names.length; start++) {
    if (seen.has(start)) continue
    const component = [start]
    seen.add(start)
    for (let i = 0; i < component.length; i++) {
      for (const next of adjacent[component[i]]) {
        if (!seen.has(next)) {
          seen.add(next)
          component.push(next)
        }
      }
    }
    components.push(component.sort((a, b) => a - b))
  }
  return components
}

// Lo que se pasa a `GraphDrawing`: nodos y aristas con sus nombres, y resaltados o coloreados si se piden.
export function diagramOf(
  graph: Graph,
  options: { colors?: number[]; highlightedNodes?: number[]; highlightedEdges?: number[]; showWeights?: boolean; edgeLabels?: Record<number, string>; nodeLabels?: string[] } = {},
): { nodes: { id: string; label?: string; color?: number; highlighted?: boolean }[]; edges: { from: string; to: string; label?: string; highlighted?: boolean }[] } {
  const { colors, highlightedNodes = [], highlightedEdges = [], showWeights = graph.weighted, edgeLabels, nodeLabels } = options
  return {
    nodes: graph.names.map((name, i) => ({ id: name, label: nodeLabels?.[i], color: colors?.[i], highlighted: highlightedNodes.includes(i) })),
    edges: graph.edges.map((edge, i) => ({
      from: graph.names[edge.from],
      to: graph.names[edge.to],
      label: edgeLabels?.[i] ?? (showWeights && edge.weight !== null ? String(edge.weight).replace(".", ",") : undefined),
      highlighted: highlightedEdges.includes(i),
    })),
  }
}

export const nodeList = (graph: Graph, nodes: number[]) => nodes.map((i) => graph.names[i]).join(", ")
