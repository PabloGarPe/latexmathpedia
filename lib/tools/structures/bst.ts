// Árbol binario de búsqueda con inserción y borrado paso a paso, recorridos, longitudes de camino interno y
// externo y clasificación (lleno, completo, degenerado, perfectamente equilibrado, AVL). Sigue los apuntes de
// Estructura de Datos: la raíz está en el nivel 1 y, con dos hijos, se sustituye por el máximo del subárbol izquierdo.

export type BstNode = { key: number; left: BstNode | null; right: BstNode | null }

export type BstOp = { type: "insert" | "delete"; key: number }
export type Replacement = "predecessor" | "successor"

export type BstStep = {
  op: BstOp | null
  tree: BstNode | null
  events: string[]
  touched: number[]
  changed: boolean
}

type Context = { events: string[]; touched: Set<number>; replacement: Replacement }

const leaf = (key: number): BstNode => ({ key, left: null, right: null })

function insertNode(node: BstNode | null, key: number, context: Context): BstNode {
  if (!node) {
    context.events.push(`Se llega a un hueco: ${key} queda como nuevo nodo.`)
    context.touched.add(key)
    return leaf(key)
  }
  context.touched.add(node.key)
  if (key < node.key) {
    context.events.push(`${key} < ${node.key}: se baja por la izquierda.`)
    return { ...node, left: insertNode(node.left, key, context) }
  }
  context.events.push(`${key} > ${node.key}: se baja por la derecha.`)
  return { ...node, right: insertNode(node.right, key, context) }
}

const extreme = (node: BstNode, side: "left" | "right"): BstNode => (node[side] ? extreme(node[side]!, side) : node)

function deleteNode(node: BstNode | null, key: number, context: Context): BstNode | null {
  if (!node) return null
  context.touched.add(node.key)
  if (key < node.key) {
    context.events.push(`${key} < ${node.key}: se baja por la izquierda.`)
    return { ...node, left: deleteNode(node.left, key, context) }
  }
  if (key > node.key) {
    context.events.push(`${key} > ${node.key}: se baja por la derecha.`)
    return { ...node, right: deleteNode(node.right, key, context) }
  }
  if (!node.left && !node.right) {
    context.events.push(`${key} no tiene hijos: se quita y su padre se queda sin ese hijo.`)
    return null
  }
  if (!node.left || !node.right) {
    const child = (node.left ?? node.right)!
    context.events.push(`${key} tiene un solo hijo (${child.key}): el hijo ocupa su lugar.`)
    return child
  }
  const useMax = context.replacement === "predecessor"
  const donor = useMax ? extreme(node.left, "right") : extreme(node.right, "left")
  context.events.push(
    useMax
      ? `${key} tiene dos hijos: se busca el máximo de su subárbol izquierdo (${donor.key}), se copia en su lugar y se borra ese nodo.`
      : `${key} tiene dos hijos: se busca el mínimo de su subárbol derecho (${donor.key}), se copia en su lugar y se borra ese nodo.`,
  )
  context.touched.add(donor.key)
  const silent: Context = { events: [], touched: new Set(), replacement: context.replacement }
  return useMax ? { key: donor.key, left: deleteNode(node.left, donor.key, silent), right: node.right } : { key: donor.key, left: node.left, right: deleteNode(node.right, donor.key, silent) }
}

export function contains(node: BstNode | null, key: number): boolean {
  while (node) {
    if (key === node.key) return true
    node = key < node.key ? node.left : node.right
  }
  return false
}

export function runBst(ops: BstOp[], replacement: Replacement = "predecessor"): BstStep[] {
  const steps: BstStep[] = [{ op: null, tree: null, events: ["Árbol vacío."], touched: [], changed: false }]
  let tree: BstNode | null = null
  for (const op of ops) {
    const context: Context = { events: [], touched: new Set(), replacement }
    const present = contains(tree, op.key)
    if (op.type === "insert" && present) context.events.push(`${op.key} ya está en el árbol: no se inserta (no hay claves repetidas).`)
    else if (op.type === "delete" && !present) context.events.push(`${op.key} no está en el árbol: no hay nada que borrar.`)
    else tree = op.type === "insert" ? insertNode(tree, op.key, context) : deleteNode(tree, op.key, context)
    steps.push({ op, tree, events: context.events, touched: [...context.touched], changed: op.type === "insert" ? !present : present })
  }
  return steps
}

// ───────────── Recorridos y medidas ─────────────

