// Autómatas finitos (AFD, AFND y AFND-ε): lectura de la tabla de transiciones escrita a mano, simulación
// paso a paso sobre una palabra y paso de AFND a AFD por construcción de subconjuntos.

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export type Transition = { from: string; symbol: string | null; to: string }

export type Automaton = {
  // En el orden en que aparecen (el inicial primero).
  states: string[]
  // Símbolos de entrada (sin ε), ordenados.
  alphabet: string[]
  start: string
  accepting: string[]
  transitions: Transition[]
  hasEpsilon: boolean
  // AFD: sin ε y como mucho un destino por (estado, símbolo). Puede ser incompleto.
  deterministic: boolean
}

export const MAX_STATES = 60
export const MAX_DFA_STATES = 200
const MAX_LINES = 300

const EPSILON = new Set(["ε", "eps", "epsilon", "λ", "lambda"])

// Cada línea: `origen, símbolo -> destino1, destino2…` (también `origen símbolo -> destino`). El símbolo
// ε (o `eps`, `lambda`) es una transición vacía. Las líneas en blanco y las que empiezan por # se ignoran.
export function parseAutomaton(transitionsText: string, startText: string, acceptingText: string): Parsed<Automaton> {
  const start = startText.trim()
  if (!start) return { ok: false, error: "Indica el estado inicial." }
  if (/[\s,]/.test(start)) return { ok: false, error: "El estado inicial es uno solo (sin espacios ni comas)." }

  const transitions: Transition[] = []
  const lines = transitionsText.split(/\r?\n/)
  if (lines.length > MAX_LINES) return { ok: false, error: `Demasiadas líneas (máximo ${MAX_LINES}).` }
  for (const [index, raw] of lines.entries()) {
    const line = raw.trim()
    if (!line || line.startsWith("#")) continue
    const parts = line.split(/->|→|=>/)
    if (parts.length !== 2) return { ok: false, error: `Línea ${index + 1}: usa el formato «origen, símbolo -> destino».` }
    const left = parts[0].split(/[\s,]+/).filter(Boolean)
    const targets = parts[1].split(/[\s,;{}]+/).filter(Boolean)
    if (left.length !== 2) return { ok: false, error: `Línea ${index + 1}: a la izquierda de «->» van el estado de origen y el símbolo.` }
    if (targets.length === 0) return { ok: false, error: `Línea ${index + 1}: falta el estado de destino.` }
    const [from, rawSymbol] = left
    const symbol = EPSILON.has(rawSymbol.toLowerCase()) ? null : rawSymbol
    if (symbol != null && Array.from(symbol).length !== 1) {
      return { ok: false, error: `Línea ${index + 1}: los símbolos son de un solo carácter («${symbol}» no vale). Para la transición vacía usa ε.` }
    }
    for (const to of targets) transitions.push({ from, symbol, to })
  }

  const accepting = acceptingText.split(/[\s,;{}]+/).filter(Boolean)
  const states: string[] = [start]
  const add = (state: string) => {
    if (!states.includes(state)) states.push(state)
  }
  for (const transition of transitions) {
    add(transition.from)
    add(transition.to)
  }
  accepting.forEach(add)
  if (states.length > MAX_STATES) return { ok: false, error: `Demasiados estados (máximo ${MAX_STATES}).` }

  const alphabet = [...new Set(transitions.flatMap((transition) => (transition.symbol == null ? [] : [transition.symbol])))].sort()
  const seen = new Set<string>()
  let deterministic = true
  for (const transition of transitions) {
    if (transition.symbol == null) deterministic = false
    else {
      const key = `${transition.from}\u0000${transition.symbol}`
      if (seen.has(key)) deterministic = false
      seen.add(key)
    }
  }
  return {
    ok: true,
    value: { states, alphabet, start, accepting: [...new Set(accepting)], transitions, hasEpsilon: transitions.some((t) => t.symbol == null), deterministic },
  }
}

