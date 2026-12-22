// Algoritmos voraces (Algoritmia, bloque 2): selección de actividades, mochila fraccionaria, códigos de Huffman y cambio de monedas
// voraz (con el contraejemplo cuando no es óptimo). Cada uno devuelve la decisión tomada en cada paso.
export type Activity = { name: string; start: number; end: number }

export type ActivityStep = { activity: Activity; taken: boolean; reason: string }

// Criterio: la que termina antes y es compatible con las ya elegidas (óptimo).
export function selectActivities(activities: Activity[]): { chosen: Activity[]; steps: ActivityStep[] } {
  const sorted = [...activities].sort((a, b) => a.end - b.end || a.start - b.start)
  const chosen: Activity[] = []
  const steps: ActivityStep[] = []
  let lastEnd = -Infinity
  for (const a of sorted) {
    const ok = a.start >= lastEnd
    steps.push({ activity: a, taken: ok, reason: ok ? `empieza en ${a.start} ≥ ${lastEnd === -Infinity ? "el origen" : lastEnd}` : `empieza en ${a.start} < ${lastEnd}: solapa` })
    if (ok) (chosen.push(a), (lastEnd = a.end))
  }
  return { chosen, steps }
}

export type Item = { name: string; weight: number; value: number }
export type FractionalStep = { item: Item; ratio: number; fraction: number; value: number }

export function fractionalKnapsack(items: Item[], capacity: number): { steps: FractionalStep[]; total: number; used: number } {
  const sorted = [...items].sort((a, b) => b.value / b.weight - a.value / a.weight)
  let left = capacity
  let total = 0
  const steps: FractionalStep[] = []
  for (const item of sorted) {
    const fraction = left <= 0 ? 0 : Math.min(1, left / item.weight)
    steps.push({ item, ratio: item.value / item.weight, fraction, value: fraction * item.value })
    left -= fraction * item.weight
    total += fraction * item.value
  }
  return { steps, total, used: capacity - Math.max(0, left) }
}

export type HuffmanNode = { symbol: string | null; weight: number; left?: HuffmanNode; right?: HuffmanNode; id: number }
export type HuffmanStep = { merged: [string, string]; weight: number }

export function huffman(freqs: { symbol: string; weight: number }[]): { codes: Map<string, string>; steps: HuffmanStep[]; cost: number; total: number; root: HuffmanNode } {
  let counter = 0
  let nodes: HuffmanNode[] = freqs.map((f) => ({ symbol: f.symbol, weight: f.weight, id: counter++ }))
  const label = (n: HuffmanNode) => (n.symbol ?? `(${n.weight})`)
  const steps: HuffmanStep[] = []
  if (nodes.length === 1) {
    return { codes: new Map([[nodes[0].symbol!, "0"]]), steps, cost: nodes[0].weight, total: nodes[0].weight, root: nodes[0] }
  }
  while (nodes.length > 1) {
    nodes.sort((a, b) => a.weight - b.weight || a.id - b.id)
    const [a, b, ...rest] = nodes
    const parent: HuffmanNode = { symbol: null, weight: a.weight + b.weight, left: a, right: b, id: counter++ }
    steps.push({ merged: [label(a), label(b)], weight: parent.weight })
    nodes = [...rest, parent]
  }
  const root = nodes[0]
  const codes = new Map<string, string>()
  const walk = (n: HuffmanNode, prefix: string) => {
    if (n.symbol !== null) return void codes.set(n.symbol, prefix)
    walk(n.left!, prefix + "0")
    walk(n.right!, prefix + "1")
  }
  walk(root, "")
  const cost = freqs.reduce((s, f) => s + f.weight * codes.get(f.symbol)!.length, 0)
  return { codes, steps, cost, total: root.weight, root }
}

export function greedyCoins(coins: number[], amount: number): { used: number[]; remainder: number } {
  const sorted = [...coins].sort((a, b) => b - a)
  const used: number[] = []
  let left = amount
  for (const c of sorted) while (left >= c) (used.push(c), (left -= c))
  return { used, remainder: left }
}
