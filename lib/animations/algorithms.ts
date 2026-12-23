// Lo que calculan las animaciones de Algoritmia: cómo crece el trabajo, ordenar paso a paso y la mochila de los apuntes.
import { seededRandom } from "../random.ts"
import { knapsack01 } from "../tools/algorithms/dynamic.ts"

// --- Crecer ---
export type OrderId = "1" | "log" | "n" | "nlog" | "n2" | "n3" | "2n"
export const ORDERS: Record<OrderId, { text: string; cost: (n: number) => number }> = {
  "1": { text: "1", cost: () => 1 },
  log: { text: "log n", cost: (n) => Math.log2(n) },
  n: { text: "n", cost: (n) => n },
  nlog: { text: "n log n", cost: (n) => n * Math.log2(n) },
  n2: { text: "n²", cost: (n) => n * n },
  n3: { text: "n³", cost: (n) => n ** 3 },
  "2n": { text: "2ⁿ", cost: (n) => 2 ** n },
}

// El trabajo de tamaño n, puesto como un rectángulo de ancho × alto casillas.
export const BOXES: { id: OrderId; box: (n: number) => [number, number] }[] = [
  { id: "1", box: () => [1, 1] },
  { id: "log", box: (n) => [1, Math.log2(n)] },
  { id: "n", box: (n) => [n, 1] },
  { id: "nlog", box: (n) => [n, Math.log2(n)] },
  { id: "n2", box: (n) => [n, n] },
  { id: "2n", box: (n) => [2 ** (n / 2), 2 ** (n / 2)] },
]

// Si en el mismo tiempo se puede hacer `speed` veces más trabajo, hasta qué tamaño se llega partiendo de `base`.
export function reach(order: OrderId, base: number, speed: number): number {
  const { cost } = ORDERS[order]
  const goal = cost(base) * speed
  let [low, high] = [base, base * speed + 1]
  for (let i = 0; i < 80; i++) {
    const middle = (low + high) / 2
    if (cost(middle) <= goal) low = middle
    else high = middle
  }
  return Math.floor(low + 1e-6)
}

// --- Divide y vencerás: T(n) = a·T(n/2) + n^k ---
export const SPLITS = {
  binaria: { text: "Búsqueda binaria", a: 1, k: 0 },
  maximo: { text: "Máximo", a: 2, k: 0 },
  mezcla: { text: "Mergesort", a: 2, k: 1 },
  cara: { text: "Unir cuesta n²", a: 2, k: 2 },
}
export type SplitId = keyof typeof SPLITS
export const SPLIT_SIZE = 16
export type SplitLevel = { nodes: number; size: number; each: number; total: number }
export function splitLevels({ a, k }: { a: number; k: number }, n = SPLIT_SIZE): SplitLevel[] {
  return Array.from({ length: Math.log2(n) + 1 }, (_, i) => {
    const [nodes, size] = [a ** i, n / 2 ** i]
    return { nodes, size, each: size ** k, total: nodes * size ** k }
  })
}

// --- Ordenar ---
export const NOTES_LIST = [5, 2, 9, 1, 5, 6]
export type SortId = "insercion" | "burbuja" | "mezcla" | "rapida"
export type Spot = { slot: number; row: number }
// `spots[id]` es dónde está cada elemento (fila 1: apartado); `order`, la lista tal como va quedando; `pair`, los que se comparan.
export type SortFrame = { spots: Spot[]; order: number[]; pair: number[]; key: number | null; comparisons: number; text: string }