const order = (automaton: Automaton, set: Iterable<string>) => {
  const index = new Map(automaton.states.map((state, i) => [state, i]))
  return [...new Set(set)].sort((a, b) => (index.get(a) ?? 0) - (index.get(b) ?? 0))
}

// Estados alcanzables desde `from` solo con transiciones ε (incluidos ellos).
export function epsilonClosure(automaton: Automaton, from: Iterable<string>): string[] {
  const closure = new Set(from)
  const pending = [...closure]
  while (pending.length > 0) {
    const state = pending.pop() as string
    for (const transition of automaton.transitions) {
      if (transition.from === state && transition.symbol == null && !closure.has(transition.to)) {
        closure.add(transition.to)
        pending.push(transition.to)
      }
    }
  }
  return order(automaton, closure)
}

// Estados a los que se llega leyendo `symbol` desde cualquiera de `from` (sin cerrar por ε).
export function move(automaton: Automaton, from: Iterable<string>, symbol: string): string[] {
  const origin = new Set(from)
  return order(
    automaton,
    automaton.transitions.filter((transition) => transition.symbol === symbol && origin.has(transition.from)).map((transition) => transition.to),
  )
}

export type RunStep = { symbol: string | null; states: string[] }
export type Run = { steps: RunStep[]; accepted: boolean }

// Lee la palabra símbolo a símbolo: en cada paso, el conjunto de estados posibles (con la clausura ε).
// La palabra vacía solo mira el estado inicial (y su clausura).
export function run(automaton: Automaton, word: string): Run {
  let current = epsilonClosure(automaton, [automaton.start])
  const steps: RunStep[] = [{ symbol: null, states: current }]
  for (const symbol of Array.from(word)) {
    current = epsilonClosure(automaton, move(automaton, current, symbol))
    steps.push({ symbol, states: current })
  }
  return { steps, accepted: current.some((state) => automaton.accepting.includes(state)) }
}

export type DfaState = { name: string; members: string[]; start: boolean; accepting: boolean }
export type Dfa = {
  alphabet: string[]
  states: DfaState[]
  // delta[nombre][símbolo] = nombre
  delta: Record<string, Record<string, string>>
}

export const setName = (members: string[]) => (members.length === 0 ? "∅" : `{${members.join(",")}}`)

// Construcción de subconjuntos: los estados del AFD son conjuntos de estados del AFND (solo los alcanzables).
export function toDfa(automaton: Automaton): Parsed<Dfa> {
  const startSet = epsilonClosure(automaton, [automaton.start])
  const states: DfaState[] = []
  const delta: Record<string, Record<string, string>> = {}
  const queue: string[][] = [startSet]
  const known = new Set<string>()
  const register = (members: string[]) => {
    const name = setName(members)
    if (known.has(name)) return name
    known.add(name)
    states.push({ name, members, start: name === setName(startSet), accepting: members.some((state) => automaton.accepting.includes(state)) })
    queue.push(members)
    return name
  }
  known.add(setName(startSet))
  states.push({ name: setName(startSet), members: startSet, start: true, accepting: startSet.some((state) => automaton.accepting.includes(state)) })
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const members = queue[cursor]
    const name = setName(members)
    delta[name] = {}
    for (const symbol of automaton.alphabet) {
      const target = epsilonClosure(automaton, move(automaton, members, symbol))
      delta[name][symbol] = register(target)
      if (states.length > MAX_DFA_STATES) return { ok: false, error: `El AFD equivalente tiene más de ${MAX_DFA_STATES} estados: demasiado grande para mostrarlo.` }
    }
  }
  return { ok: true, value: { alphabet: automaton.alphabet, states, delta } }
}

// Acepta una palabra con la tabla de un AFD (para comprobar la equivalencia con el AFND de origen).
export function dfaAccepts(dfa: Dfa, word: string): boolean {
  let current = dfa.states.find((state) => state.start)
  for (const symbol of Array.from(word)) {
    const next = current ? dfa.delta[current.name]?.[symbol] : undefined
    current = next ? dfa.states.find((state) => state.name === next) : undefined
    if (!current) return false
  }
  return current?.accepting ?? false
}
