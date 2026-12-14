// Árboles con raíz: comprobación, recorridos (preorden, inorden, postorden y por niveles) y medidas.
import { type Graph, type Parsed } from "../graphs/graph.ts"

export type RootedTree = {
  names: string[]
  root: number
  // Hijos de cada nodo, en el orden en que aparecen las aristas.
  children: number[][]
  parent: number[]
  depth: number[]
}

// Un grafo es un árbol si está conectado y tiene n − 1 aristas. Si es dirigido, las aristas van del padre al hijo y
// la raíz no puede tener entradas; si no, se orienta desde la raíz elegida.
export function rootedTree(graph: Graph, rootName: string): Parsed<RootedTree> {
  const n = graph.names.length
  const root = rootName.trim() === "" ? 0 : graph.names.indexOf(rootName.trim())
  if (root < 0) return { ok: false, error: `La raíz «${rootName.trim()}» no es un nodo del árbol.` }
  if (graph.edges.some((edge) => edge.from === edge.to)) return { ok: false, error: "Un árbol no puede tener bucles." }
  if (graph.edges.length !== n - 1) {
    return { ok: false, error: `Un árbol de ${n} nodos tiene ${n - 1} aristas y aquí hay ${graph.edges.length}${graph.edges.length > n - 1 ? ": sobra alguna, y eso forma un ciclo" : ": falta alguna y no queda conexo"}.` }
  }
  const out: number[][] = graph.names.map(() => [])
  graph.edges.forEach((edge) => {
    out[edge.from].push(edge.to)
    if (!graph.directed) out[edge.to].push(edge.from)
  })
  const parent = Array<number>(n).fill(-1)
  const depth = Array<number>(n).fill(0)
  const children: number[][] = graph.names.map(() => [])
  const seen = new Set<number>([root])
  const queue = [root]
  for (let q = 0; q < queue.length; q++) {
    const node = queue[q]
    for (const next of out[node]) {
      if (seen.has(next)) continue
      seen.add(next)
      parent[next] = node
      depth[next] = depth[node] + 1
      children[node].push(next)
      queue.push(next)
    }
  }
  if (seen.size !== n) {
    return { ok: false, error: graph.directed ? `Con las aristas dirigidas no se llega a todos los nodos desde ${graph.names[root]}: tienen que ir del padre al hijo.` : "El grafo no es conexo, así que no es un árbol." }
  }
  return { ok: true, value: { names: graph.names, root, children, parent, depth } }
}

export const preorder = (tree: RootedTree, node = tree.root): number[] => [node, ...tree.children[node].flatMap((child) => preorder(tree, child))]
export const postorder = (tree: RootedTree, node = tree.root): number[] => [...tree.children[node].flatMap((child) => postorder(tree, child)), node]

export function levelOrder(tree: RootedTree): number[] {
  const order = [tree.root]
  for (let i = 0; i < order.length; i++) order.push(...tree.children[order[i]])
  return order
}

export const isBinary = (tree: RootedTree) => tree.children.every((kids) => kids.length <= 2)

// Inorden: subárbol izquierdo, nodo, subárbol derecho. En un árbol binario, el primer hijo es el izquierdo; si un
// nodo tiene un único hijo, `single` dice de qué lado está. Con más de dos hijos: primer hijo, nodo y el resto.
export function inorder(tree: RootedTree, single: "left" | "right" = "left", node = tree.root): number[] {
  const kids = tree.children[node]
  if (kids.length === 0) return [node]
  if (kids.length === 1) return single === "left" ? [...inorder(tree, single, kids[0]), node] : [node, ...inorder(tree, single, kids[0])]
  return [...inorder(tree, single, kids[0]), node, ...kids.slice(1).flatMap((kid) => inorder(tree, single, kid))]
}

export type TreeMeasures = { height: number; leaves: number[]; internal: number[]; maxChildren: number; levels: number[][] }

export function treeMeasures(tree: RootedTree): TreeMeasures {
  const n = tree.names.length
  const all = [...Array(n).keys()]
  const levels: number[][] = []
  for (const node of levelOrder(tree)) (levels[tree.depth[node]] ??= []).push(node)
  return {
    height: Math.max(...tree.depth),
    leaves: all.filter((i) => tree.children[i].length === 0),
    internal: all.filter((i) => tree.children[i].length > 0),
    maxChildren: Math.max(...tree.children.map((kids) => kids.length)),
    levels,
  }
}
