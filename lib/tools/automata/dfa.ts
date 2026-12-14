// AFD completos: paso desde cualquier autómata de `fa.ts`, minimización por partición de estados (Moore) y
// equivalencia de dos AFD con el contraejemplo más corto. Puro y sin framework.
import { toDfa, type Automaton, type Dfa, type Parsed } from "./fa.ts"

export type CompleteDfa = {
  alphabet: string[]
  states: string[]
  start: string
  accepting: string[]
  // delta[estado][símbolo] = estado: definida para todos los pares.
  delta: Record<string, Record<string, string>>
  // Estado sumidero añadido para completar el autómata, si hizo falta.
  sink: string | null
}

const unionSorted = (a: string[], b: string[]) => [...new Set([...a, ...b])].sort()

// AFD completo equivalente. Si el autómata es determinista solo se completa con un sumidero; si no, se pasa antes
// a AFD por subconjuntos. `alphabet` permite fijar uno mayor (dos autómatas que se comparan sobre el mismo).
export function toCompleteDfa(automaton: Automaton, alphabet: string[] = automaton.alphabet): Parsed<CompleteDfa> {
  const symbols = unionSorted(alphabet, automaton.alphabet)
  let states: string[]
  let start: string
  let accepting: string[]
  const delta: Record<string, Record<string, string>> = {}

  if (automaton.deterministic) {
    states = [...automaton.states]
    start = automaton.start
    accepting = [...automaton.accepting]
    for (const state of states) delta[state] = {}
    for (const transition of automaton.transitions) delta[transition.from][transition.symbol as string] = transition.to
  } else {
    const subsets = toDfa(automaton)
    if (!subsets.ok) return subsets
    states = subsets.value.states.map((state) => state.name)
    start = subsets.value.states.find((state) => state.start)?.name ?? states[0]
    accepting = subsets.value.states.filter((state) => state.accepting).map((state) => state.name)
    for (const state of states) delta[state] = { ...subsets.value.delta[state] }
  }

  let sink: string | null = null
  if (states.some((state) => symbols.some((symbol) => delta[state][symbol] == null))) {
    sink = "∅"
    while (states.includes(sink)) sink += "'"
    delta[sink] = {}
    states.push(sink)
  }
  for (const state of states) for (const symbol of symbols) delta[state][symbol] ??= sink as string
  // Si el sumidero no recibe ninguna transición (no se usó) se quita.
  return { ok: true, value: { alphabet: symbols, states, start, accepting, delta, sink } }
}

export function reachableStates(dfa: CompleteDfa): string[] {
  const seen = new Set([dfa.start])
  const queue = [dfa.start]
  for (let cursor = 0; cursor < queue.length; cursor++) {
    for (const symbol of dfa.alphabet) {
      const target = dfa.delta[queue[cursor]][symbol]
      if (!seen.has(target)) {
        seen.add(target)
        queue.push(target)
      }
    }
  }
  return dfa.states.filter((state) => seen.has(state))
}

export function acceptsWord(dfa: CompleteDfa, word: string): boolean {
  let state = dfa.start
  for (const symbol of Array.from(word)) {
    const next = dfa.delta[state]?.[symbol]
    if (next == null) return false
    state = next
  }
  return dfa.accepting.includes(state)
}

export type Partition = string[][]

export type Minimization = {
  // Estados inaccesibles que se eliminan antes de empezar.
  unreachable: string[]
  // Particiones sucesivas: la primera separa finales y no finales; la última es la definitiva.
  rounds: Partition[]
  minimal: CompleteDfa
  // Estado original → estado del mínimo.
  classOf: Record<string, string>
}

const className = (members: string[]) => (members.length === 1 ? members[0] : `{${members.join(",")}}`)