export const preorder = (node: BstNode | null): number[] => (node ? [node.key, ...preorder(node.left), ...preorder(node.right)] : [])
export const inorder = (node: BstNode | null): number[] => (node ? [...inorder(node.left), node.key, ...inorder(node.right)] : [])
export const postorder = (node: BstNode | null): number[] => (node ? [...postorder(node.left), ...postorder(node.right), node.key] : [])

export function levelOrder(root: BstNode | null): number[] {
  const out: number[] = []
  const queue = root ? [root] : []
  for (let i = 0; i < queue.length; i++) {
    out.push(queue[i].key)
    if (queue[i].left) queue.push(queue[i].left!)
    if (queue[i].right) queue.push(queue[i].right!)
  }
  return out
}

export const size = (node: BstNode | null): number => (node ? 1 + size(node.left) + size(node.right) : 0)
export const heightOf = (node: BstNode | null): number => (node ? 1 + Math.max(heightOf(node.left), heightOf(node.right)) : 0)

// Nodos mínimos de un AVL de altura h (los árboles de Fibonacci): N(0)=0, N(1)=1, N(h)=N(h−1)+N(h−2)+1.
export function fibonacciNodes(h: number): number {
  let a = 0
  let b = 1
  for (let i = 1; i < h; i++) [a, b] = [b, a + b + 1]
  return h === 0 ? 0 : b
}

// Altura máxima que puede tener un AVL con n nodos.
export function maxAvlHeight(n: number): number {
  let h = 0
  while (fibonacciNodes(h + 1) <= n) h++
  return h
}

export const minHeight = (n: number): number => (n === 0 ? 0 : Math.ceil(Math.log2(n + 1) - 1e-12))

export type TreeStats = {
  nodes: number
  height: number
  leaves: number
  degree: number
  // Nodos de cada nivel (el primero es la raíz, nivel 1).
  perLevel: number[]
  // Longitud de camino interno: Σ nᵢ·i con la raíz en el nivel 1.
  lci: number
  // Longitud de camino externo: los nodos especiales cuelgan de cada rama vacía y están un nivel por debajo.
  lce: number
  externalNodes: number
  kinds: { full: boolean; complete: boolean; degenerate: boolean; perfectlyBalanced: boolean; avl: boolean; minimalHeight: boolean }
  minHeight: number
  maxAvlHeight: number
}

export function analyze(root: BstNode | null): TreeStats {
  const nodes = size(root)
  const perLevel: number[] = []
  let externalLevels = 0
  let externalNodes = 0
  let leaves = 0
  let degree = 0
  const walk = (node: BstNode | null, level: number) => {
    if (!node) {
      externalLevels += level
      externalNodes++
      return
    }
    perLevel[level - 1] = (perLevel[level - 1] ?? 0) + 1
    const children = (node.left ? 1 : 0) + (node.right ? 1 : 0)
    if (children === 0) leaves++
    degree = Math.max(degree, children)
    walk(node.left, level + 1)
    walk(node.right, level + 1)
  }
  walk(root, 1)
  const height = perLevel.length
  const lci = perLevel.reduce((sum, count, i) => sum + count * (i + 1), 0)
  let balancedAvl = true
  let balancedCount = true
  const check = (node: BstNode | null): { h: number; n: number } => {
    if (!node) return { h: 0, n: 0 }
    const l = check(node.left)
    const r = check(node.right)
    if (Math.abs(l.h - r.h) > 1) balancedAvl = false
    if (Math.abs(l.n - r.n) > 1) balancedCount = false
    return { h: 1 + Math.max(l.h, r.h), n: 1 + l.n + r.n }
  }
  check(root)
  const full = nodes > 0 && nodes === 2 ** height - 1
  // Completo: todos los niveles llenos salvo el último, cuyas hojas están lo más a la izquierda posible.
  let complete = nodes > 0
  if (nodes > 0) {
    const index = (node: BstNode | null, position: number) => {
      if (!node) return
      if (position > nodes) complete = false
      index(node.left, 2 * position)
      index(node.right, 2 * position + 1)
    }
    index(root, 1)
  }
  const degenerate = nodes > 0 && leaves === 1 && degree <= 1
  return {
    nodes,
    height,
    leaves,
    degree,
    perLevel,
    lci,
    lce: externalLevels,
    externalNodes,
    kinds: { full, complete, degenerate, perfectlyBalanced: balancedCount, avl: balancedAvl, minimalHeight: height === minHeight(nodes) },
    minHeight: minHeight(nodes),
    maxAvlHeight: maxAvlHeight(nodes),
  }
}