export function sortFrames(kind: SortId, list: number[]): SortFrame[] {
  const order = list.map((_, id) => id)
  const frames: SortFrame[] = []
  let comparisons = 0
  let key: number | null = null
  const aside = new Map<number, Spot>()
  const shot = (text: string, pair: number[] = [], seen = order) => {
    const spots: Spot[] = []
    seen.forEach((id, slot) => { spots[id] = aside.get(id) ?? { slot, row: 0 } })
    frames.push({ spots, order: [...seen], pair, key, comparisons, text })
  }
  const less = (a: number, b: number) => {
    comparisons++
    return list[a] < list[b]
  }
  const swap = (i: number, j: number) => { [order[i], order[j]] = [order[j], order[i]] }

  const insertion = () => {
    for (let i = 1; i < list.length; i++) {
      const id = order[i]
      key = id
      let j = i
      aside.set(id, { slot: i, row: 1 })
      shot(`Se aparta el ${list[id]}`)
      while (j > 0) {
        const smaller = less(id, order[j - 1])
        shot(`¿${list[id]} < ${list[order[j - 1]]}? ${smaller ? "Sí: hueco" : "No: se queda"}`, [id, order[j - 1]])
        if (!smaller) break
        swap(j - 1, j)
        j--
        aside.set(id, { slot: j, row: 1 })
        shot(`El ${list[order[j + 1]]} se corre a la derecha`)
      }
      aside.delete(id)
      shot(`El ${list[id]} entra en su sitio`)
    }
    key = null
  }
  const bubble = () => {
    for (let i = 0; i < list.length - 1; i++) {
      for (let j = list.length - 1; j > i; j--) {
        const smaller = less(order[j], order[j - 1])
        shot(`¿${list[order[j]]} < ${list[order[j - 1]]}? ${smaller ? "Sí: se cambian" : "No: se quedan"}`, [order[j], order[j - 1]])
        if (!smaller) continue
        swap(j - 1, j)
        shot(`Se cambian el ${list[order[j - 1]]} y el ${list[order[j]]}`)
      }
    }
  }
  const merge = (from: number, to: number) => {
    if (from >= to) return
    const middle = Math.floor((from + to) / 2)
    merge(from, middle)
    merge(middle + 1, to)
    const [left, right] = [order.slice(from, middle + 1), order.slice(middle + 1, to + 1)]
    const out: number[] = []
    const seen = () => [...order.slice(0, from), ...out, ...left, ...right, ...order.slice(to + 1)]
    const rest = new Map([...left, ...right].map((id, i) => [id, { slot: from + i, row: 0 }]))
    const show = (text: string, pair: number[] = []) => {
      for (const [id, spot] of rest) aside.set(id, spot)
      out.forEach((id, i) => aside.set(id, { slot: from + i, row: 1 }))
      shot(text, pair, seen())
      aside.clear()
    }
    while (left.length && right.length) {
      const takeRight = less(right[0], left[0])
      const pair = [left[0], right[0]]
      show(`¿Quién va antes, ${list[left[0]]} o ${list[right[0]]}?`, pair)
      const id = (takeRight ? right : left).shift()!
      out.push(id)
      show(`Baja el ${list[id]}`)
    }
    if (left.length || right.length) {
      out.push(...left.splice(0), ...right.splice(0))
      show("El resto baja sin comparar")
    }
    order.splice(from, out.length, ...out)
    shot(`${out.length} en orden`)
  }
  const quick = (from: number, to: number) => {
    if (from >= to) return
    swap(Math.floor((from + to) / 2), from)
    const pivot = order[from]
    key = pivot
    shot(`Pivote: ${list[pivot]}. Pasa al principio`)
    let edge = from
    for (let j = from + 1; j <= to; j++) {
      const smaller = less(order[j], pivot)
      const id = order[j]
      shot(`¿${list[id]} < ${list[pivot]}? ${smaller ? "Sí: a su izquierda" : "No: a su derecha"}`, [id, pivot])
      if (!smaller) continue
      edge++
      if (edge === j) continue
      swap(edge, j)
      shot(`Se cambian el ${list[id]} y el ${list[order[j]]}`)
    }
    swap(from, edge)
    shot(`El ${list[pivot]} ya está en su sitio`)
    key = null
    quick(from, edge - 1)
    quick(edge + 1, to)
  }

  shot("La lista de partida")
  ;({ insercion: insertion, burbuja: bubble, mezcla: () => merge(0, list.length - 1), rapida: () => quick(0, list.length - 1) })[kind]()
  shot("Todo en orden")
  return frames
}

export const RACE_SIZE = 32
export type RaceList = "azar" | "ordenada" | "reves"
export function raceList(kind: RaceList): number[] {
  const list = Array.from({ length: RACE_SIZE }, (_, i) => i + 1)
  if (kind === "reves") return list.reverse()
  if (kind === "azar") {
    const random = seededRandom(678)
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[list[i], list[j]] = [list[j], list[i]]
    }
  }
  return list
}

