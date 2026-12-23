// Lo que calculan las animaciones de Estructura de Datos: árboles que crecen y rotan, tablas hash y montículos.
import { runAvl } from "../tools/structures/avl.ts"
import { heightOf, runBst, type BstNode } from "../tools/structures/bst.ts"
import { nextPrime, probeIndex, type HashStrategy } from "../tools/structures/hash.ts"
import { seededRandom } from "../random.ts"

// --- Árboles ---
export type FlatNode = { key: number; depth: number; parent: number | null; balance: number }

// Cada nodo con su nivel, su padre y su factor de balance (altura derecha − altura izquierda).
export function flatten(root: BstNode | null): FlatNode[] {
  const nodes: FlatNode[] = []
  const visit = (node: BstNode | null, depth: number, parent: number | null) => {
    if (!node) return
    visit(node.left, depth + 1, node.key)
    nodes.push({ key: node.key, depth, parent, balance: heightOf(node.right) - heightOf(node.left) })
    visit(node.right, depth + 1, node.key)
  }
  visit(root, 0, null)
  return nodes
}
const adds = (keys: number[]) => keys.map((key) => ({ type: "insert" as const, key }))
export const plainTree = (keys: number[]) => flatten(runBst(adds(keys)).at(-1)!.tree)
export const balancedTree = (keys: number[]) => flatten(runAvl(adds(keys)).at(-1)!.tree)
export const levels = (nodes: FlatNode[]) => nodes.reduce((most, { depth }) => Math.max(most, depth + 1), 0)

// Los nodos por los que se pasa hasta dar con la clave.
export function pathTo(nodes: FlatNode[], key: number): number[] {
  const node = nodes.find((item) => item.key === key)
  if (!node) return []
  return node.parent === null ? [key] : [...pathTo(nodes, node.parent), key]
}

// Las claves que siguen siendo posibles después de cada comparación.
export function stillPossible(nodes: FlatNode[], key: number, seen: number): number[] {
  const past = pathTo(nodes, key).slice(0, seen)
  return nodes.map((node) => node.key).filter((other) => past.every((stop) => (stop === key ? other === key : key < stop ? other < stop : other > stop)))
}

export const HALVES = plainTree([8, 4, 12, 2, 6, 10, 14, 1, 3, 5, 7, 9, 11, 13, 15])
export const ORDERS = { orden: [1, 2, 3, 4, 5, 6, 7], mezcla: [4, 6, 2, 7, 1, 3, 5] }
export type OrderId = keyof typeof ORDERS

// Las rotaciones de los apuntes. Cada fotograma es un árbol, dado por el orden en que se insertan sus claves.
export const ROTATIONS = {
  simple: [[50, 25, 75, 10, 30, 90], [50, 25, 75, 10, 30, 90, 95], [50, 25, 90, 10, 30, 75, 95]],
  doble: [[50, 25, 75, 30], [50, 25, 75, 30, 26], [50, 25, 75, 26, 30], [50, 26, 75, 25, 30]],
}
export type RotationId = keyof typeof ROTATIONS

// --- Tablas hash ---
export const TABLE = 13
export const HASHES = [5, 8, 10, 8, 5, 11, 6, 7, 14]
export type Placement = { path: number[]; slot: number }

// Coloca los elementos por orden. Con listas basta un intento; si no, se prueba hasta dar con un hueco.
export function placeAll(strategy: HashStrategy, hashes: number[], size: number): Placement[] {
  const taken = new Set<number>()
  return hashes.map((hash) => {
    const path = [hash % size]
    if (strategy !== "chaining") for (let i = 1; taken.has(path[path.length - 1]) && i < size; i++) path.push(probeIndex(strategy, hash, i, size))
    const slot = path[path.length - 1]
    taken.add(slot)
    return { path, slot }
  })
}

export const RING = 97
const KEYS = (() => {
  const random = seededRandom(11)
  return Array.from({ length: RING }, () => Math.floor(random() * 100_000))
})()

