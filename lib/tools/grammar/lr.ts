// Análisis ascendente LR(0) y SLR(1): gramática aumentada, elementos, clausura, ir_a, colección canónica, tablas
// ACCIÓN/IR_A con sus conflictos y la traza de un análisis con pila. Puro y sin framework.
import { productionText, type Grammar, type Production } from "./cfg.ts"
import { analyzeLl1, END } from "./ll1.ts"

export const MAX_STATES = 80
export const MAX_STEPS = 400
export type Method = "lr0" | "slr"

// A → α · β: la producción `production` (índice en la gramática aumentada, la 0 es S′ → S) y la posición del punto.
export type Item = { production: number; dot: number }
export type State = { id: number; items: Item[]; transitions: Record<string, number> }

export type Action = { type: "shift"; state: number } | { type: "reduce"; production: number } | { type: "accept" }
export type LrConflict = { state: number; symbol: string; actions: Action[]; kind: "desplazamiento/reducción" | "reducción/reducción" }

export type LrAnalysis = {
  method: Method
  augmented: Grammar
  productions: Production[]
  states: State[]
  columns: string[]
  nonterminalColumns: string[]
  // ACCIÓN[estado, terminal o $] → acciones (más de una = conflicto).
  action: Map<string, Action[]>
  conflicts: LrConflict[]
  isDeterministic: boolean
  truncated: boolean
}

export const cellKey = (state: number, symbol: string) => `${state}\u0000${symbol}`
const itemKey = (item: Item) => `${item.production}:${item.dot}`

export function augment(grammar: Grammar): Grammar {
  let start = `${grammar.start}'`
  while (grammar.nonterminals.includes(start) || grammar.terminals.includes(start)) start += "'"
  return {
    ...grammar,
    start,
    nonterminals: [start, ...grammar.nonterminals],
    productions: [{ lhs: start, rhs: [grammar.start] }, ...grammar.productions],
  }
}

export function itemText(productions: Production[], item: Item): string {
  const p = productions[item.production]
  const rhs = [...p.rhs.slice(0, item.dot), "•", ...p.rhs.slice(item.dot)]
  return `${p.lhs} → ${rhs.join(" ")}`
}

function closure(g: Grammar, kernel: Item[]): Item[] {
  const items = new Map<string, Item>()
  const queue = [...kernel]
  for (const item of kernel) items.set(itemKey(item), item)
  while (queue.length) {
    const item = queue.shift()!
    const next = g.productions[item.production].rhs[item.dot]
    if (next === undefined || !g.nonterminals.includes(next)) continue
    g.productions.forEach((p, index) => {
      if (p.lhs !== next) return
      const added = { production: index, dot: 0 }
      if (!items.has(itemKey(added))) {
        items.set(itemKey(added), added)
        queue.push(added)
      }
    })
  }
  return [...items.values()].sort((a, b) => a.production - b.production || a.dot - b.dot)
}