// La rápida vista por niveles: en cada tramo, dónde cae el pivote.
export type PivotId = "primero" | "central" | "azar"
export type Cut = { depth: number; from: number; to: number; pivot: number }
export function quickCuts(list: number[], pick: PivotId): { cuts: Cut[]; levels: number; comparisons: number } {
  const items = [...list]
  const random = seededRandom(5)
  const cuts: Cut[] = []
  const swap = (i: number, j: number) => { [items[i], items[j]] = [items[j], items[i]] }
  const visit = (from: number, to: number, depth: number) => {
    if (from > to) return
    const at = pick === "primero" ? from : pick === "central" ? Math.floor((from + to) / 2) : from + Math.floor(random() * (to - from + 1))
    swap(at, from)
    let edge = from
    for (let j = from + 1; j <= to; j++) if (items[j] < items[from]) swap(++edge, j)
    swap(from, edge)
    cuts.push({ depth, from, to, pivot: edge })
    visit(from, edge - 1, depth + 1)
    visit(edge + 1, to, depth + 1)
  }
  visit(0, items.length - 1, 0)
  return { cuts, levels: Math.max(...cuts.map((cut) => cut.depth)) + 1, comparisons: cuts.reduce((sum, { from, to }) => sum + to - from, 0) }
}

// --- La mochila de los apuntes ---
export type Mineral = { weight: number; value: number }
export const MINERALS: Mineral[] = [{ weight: 1, value: 20 }, { weight: 2, value: 30 }, { weight: 3, value: 66 }, { weight: 4, value: 40 }, { weight: 5, value: 60 }]
export const SACK = 10
export type GreedyId = "valor" | "peso" | "kilo"
const RANK: Record<GreedyId, (item: Mineral) => number> = { valor: ({ value }) => value, peso: ({ weight }) => -weight, kilo: ({ value, weight }) => value / weight }
// Un paso por mineral, en el orden en que los mira. `kilos` es cuánto entra de él.
export type GreedyStep = { item: number; kilos: number; start: number; total: number }
export function greedySack(rule: GreedyId, capacity: number, fractions: boolean): GreedyStep[] {
  let [used, total] = [0, 0]
  return MINERALS.map((_, i) => i)
    .sort((a, b) => RANK[rule](MINERALS[b]) - RANK[rule](MINERALS[a]))
    .map((item) => {
      const { weight, value } = MINERALS[item]
      const room = capacity - used
      const kilos = weight <= room ? weight : fractions ? room : 0
      const start = used
      used += kilos
      total += (value * kilos) / weight
      return { item, kilos, start, total }
    })
}
export const bestSack = (capacity: number) => knapsack01(MINERALS.map((item) => item.weight), MINERALS.map((item) => item.value), capacity)

// La vuelta por la tabla: de la última casilla hacia arriba, y a la izquierda cada vez que un mineral está dentro.
export type Back = { row: number; column: number; taken: boolean }
export function wayBack(table: number[][], weights: number[]): Back[] {
  let column = table[0].length - 1
  const steps: Back[] = []
  for (let row = table.length - 1; row > 0; row--) {
    const taken = table[row][column] !== table[row - 1][column]
    steps.push({ row, column, taken })
    if (taken) column -= weights[row - 1]
  }
  return steps
}

// Vuelta atrás. En cada nivel se mete o no un mineral; `slot` numera los nodos de un nivel de izquierda a derecha.
// Los más pesados, primero: así los que no caben se ven antes.
export const TREE_ORDER = [4, 3, 2, 1, 0]
export type CutMode = "nada" | "peso" | "cota"
export type Visit = { depth: number; slot: number; weight: number; value: number; state: "sigue" | "hoja" | "peso" | "cota"; best: number; bestSlot: number | null }
export function exploreSack(mode: CutMode, capacity = SACK): Visit[] {
  const visits: Visit[] = []
  let [best, bestSlot]: [number, number | null] = [0, null]
  const rest = (depth: number) => TREE_ORDER.slice(depth).reduce((sum, item) => sum + MINERALS[item].value, 0)
  const visit = (depth: number, slot: number, weight: number, value: number) => {
    const leaf = depth === TREE_ORDER.length
    let state: Visit["state"] = leaf ? "hoja" : "sigue"
    if (weight > capacity && (leaf || mode !== "nada")) state = "peso"
    else if (mode === "cota" && best > 0 && value + rest(depth) <= best) state = "cota"
    if (state === "hoja" && value > best) [best, bestSlot] = [value, slot]
    visits.push({ depth, slot, weight, value, state, best, bestSlot })
    if (state !== "sigue") return
    const item = MINERALS[TREE_ORDER[depth]]
    visit(depth + 1, 2 * slot, weight + item.weight, value + item.value)
    visit(depth + 1, 2 * slot + 1, weight, value)
  }
  visit(0, 0, 0, 0)
  return visits
}
