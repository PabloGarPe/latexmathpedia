// Cuentas de las animaciones de Autómatas y Matemáticas Discretas: máquinas que leen letra a letra, pilas y
// grafos. Reutiliza los algoritmos de `lib/tools/` y aquí solo se prepara lo que se dibuja.
import { minimizeDfa, toCompleteDfa, type CompleteDfa } from "../tools/automata/dfa.ts"
import { move, parseAutomaton, toDfa, type Automaton } from "../tools/automata/fa.ts"
import { chromaticNumber } from "../tools/discrete/coloring.ts"
import type { Graph } from "../tools/graphs/graph.ts"

export type Point = [number, number]

function automaton(lines: string, start: string, accepting: string): Automaton {
  const parsed = parseAutomaton(lines, start, accepting)
  if (!parsed.ok) throw new Error(parsed.error)
  return parsed.value
}
function complete(source: Automaton): CompleteDfa {
  const parsed = toCompleteDfa(source)
  if (!parsed.ok) throw new Error(parsed.error)
  return parsed.value
}

// El AFD de los apuntes: palabras de 0 y 1 que acaban en 11.
export const ENDS_11 = complete(automaton("q0 0 -> q0\nq0 1 -> q1\nq1 0 -> q0\nq1 1 -> q2\nq2 0 -> q0\nq2 1 -> q2", "q0", "q2"))
// El mismo lenguaje con el doble de estados.
export const DOUBLED = complete(automaton("A 0 -> B\nA 1 -> F\nB 0 -> A\nB 1 -> C\nF 0 -> A\nF 1 -> E\nC 0 -> B\nC 1 -> D\nE 0 -> A\nE 1 -> D\nD 0 -> B\nD 1 -> E", "A", "D E"))
export const ROUNDS = minimizeDfa(DOUBLED).rounds
export const readWord = (dfa: CompleteDfa, from: string, word: string) => [...word].reduce((state, letter) => dfa.delta[state][letter], from)

// Dos no deterministas: el de los apuntes (acaba en aa) y «la tercera por el final es a».
export const GUESSERS = {
  aa: automaton("q0 a -> q0 q1\nq0 b -> q0\nq1 a -> q2", "q0", "q2"),
  tercera: automaton("q0 a -> q0 q1\nq0 b -> q0\nq1 a -> q2\nq1 b -> q2\nq2 a -> q3\nq2 b -> q3", "q0", "q3"),
}
export type GuesserId = keyof typeof GUESSERS
export const tokens = (id: GuesserId, word: string) => [...word].reduce<string[]>((states, letter) => move(GUESSERS[id], states, letter), ["q0"])
export function groupsOf(id: GuesserId): string[][] {
  const dfa = toDfa(GUESSERS[id])
  if (!dfa.ok) throw new Error(dfa.error)
  return dfa.value.states.map(({ members }) => members)
}

// Una máquina de `states` estados que solo lee aes: uno de entrada y los demás en círculo.
export const landing = (states: number, read: number) => (read === 0 ? 0 : 1 + ((read - 1) % (states - 1)))
export const confused = (states: number): Point => [1, states]

// aⁿbⁿ con una pila: qué hay en ella después de cada letra, y por qué falla si falla.
export type StackRun = { heights: number[]; verdict: "sí" | "sobran a" | "sobran b" | "desorden" }
export function countWithStack(word: string): StackRun {
  const heights = [0]
  let popping = false
  for (const letter of word) {
    const top = heights[heights.length - 1]
    if (letter === "a" && popping) return { heights, verdict: "desorden" }
    if (letter === "b" && top === 0) return { heights, verdict: "sobran b" }
    popping ||= letter === "b"
    heights.push(top + (letter === "a" ? 1 : -1))
  }
  return { heights, verdict: heights[heights.length - 1] === 0 ? "sí" : "sobran a" }
}