export function crowd(strategy: "linear" | "double", count: number): boolean[] {
  const taken = Array.from({ length: RING }, () => false)
  for (const { slot } of placeAll(strategy, KEYS.slice(0, count), RING)) taken[slot] = true
  return taken
}
// Intentos que cuesta de media añadir una clave más, sobre muchas claves repartidas por igual.
export function meanTries(strategy: "linear" | "double", taken: boolean[]): number {
  let total = 0
  const tests = RING * 89
  for (let key = 0; key < tests; key++) {
    let i = 0
    while (taken[probeIndex(strategy, key, i, RING)]) i++
    total += i + 1
  }
  return total / tests
}
// La fila más larga de casillas ocupadas seguidas, dando la vuelta.
export function longestRun(taken: boolean[]): number {
  if (taken.every(Boolean)) return taken.length
  let [best, run] = [0, 0]
  for (const full of [...taken, ...taken]) {
    run = full ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best
}

// La redispersión de los apuntes: tabla de 6 con listas, que al llenarse pasa a una de 13.
export const SMALL = 6
export const GROWING = [5, 8, 14, 9, 5, 9, 8]
export const BIG = nextPrime(2 * SMALL)
export type Stay = { item: number; slot: number; row: number }
const stack = (order: number[], size: number): Stay[] => {
  const rows = new Map<number, number>()
  return order.map((item) => {
    const slot = GROWING[item] % size
    const row = rows.get(slot) ?? 0
    rows.set(slot, row + 1)
    return { item, slot, row }
  })
}
export const inSmall = stack([0, 1, 2, 3, 4, 5], SMALL)
// Se recorre la tabla pequeña de izquierda a derecha, y luego llega la que faltaba.
export const inBig = stack([...[...inSmall].sort((a, b) => a.slot - b.slot || a.row - b.row).map(({ item }) => item), 6], BIG)

// --- Montículos ---
export type HeapItem = { id: number; key: number }
export type HeapFrame = { items: HeapItem[]; pair: number[] }
export const HEAP = [12, 14, 15, 20, 16, 17, 19, 24]
export const parentOf = (i: number) => (i - 1) >> 1
export const childrenOf = (i: number, size: number) => [2 * i + 1, 2 * i + 2].filter((child) => child < size)

const swapped = (items: HeapItem[], a: number, b: number) => items.map((item, i) => (i === a ? items[b] : i === b ? items[a] : item))

// Añadir: va al final y sube mientras sea menor que su padre.
export function pushUp(items: HeapItem[], added: HeapItem): HeapFrame[] {
  let now = [...items, added]
  let i = now.length - 1
  const frames: HeapFrame[] = [{ items: now, pair: [i] }]
  while (i > 0 && now[i].key < now[parentOf(i)].key) {
    now = swapped(now, i, parentOf(i))
    frames.push({ items: now, pair: [parentOf(i), i] })
    i = parentOf(i)
  }
  return frames
}
// Sacar el menor: el último ocupa la raíz y baja cambiándose por su hijo menor.
export function popDown(items: HeapItem[]): HeapFrame[] {
  if (items.length < 2) return [{ items: [], pair: [] }]
  let now = [items[items.length - 1], ...items.slice(1, -1)]
  let i = 0
  const frames: HeapFrame[] = [{ items: now, pair: [0] }]
  for (;;) {
    const child = childrenOf(i, now.length).sort((a, b) => now[a].key - now[b].key)[0]
    if (child === undefined || now[child].key >= now[i].key) return frames
    now = swapped(now, i, child)
    frames.push({ items: now, pair: [child, i] })
    i = child
  }
}
// Dónde se dibuja en el árbol la posición i del vector: x de 0 a 1 y nivel.
export function heapSpot(i: number): [number, number] {
  const depth = Math.floor(Math.log2(i + 1) + 1e-9)
  return [(i + 1 - 2 ** depth + 0.5) / 2 ** depth, depth]
}
