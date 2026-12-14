// Disposición de un árbol binario para dibujarlo: la x es la posición en inorden (así nunca se solapan dos
// nodos) y la y, la profundidad.

export type BinaryShape<T> = { left: T | null; right: T | null }

export type Placed<T> = { node: T; x: number; depth: number; parent: number | null }

export function layoutTree<T extends BinaryShape<T>>(root: T | null): { nodes: Placed<T>[]; width: number; depth: number } {
  const nodes: Placed<T>[] = []
  let maxDepth = -1
  const visit = (node: T | null, depth: number): void => {
    if (!node) return
    visit(node.left, depth + 1)
    nodes.push({ node, x: nodes.length, depth, parent: null })
    maxDepth = Math.max(maxDepth, depth)
    visit(node.right, depth + 1)
  }
  visit(root, 0)
  const index = new Map<T, number>(nodes.map((placed, i) => [placed.node, i]))
  for (const [i, placed] of nodes.entries()) {
    for (const child of [placed.node.left, placed.node.right]) if (child) nodes[index.get(child)!].parent = i
  }
  return { nodes, width: nodes.length, depth: maxDepth + 1 }
}
