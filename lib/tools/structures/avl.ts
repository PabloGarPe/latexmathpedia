// Árbol AVL con inserción y borrado, y el nombre de cada rotación que se hace para reequilibrar.

export type AvlNode = { key: number; left: AvlNode | null; right: AvlNode | null; height: number }

export type AvlOp = { type: "insert" | "delete"; key: number }

export type AvlStep = {
  op: AvlOp | null
  tree: AvlNode | null
  // Lo que ha pasado, en orden: camino, cambio hecho y rotaciones.
  events: string[]
  rotations: number
  // Claves que se han tocado (para resaltarlas).
  touched: number[]
  changed: boolean
}

export const height = (node: AvlNode | null) => (node ? node.height : 0)
export const balanceFactor = (node: AvlNode | null) => (node ? height(node.left) - height(node.right) : 0)

const make = (key: number, left: AvlNode | null, right: AvlNode | null): AvlNode => ({ key, left, right, height: 1 + Math.max(height(left), height(right)) })

type Context = { events: string[]; rotations: number; touched: Set<number> }

function rotateRight(node: AvlNode): AvlNode {
  const pivot = node.left!
  return make(pivot.key, pivot.left, make(node.key, pivot.right, node.right))
}
function rotateLeft(node: AvlNode): AvlNode {
  const pivot = node.right!
  return make(pivot.key, make(node.key, node.left, pivot.left), pivot.right)
}

// Reequilibra el nodo si su factor es ±2 y anota la rotación con su nombre de libro.
function rebalance(node: AvlNode, context: Context): AvlNode {
  const factor = balanceFactor(node)
  if (factor > 1) {
    context.touched.add(node.key)
    if (balanceFactor(node.left) >= 0) {
      context.events.push(`Factor ${factor} en ${node.key}: desequilibrio izquierda-izquierda (LL) → rotación simple a la derecha en ${node.key}.`)
      context.rotations += 1
      return rotateRight(node)
    }
    context.events.push(`Factor ${factor} en ${node.key}: desequilibrio izquierda-derecha (LR) → rotación doble: izquierda en ${node.left!.key} y derecha en ${node.key}.`)
    context.rotations += 2
    return rotateRight(make(node.key, rotateLeft(node.left!), node.right))
  }
  if (factor < -1) {
    context.touched.add(node.key)
    if (balanceFactor(node.right) <= 0) {
      context.events.push(`Factor ${factor} en ${node.key}: desequilibrio derecha-derecha (RR) → rotación simple a la izquierda en ${node.key}.`)
      context.rotations += 1
      return rotateLeft(node)
    }
    context.events.push(`Factor ${factor} en ${node.key}: desequilibrio derecha-izquierda (RL) → rotación doble: derecha en ${node.right!.key} e izquierda en ${node.key}.`)
    context.rotations += 2
    return rotateLeft(make(node.key, node.left, rotateRight(node.right!)))
  }
  return node
}

function insertNode(node: AvlNode | null, key: number, context: Context, path: number[]): AvlNode {
  if (!node) {
    context.events.push(`${path.length > 0 ? `Camino: ${path.join(" → ")}. ` : ""}Se inserta ${key} como hoja.`)
    context.touched.add(key)
    return make(key, null, null)
  }
  path.push(node.key)
  const next = key < node.key ? make(node.key, insertNode(node.left, key, context, path), node.right) : make(node.key, node.left, insertNode(node.right, key, context, path))
  return rebalance(next, context)
}

const minimum = (node: AvlNode): AvlNode => (node.left ? minimum(node.left) : node)

function deleteNode(node: AvlNode | null, key: number, context: Context, path: number[]): AvlNode | null {
  if (!node) return null
  if (key < node.key) {
    path.push(node.key)
    return rebalance(make(node.key, deleteNode(node.left, key, context, path), node.right), context)
  }
  if (key > node.key) {
    path.push(node.key)
    return rebalance(make(node.key, node.left, deleteNode(node.right, key, context, path)), context)
  }
  const prefix = path.length > 0 ? `Camino: ${path.join(" → ")}. ` : ""
  if (!node.left || !node.right) {
    context.events.push(`${prefix}${key} ${node.left || node.right ? "tiene un solo hijo: se sustituye por él" : "es una hoja: se elimina"}.`)
    context.touched.add(key)
    return node.left ?? node.right
  }
  const successor = minimum(node.right)
  context.events.push(`${prefix}${key} tiene dos hijos: se sustituye por su sucesor en inorden, ${successor.key} (el mínimo de su subárbol derecho), que se elimina de su sitio.`)
  context.touched.add(key)
  context.touched.add(successor.key)
  return rebalance(make(successor.key, node.left, deleteNode(node.right, successor.key, context, [])), context)
}

export function contains(node: AvlNode | null, key: number): boolean {
  while (node) {
    if (key === node.key) return true
    node = key < node.key ? node.left : node.right
  }
  return false
}

// El árbol vacío y un paso por operación.
export function runAvl(ops: AvlOp[]): AvlStep[] {
  const steps: AvlStep[] = [{ op: null, tree: null, events: ["Árbol vacío."], rotations: 0, touched: [], changed: false }]
  let tree: AvlNode | null = null
  for (const op of ops) {
    const context: Context = { events: [], rotations: 0, touched: new Set() }
    const present = contains(tree, op.key)
    if (op.type === "insert" && present) {
      context.events.push(`${op.key} ya está en el árbol: no se inserta.`)
    } else if (op.type === "delete" && !present) {
      context.events.push(`${op.key} no está en el árbol: no hay nada que borrar.`)
    } else if (op.type === "insert") {
      tree = insertNode(tree, op.key, context, [])
    } else {
      tree = deleteNode(tree, op.key, context, [])
    }
    if (context.rotations === 0 && (op.type === "insert" ? !present : present)) context.events.push("No hace falta rotar: todos los factores de equilibrio están entre −1 y 1.")
    steps.push({ op, tree, events: context.events, rotations: steps[steps.length - 1].rotations + context.rotations, touched: [...context.touched], changed: op.type === "insert" ? !present : present })
  }
  return steps
}

export function inorder(node: AvlNode | null): number[] {
  return node ? [...inorder(node.left), node.key, ...inorder(node.right)] : []
}
