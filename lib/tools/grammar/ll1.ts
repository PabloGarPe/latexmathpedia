// Análisis descendente LL(1): anulables, PRIMEROS, SIGUIENTES, conjuntos de predicción, tabla del analizador,
// conflictos, recursión por la izquierda y la traza de un análisis. Puro y sin framework.
import { nullableSymbols, productionText, type Grammar, type Production } from "./cfg.ts"

export const END = "$"
export const MAX_STEPS = 400

export type SymbolSets = Record<string, string[]>

export type Ll1Analysis = {
  nullable: string[]
  // PRIMEROS de cada no terminal; «ε» si deriva la palabra vacía.
  first: SymbolSets
  // SIGUIENTES de cada no terminal, con «$» al final de la entrada.
  follow: SymbolSets
  // Por producción: PRIMEROS(α) y, si α es anulable, también SIGUIENTES(A).
  predict: { production: Production; first: string[]; predict: string[] }[]
  // Columnas de la tabla: terminales y «$».
  columns: string[]
  // Celda (A, a) → producciones que se predicen (más de una = conflicto).
  table: Map<string, Production[]>
  conflicts: { nonterminal: string; terminal: string; productions: Production[] }[]
  // No terminales con recursión por la izquierda (directa o indirecta).
  leftRecursive: string[]
  isLl1: boolean
}

export const cellKey = (nonterminal: string, terminal: string) => `${nonterminal}\u0000${terminal}`

const EPS = "ε"

function addAll(target: Set<string>, values: Iterable<string>): boolean {
  let changed = false
  for (const value of values) {
    if (!target.has(value)) (target.add(value), (changed = true))
  }
  return changed
}

export function analyzeLl1(grammar: Grammar): Ll1Analysis {
  const nullable = new Set(nullableSymbols(grammar))
  const isNt = (symbol: string) => grammar.nonterminals.includes(symbol)

  const firstSets = new Map<string, Set<string>>(grammar.nonterminals.map((n) => [n, new Set<string>()]))
  // PRIMEROS de una cadena: sus terminales iniciales y si toda ella es anulable.
  const firstOfSequence = (sequence: string[]): { set: Set<string>; nullable: boolean } => {
    const set = new Set<string>()
    for (const symbol of sequence) {
      if (!isNt(symbol)) {
        set.add(symbol)
        return { set, nullable: false }
      }
      addAll(set, firstSets.get(symbol)!)
      if (!nullable.has(symbol)) return { set, nullable: false }
    }
    return { set, nullable: true }
  }
  for (let changed = true; changed; ) {
    changed = false
    for (const p of grammar.productions) if (addAll(firstSets.get(p.lhs)!, firstOfSequence(p.rhs).set)) changed = true
  }

  const followSets = new Map<string, Set<string>>(grammar.nonterminals.map((n) => [n, new Set<string>()]))
  followSets.get(grammar.start)!.add(END)
  for (let changed = true; changed; ) {
    changed = false
    for (const p of grammar.productions) {
      p.rhs.forEach((symbol, index) => {
        if (!isNt(symbol)) return
        const rest = firstOfSequence(p.rhs.slice(index + 1))
        if (addAll(followSets.get(symbol)!, rest.set)) changed = true
        if (rest.nullable && addAll(followSets.get(symbol)!, followSets.get(p.lhs)!)) changed = true
      })
    }
  }

  const order = (set: Set<string>) =>
    [...set].sort((a, b) => (a === END ? 1 : b === END ? -1 : a < b ? -1 : a > b ? 1 : 0))
  const first: SymbolSets = {}
  const follow: SymbolSets = {}
  for (const n of grammar.nonterminals) {
    first[n] = [...order(firstSets.get(n)!), ...(nullable.has(n) ? [EPS] : [])]
    follow[n] = order(followSets.get(n)!)
  }

  const table = new Map<string, Production[]>()
  const predict = grammar.productions.map((production) => {
    const body = firstOfSequence(production.rhs)
    const predicted = new Set(body.set)
    if (body.nullable) addAll(predicted, followSets.get(production.lhs)!)
    for (const terminal of predicted) {
      const key = cellKey(production.lhs, terminal)
      table.set(key, [...(table.get(key) ?? []), production])
    }
    return { production, first: [...order(body.set), ...(body.nullable ? [EPS] : [])], predict: order(predicted) }
  })

  const conflicts = [...table.entries()]
    .filter(([, productions]) => productions.length > 1)
    .map(([key, productions]) => {
      const [nonterminal, terminal] = key.split("\u0000")
      return { nonterminal, terminal, productions }
    })

  // Recursión por la izquierda: A ⇒⁺ Aα. Se mira el «primer símbolo posible» de cada producción (los anulables que
  // lo preceden también cuentan) y se busca un ciclo entre no terminales.
  const reaches = new Map<string, Set<string>>(grammar.nonterminals.map((n) => [n, new Set<string>()]))
  for (const p of grammar.productions) {
    for (const symbol of p.rhs) {
      if (!isNt(symbol)) break
      reaches.get(p.lhs)!.add(symbol)
      if (!nullable.has(symbol)) break
    }
  }
  for (let changed = true; changed; ) {
    changed = false
    for (const [from, direct] of reaches) for (const mid of [...direct]) if (addAll(reaches.get(from)!, reaches.get(mid)!)) changed = true
  }
  const leftRecursive = grammar.nonterminals.filter((n) => reaches.get(n)!.has(n))

  return {
    nullable: grammar.nonterminals.filter((n) => nullable.has(n)),
    first,
    follow,
    predict,
    columns: [...grammar.terminals, END],
    table,
    conflicts,
    leftRecursive,
    isLl1: conflicts.length === 0 && leftRecursive.length === 0,
  }
}

export type ParseStep = { stack: string[]; input: string[]; action: string }
export type ParseTrace = { steps: ParseStep[]; accepted: boolean; error: string | null }

// Traza del analizador predictivo con la tabla. La pila se escribe con la cima a la izquierda y «$» al fondo.
export function parseWithTable(grammar: Grammar, analysis: Ll1Analysis, wordText: string): ParseTrace {
  const input = [...Array.from(wordText.replace(/\s+/g, "")), END]
  let stack = [grammar.start, END]
  let position = 0
  const steps: ParseStep[] = []
  const record = (action: string) => steps.push({ stack: [...stack], input: input.slice(position), action })
  while (steps.length < MAX_STEPS) {
    const top = stack[0]
    const current = input[position]
    if (top === END && current === END) {
      record("Aceptar")
      return { steps, accepted: true, error: null }
    }
    if (!grammar.nonterminals.includes(top)) {
      if (top === current) {
        record(`Emparejar ${current}`)
        stack = stack.slice(1)
        position++
        continue
      }
      const message = `Se esperaba «${top === END ? "fin de la entrada" : top}» y hay «${current === END ? "fin de la entrada" : current}»`
      record(`Error: ${message}`)
      return { steps, accepted: false, error: message }
    }
    const cell = analysis.table.get(cellKey(top, current))
    if (!cell || cell.length === 0) {
      const message = `La tabla no tiene entrada para (${top}, ${current === END ? "$" : current})`
      record(`Error: ${message}`)
      return { steps, accepted: false, error: message }
    }
    const production = cell[0]
    record(`Expandir ${productionText(production)}`)
    stack = [...production.rhs, ...stack.slice(1)]
  }
  return { steps, accepted: false, error: `Se corta tras ${MAX_STEPS} pasos` }
}