export function minimizeDfa(dfa: CompleteDfa): Minimization {
  const reachable = reachableStates(dfa)
  const unreachable = dfa.states.filter((state) => !reachable.includes(state))
  const accepting = reachable.filter((state) => dfa.accepting.includes(state))
  const rejecting = reachable.filter((state) => !dfa.accepting.includes(state))

  // Refinamiento: dos estados siguen juntos si están en el mismo bloque y, para cada símbolo, sus destinos también.
  let blocks: Partition = [rejecting, accepting].filter((block) => block.length > 0)
  const rounds: Partition[] = [blocks.map((block) => [...block])]
  for (;;) {
    const index = new Map<string, number>()
    blocks.forEach((block, i) => block.forEach((state) => index.set(state, i)))
    const refined: Partition = []
    for (const block of blocks) {
      const groups = new Map<string, string[]>()
      for (const state of block) {
        const signature = dfa.alphabet.map((symbol) => index.get(dfa.delta[state][symbol])).join(",")
        groups.set(signature, [...(groups.get(signature) ?? []), state])
      }
      refined.push(...groups.values())
    }
    if (refined.length === blocks.length) break
    blocks = refined
    rounds.push(blocks.map((block) => [...block]))
  }

  // Los bloques con el orden de los estados originales, el del inicial primero.
  const order = (block: string[]) => dfa.states.filter((state) => block.includes(state))
  const ordered = blocks.map(order).sort((a, b) => dfa.states.indexOf(a[0]) - dfa.states.indexOf(b[0]))
  const startBlock = ordered.findIndex((block) => block.includes(dfa.start))
  ordered.unshift(...ordered.splice(startBlock, 1))
  const classOf: Record<string, string> = {}
  for (const block of ordered) for (const state of block) classOf[state] = className(block)

  const states = ordered.map(className)
  const delta: Record<string, Record<string, string>> = {}
  for (const block of ordered) {
    delta[className(block)] = Object.fromEntries(dfa.alphabet.map((symbol) => [symbol, classOf[dfa.delta[block[0]][symbol]]]))
  }
  const sinkBlock = dfa.sink != null && classOf[dfa.sink] != null ? classOf[dfa.sink] : null
  return {
    unreachable,
    rounds: rounds.map((partition) => partition.map(order)),
    classOf,
    minimal: {
      alphabet: dfa.alphabet,
      states,
      start: classOf[dfa.start],
      accepting: ordered.filter((block) => dfa.accepting.includes(block[0])).map(className),
      delta,
      sink: sinkBlock,
    },
  }
}

export type Equivalence = {
  equivalent: boolean
  // Palabra más corta que uno acepta y el otro no (la vacía es ""), si no son equivalentes.
  counterexample: string | null
  acceptedBy: "first" | "second" | null
  // Pares de estados visitados en el producto (para enseñar el recorrido).
  visited: { a: string; b: string; word: string; differs: boolean }[]
}

// Recorrido por anchura del autómata producto desde (inicial, inicial): si se alcanza un par donde uno acepta y el
// otro no, la palabra que lleva allí es un contraejemplo (y, por ser anchura, el más corto).
export function compareDfas(first: CompleteDfa, second: CompleteDfa): Equivalence {
  const alphabet = unionSorted(first.alphabet, second.alphabet)
  const seen = new Set<string>()
  const visited: Equivalence["visited"] = []
  const queue: { a: string; b: string; word: string }[] = [{ a: first.start, b: second.start, word: "" }]
  seen.add(`${first.start}\u0000${second.start}`)
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const { a, b, word } = queue[cursor]
    const inA = first.accepting.includes(a)
    const inB = second.accepting.includes(b)
    visited.push({ a, b, word, differs: inA !== inB })
    if (inA !== inB) return { equivalent: false, counterexample: word, acceptedBy: inA ? "first" : "second", visited }
    for (const symbol of alphabet) {
      const next = { a: first.delta[a][symbol], b: second.delta[b][symbol], word: word + symbol }
      const key = `${next.a}\u0000${next.b}`
      if (!seen.has(key)) {
        seen.add(key)
        queue.push(next)
      }
    }
  }
  return { equivalent: true, counterexample: null, acceptedBy: null, visited }
}

// El AFD como `Automaton` (para dibujarlo, leerlo o simularlo con las funciones de `fa.ts`).
export function dfaAsAutomaton(dfa: CompleteDfa): Automaton {
  return {
    states: dfa.states,
    alphabet: dfa.alphabet,
    start: dfa.start,
    accepting: dfa.accepting,
    transitions: dfa.states.flatMap((from) => dfa.alphabet.map((symbol) => ({ from, symbol, to: dfa.delta[from][symbol] }))),
    hasEpsilon: false,
    deterministic: true,
  }
}

// El AFD de la construcción de subconjuntos (`toDfa`) como `Automaton`. Los estados vacíos (∅) se quedan: es el sumidero.
export function subsetDfaAsAutomaton(dfa: Dfa): Automaton {
  return {
    states: dfa.states.map((state) => state.name),
    alphabet: dfa.alphabet,
    start: dfa.states.find((state) => state.start)?.name ?? dfa.states[0].name,
    accepting: dfa.states.filter((state) => state.accepting).map((state) => state.name),
    transitions: dfa.states.flatMap((state) => dfa.alphabet.map((symbol) => ({ from: state.name, symbol, to: dfa.delta[state.name][symbol] }))),
    hasEpsilon: false,
    deterministic: true,
  }
}