// El autómata que sale de la gramática S → ab | aSb, leyendo aⁿbⁿ. La cima de la pila es el primer símbolo.
export type GrammarMove = { stack: string; read: number; rows: number; note: "inicio" | "regla" | "letra"; rule?: string }
export function grammarMoves(n: number): GrammarMove[] {
  const moves: GrammarMove[] = [{ stack: "S", read: 0, rows: 0, note: "inicio" }]
  const word = "a".repeat(n) + "b".repeat(n)
  while (moves[moves.length - 1].stack) {
    const { stack, read, rows } = moves[moves.length - 1]
    if (stack[0] === "S") {
      const right = rows === n - 1 ? "ab" : "aSb"
      moves.push({ stack: right + stack.slice(1), read, rows: rows + 1, note: "regla", rule: `S → ${right}` })
    } else {
      if (stack[0] !== word[read]) throw new Error("La pila no casa con la palabra.")
      moves.push({ stack: stack.slice(1), read: read + 1, rows, note: "letra" })
    }
  }
  return moves
}

// Árboles de una expresión: cada nodo interno es una E con su operador.
export type Tree = number | { op: "+" | "−" | "·"; left: Tree; right: Tree }
export const EXPRESSIONS: { id: string; text: string; trees: [Tree, Tree] }[] = [
  { id: "suma", text: "2 + 3 · 4", trees: [{ op: "+", left: 2, right: { op: "·", left: 3, right: 4 } }, { op: "·", left: { op: "+", left: 2, right: 3 }, right: 4 }] },
  { id: "resta", text: "8 − 4 − 2", trees: [{ op: "−", left: { op: "−", left: 8, right: 4 }, right: 2 }, { op: "−", left: 8, right: { op: "−", left: 4, right: 2 } }] },
]
export type TreeNode = { text: string; value: number; height: number; at: Point; children: Point[] }
export const leavesOf = (tree: Tree): string => (typeof tree === "number" ? String(tree) : `${leavesOf(tree.left)} ${tree.op} ${leavesOf(tree.right)}`)
// Los nodos con su sitio: en horizontal, el orden en que se leen; en vertical, la profundidad.
export function layTree(tree: Tree): TreeNode[] {
  const nodes: TreeNode[] = []
  let column = 0
  const place = (node: Tree, depth: number): TreeNode => {
    if (typeof node === "number") {
      const leaf: TreeNode = { text: String(node), value: node, height: 0, at: [column++, depth], children: [] }
      nodes.push(leaf)
      return leaf
    }
    const left = place(node.left, depth + 1)
    const x = column++
    const right = place(node.right, depth + 1)
    const value = node.op === "+" ? left.value + right.value : node.op === "−" ? left.value - right.value : left.value * right.value
    const inner: TreeNode = { text: node.op, value, height: Math.max(left.height, right.height) + 1, at: [x, depth], children: [left.at, right.at] }
    nodes.push(inner)
    return inner
  }
  place(tree, 0)
  return nodes
}

export type Drawing = { names: string[]; at: Point[]; edges: Point[] }
export const asGraph = ({ names, edges }: Drawing): Graph => ({ names, edges: edges.map(([from, to]) => ({ from, to, weight: 1 })), directed: false, weighted: false })
export const degreesOf = ({ names, edges }: Drawing) => names.map((_, node) => edges.filter((edge) => edge.includes(node)).length)
const ring = (count: number, turn = 0, radius = 1): Point[] => Array.from({ length: count }, (_, k) => [radius * Math.sin(2 * Math.PI * (k / count + turn)), radius * Math.cos(2 * Math.PI * (k / count + turn))])

// Figuras para dibujar de un trazo. Los puentes repetidos van dos veces en la lista.
export const FIGURES = {
  puentes: { names: ["Norte", "Isla", "Sur", "Este"], at: [[-0.35, 0.95], [-0.55, 0], [-0.35, -0.95], [0.95, 0]], edges: [[0, 1], [0, 1], [2, 1], [2, 1], [0, 3], [2, 3], [1, 3]] },
  casa: { names: ["A", "B", "C", "D", "E"], at: [[-0.7, -0.95], [0.7, -0.95], [0.7, 0.3], [-0.7, 0.3], [0, 1]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [1, 3], [3, 4], [2, 4]] },
  estrella: { names: ["A", "B", "C", "D", "E"], at: ring(5), edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2], [2, 4], [4, 1], [1, 3], [3, 0]] },
} satisfies Record<string, Drawing>
export type FigureId = keyof typeof FIGURES