export function analyzeLr(grammar: Grammar, method: Method): LrAnalysis {
  const g = augment(grammar)
  const follow = analyzeLl1(grammar).follow
  const states: State[] = [{ id: 0, items: closure(g, [{ production: 0, dot: 0 }]), transitions: {} }]
  const byKernel = new Map<string, number>()
  const kernelKey = (items: Item[]) => items.map(itemKey).join("|")
  byKernel.set(kernelKey([{ production: 0, dot: 0 }]), 0)
  let truncated = false
  for (let i = 0; i < states.length; i++) {
    const symbols: string[] = []
    for (const item of states[i].items) {
      const next = g.productions[item.production].rhs[item.dot]
      if (next !== undefined && !symbols.includes(next)) symbols.push(next)
    }
    for (const symbol of symbols) {
      const kernel = states[i].items
        .filter((item) => g.productions[item.production].rhs[item.dot] === symbol)
        .map((item) => ({ production: item.production, dot: item.dot + 1 }))
        .sort((a, b) => a.production - b.production || a.dot - b.dot)
      const key = kernelKey(kernel)
      let target = byKernel.get(key)
      if (target === undefined) {
        if (states.length >= MAX_STATES) {
          truncated = true
          continue
        }
        target = states.length
        byKernel.set(key, target)
        states.push({ id: target, items: closure(g, kernel), transitions: {} })
      }
      states[i].transitions[symbol] = target
    }
  }
  const columns = [...grammar.terminals, END]
  const nonterminalColumns = grammar.nonterminals
  const action = new Map<string, Action[]>()
  const put = (state: number, symbol: string, a: Action) => {
    const key = cellKey(state, symbol)
    const list = action.get(key) ?? []
    if (!list.some((x) => JSON.stringify(x) === JSON.stringify(a))) list.push(a)
    action.set(key, list)
  }
  for (const state of states) {
    for (const [symbol, target] of Object.entries(state.transitions)) if (grammar.terminals.includes(symbol)) put(state.id, symbol, { type: "shift", state: target })
    for (const item of state.items) {
      const p = g.productions[item.production]
      if (item.dot !== p.rhs.length) continue
      if (item.production === 0) {
        put(state.id, END, { type: "accept" })
        continue
      }
      const lookahead = method === "lr0" ? columns : follow[p.lhs]
      for (const symbol of lookahead) put(state.id, symbol, { type: "reduce", production: item.production })
    }
  }
  const conflicts: LrConflict[] = []
  for (const state of states) {
    for (const symbol of columns) {
      const actions = action.get(cellKey(state.id, symbol)) ?? []
      if (actions.length < 2) continue
      const reduces = actions.filter((a) => a.type === "reduce").length
      conflicts.push({ state: state.id, symbol, actions, kind: reduces >= 2 ? "reducción/reducción" : "desplazamiento/reducción" })
    }
  }
  return { method, augmented: g, productions: g.productions, states, columns, nonterminalColumns, action, conflicts, isDeterministic: conflicts.length === 0 && !truncated, truncated }
}

export function actionText(a: Action): string {
  return a.type === "shift" ? `d${a.state}` : a.type === "reduce" ? `r${a.production}` : "acc"
}

export type LrStep = { stack: string; input: string[]; action: string }
export type LrTrace = { steps: LrStep[]; accepted: boolean; error: string | null }

// Con conflictos se sigue la primera acción de cada celda (desplazar antes que reducir) y se avisa fuera.
export function parseLr(grammar: Grammar, analysis: LrAnalysis, wordText: string): LrTrace {
  const input = [...Array.from(wordText.replace(/\s+/g, "")), END]
  const stack: (string | number)[] = [0]
  let position = 0
  const steps: LrStep[] = []
  const record = (text: string) => steps.push({ stack: stack.join(" "), input: input.slice(position), action: text })
  while (steps.length < MAX_STEPS) {
    const state = stack[stack.length - 1] as number
    const symbol = input[position]
    const actions = analysis.action.get(cellKey(state, symbol)) ?? []
    if (actions.length === 0) {
      const message = `No hay acción para (${state}, ${symbol})`
      record(`Error: ${message}`)
      return { steps, accepted: false, error: message }
    }
    const a = actions.find((x) => x.type === "shift") ?? actions[0]
    if (a.type === "accept") {
      record("Aceptar")
      return { steps, accepted: true, error: null }
    }
    if (a.type === "shift") {
      record(`Desplazar ${symbol} e ir a ${a.state}`)
      stack.push(symbol, a.state)
      position++
      continue
    }
    const p = analysis.productions[a.production]
    record(`Reducir ${productionText(p)}`)
    stack.splice(stack.length - 2 * p.rhs.length, 2 * p.rhs.length)
    const below = stack[stack.length - 1] as number
    const target = analysis.states[below].transitions[p.lhs]
    if (target === undefined) return { steps, accepted: false, error: "Falta la transición ir_a" }
    stack.push(p.lhs, target)
  }
  return { steps, accepted: false, error: `Se corta tras ${MAX_STEPS} pasos` }
}