// Dónde está el lápiz después de pasar por esas aristas; `null` si alguna no sale de donde está.
export function penAt({ edges }: Drawing, start: number, used: number[]): number | null {
  let at = start
  for (const index of used) {
    const [from, to] = edges[index]
    if (at !== from && at !== to) return null
    at = at === from ? to : from
  }
  return at
}

// Grafos que se pueden (o no) desenredar, con un sitio enredado y otro con los menos cruces posibles.
export const KNOTS = {
  cubo: {
    names: ["1", "2", "3", "4", "5", "6", "7", "8"],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]],
    at: [0, 3, 6, 1, 4, 7, 2, 5].map((k) => ring(8, 1 / 16)[k]),
    solved: [...ring(4, 1 / 8, 1.25), ...ring(4, 1 / 8, 0.5)],
  },
  octaedro: {
    names: ["1", "2", "3", "4", "5", "6"],
    edges: [[0, 1], [1, 2], [2, 0], [3, 4], [4, 5], [5, 3], [0, 3], [0, 4], [1, 4], [1, 5], [2, 5], [2, 3]],
    at: [0, 2, 4, 3, 5, 1].map((k) => ring(6)[k]),
    solved: [...ring(3, 0, 1.15), ...ring(3, -1 / 6, 0.32)],
  },
  k5: { names: ["1", "2", "3", "4", "5"], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2], [2, 4], [4, 1], [1, 3], [3, 0]], at: ring(5), solved: [[0, 1.1], [1.1, -0.85], [0.17, 0.02], [-0.17, 0.02], [-1.1, -0.85]] },
  k33: { names: ["1", "2", "3", "4", "5", "6"], edges: [0, 1, 2].flatMap((a) => [3, 4, 5].map((b): Point => [a, b])), at: [[-0.95, 0.75], [0, 0.75], [0.95, 0.75], [-0.95, -0.75], [0, -0.75], [0.95, -0.75]], solved: [[-1.1, 0], [1.1, 0], [0.3, -0.3], [0, 1.05], [-0.3, 0.35], [0, -1.05]] },
} satisfies Record<string, Drawing & { solved: Point[] }>
export type KnotId = keyof typeof KNOTS

const side = (a: Point, b: Point, c: Point) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))
// Parejas de aristas que se cortan. Las que comparten vértice no cuentan.
export function crossings(edges: Point[], at: Point[]): Point[] {
  const found: Point[] = []
  edges.forEach(([a, b], i) => edges.slice(i + 1).forEach(([c, d], k) => {
    if (a === c || a === d || b === c || b === d) return
    const apart = (p: number, q: number, r: number, s: number) => side(at[p], at[q], at[r]) * side(at[p], at[q], at[s]) < 0
    if (apart(a, b, c, d) && apart(c, d, a, b)) found.push([i, i + 1 + k])
  }))
  return found
}

const cycle = (count: number): Point[] => Array.from({ length: count }, (_, k) => [k, (k + 1) % count])
export const PALETTES = {
  seis: { names: ring(6).map((_, k) => String(k + 1)), at: ring(6), edges: cycle(6) },
  cinco: { names: ring(5).map((_, k) => String(k + 1)), at: ring(5), edges: cycle(5) },
  rueda: { names: ["1", "2", "3", "4", "5", "6"], at: [...ring(5), [0, 0]], edges: [...cycle(5), ...ring(5).map((_, k): Point => [k, 5])] },
  petersen: { names: Array.from({ length: 10 }, (_, k) => String(k + 1)), at: [...ring(5), ...ring(5, 0, 0.5)], edges: [...cycle(5), ...ring(5).map((_, k): Point => [k, k + 5]), ...ring(5).map((_, k): Point => [k + 5, ((k + 2) % 5) + 5])] },
} satisfies Record<string, Drawing>
export type PaletteId = keyof typeof PALETTES
export const bestColors = (id: PaletteId) => chromaticNumber(asGraph(PALETTES[id]))
export const clashes = ({ edges }: Drawing, colors: number[]) => edges.filter(([a, b]) => colors[a] > 0 && colors[a] === colors[b])
