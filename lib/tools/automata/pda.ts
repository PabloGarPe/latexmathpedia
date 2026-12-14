// Autómata con pila (AP): lectura de las transiciones y simulación no determinista por anchura, con la
// configuración (estado, entrada que queda, pila) en cada paso. Puro y sin framework.
import type { Parsed } from "./fa.ts"

export type PdaTransition = {
  from: string
  // Símbolo de entrada que lee (null: transición ε, no lee).
  input: string | null
  // Símbolo de la cima que saca (null: no consulta ni toca la pila).
  pop: string | null
  to: string
  // Símbolos que apila, la cima primero («AZ»: A queda arriba de Z). Vacío: no apila nada.
  push: string
}

export type Pda = {
  states: string[]
  start: string
  accepting: string[]
  initialStack: string
  transitions: PdaTransition[]
  // Como mucho una opción por configuración.
  deterministic: boolean
}

export type AcceptMode = "final" | "empty"

export const MAX_PDA_STATES = 40
export const MAX_CONFIGURATIONS = 20000
const MAX_STACK = 200
const MAX_LINES = 300
const EMPTY = new Set(["ε", "eps", "epsilon", "λ", "lambda"])
const isEmpty = (text: string) => EMPTY.has(text.toLowerCase())

// Cada línea: `origen, entrada, cima -> destino, apilar` (varias opciones separadas por `;`). ε para «no lee»,
// «no consulta la pila» o «no apila». Las líneas en blanco y las que empiezan por # se ignoran.
export function parsePda(text: string, start: string, acceptingText: string, initialStack: string): Parsed<Pda> {
  const startState = start.trim()
  if (!startState) return { ok: false, error: "Indica el estado inicial." }
  if (/[\s,]/.test(startState)) return { ok: false, error: "El estado inicial es uno solo (sin espacios ni comas)." }
  const bottom = initialStack.trim()
  if (Array.from(bottom).length !== 1) return { ok: false, error: "El símbolo inicial de la pila es un solo carácter (por ejemplo Z)." }

  const transitions: PdaTransition[] = []
  const lines = text.split(/\r?\n/)
  if (lines.length > MAX_LINES) return { ok: false, error: `Demasiadas líneas (máximo ${MAX_LINES}).` }
  for (const [index, raw] of lines.entries()) {
    const line = raw.trim()
    if (!line || line.startsWith("#")) continue
    const where = `Línea ${index + 1}`
    const parts = line.split(/->|→|=>/)
    if (parts.length !== 2) return { ok: false, error: `${where}: usa el formato «origen, entrada, cima -> destino, apilar».` }
    const left = parts[0].split(",").map((piece) => piece.trim())
    if (left.length !== 3 || left.some((piece) => piece === "")) return { ok: false, error: `${where}: a la izquierda de «->» van el estado, el símbolo de entrada y la cima de la pila, separados por comas.` }
    const [from, rawInput, rawPop] = left
    const input = isEmpty(rawInput) ? null : rawInput
    const pop = isEmpty(rawPop) ? null : rawPop
    if (input != null && Array.from(input).length !== 1) return { ok: false, error: `${where}: el símbolo de entrada es de un carácter («${input}» no vale). Para no leer, usa ε.` }
    if (pop != null && Array.from(pop).length !== 1) return { ok: false, error: `${where}: la cima de la pila es un solo carácter («${pop}» no vale). Para no consultarla, usa ε.` }
    for (const option of parts[1].split(";")) {
      if (option.trim() === "") continue
      const right = option.split(",").map((piece) => piece.trim())
      if (right.length !== 2 || right[0] === "") return { ok: false, error: `${where}: a la derecha de «->» van el estado de destino y lo que se apila, separados por una coma.` }
      transitions.push({ from, input, pop, to: right[0], push: isEmpty(right[1]) ? "" : right[1].replace(/\s+/g, "") })
    }
  }
  if (transitions.length === 0) return { ok: false, error: "Escribe al menos una transición." }

  const accepting = acceptingText.split(/[\s,;{}]+/).filter(Boolean)
  const states = [startState]
  const add = (state: string) => {
    if (!states.includes(state)) states.push(state)
  }
  for (const transition of transitions) {
    add(transition.from)
    add(transition.to)
  }
  accepting.forEach(add)
  if (states.length > MAX_PDA_STATES) return { ok: false, error: `Demasiados estados (máximo ${MAX_PDA_STATES}).` }

  // Determinista: ninguna configuración tiene dos opciones (ni una con ε que compita con una que lee).
  let deterministic = true
  for (const [i, a] of transitions.entries()) {
    for (const b of transitions.slice(i + 1)) {
      if (a.from !== b.from) continue
      const stacksOverlap = a.pop === b.pop || a.pop == null || b.pop == null
      const inputsOverlap = a.input === b.input || a.input == null || b.input == null
      if (stacksOverlap && inputsOverlap) deterministic = false
    }
  }
  return { ok: true, value: { states, start: startState, accepting: [...new Set(accepting)], initialStack: bottom, transitions, deterministic } }
}

export type PdaConfig = { state: string; rest: string; stack: string }

export type PdaStep = {
  config: PdaConfig
  // Transición aplicada para llegar aquí (null en la configuración inicial).
  via: PdaTransition | null
}

export type PdaRun = {
  // «accepted»: hay un cómputo que acepta; «rejected»: se han explorado todos y ninguno acepta;
  // «limit»: se cortó por tamaño sin decidirlo.
  status: "accepted" | "rejected" | "limit"
  // El cómputo que acepta (el más corto) o, si no hay, el que más avanzó en la palabra.
  path: PdaStep[]
  explored: number
}

export const transitionText = (t: PdaTransition) => `${t.from}, ${t.input ?? "ε"}, ${t.pop ?? "ε"} → ${t.to}, ${t.push || "ε"}`

const key = (config: PdaConfig) => `${config.state}\u0000${config.rest.length}\u0000${config.stack}`

export function simulatePda(pda: Pda, word: string, mode: AcceptMode): PdaRun {
  const start: PdaConfig = { state: pda.start, rest: word, stack: pda.initialStack }
  const nodes: { config: PdaConfig; parent: number; via: PdaTransition | null }[] = [{ config: start, parent: -1, via: null }]
  const seen = new Set([key(start)])
  const accepts = (config: PdaConfig) => config.rest === "" && (mode === "final" ? pda.accepting.includes(config.state) : config.stack === "")
  const pathTo = (index: number): PdaStep[] => {
    const path: PdaStep[] = []
    for (let at = index; at >= 0; at = nodes[at].parent) path.unshift({ config: nodes[at].config, via: nodes[at].via })
    return path
  }

  let furthest = 0
  for (let cursor = 0; cursor < nodes.length; cursor++) {
    const { config } = nodes[cursor]
    if (accepts(config)) return { status: "accepted", path: pathTo(cursor), explored: nodes.length }
    if (config.rest.length < nodes[furthest].config.rest.length) furthest = cursor
    const next = Array.from(config.rest)[0]
    const top = Array.from(config.stack)[0]
    for (const t of pda.transitions) {
      if (t.from !== config.state) continue
      if (t.input != null && t.input !== next) continue
      if (t.pop != null && t.pop !== top) continue
      const stackAfter = (t.pop != null ? Array.from(config.stack).slice(1).join("") : config.stack)
      const stack = t.push + stackAfter
      if (stack.length > MAX_STACK) continue
      const target: PdaConfig = { state: t.to, rest: t.input != null ? Array.from(config.rest).slice(1).join("") : config.rest, stack }
      const id = key(target)
      if (seen.has(id)) continue
      seen.add(id)
      nodes.push({ config: target, parent: cursor, via: t })
      if (nodes.length > MAX_CONFIGURATIONS) return { status: "limit", path: pathTo(furthest), explored: nodes.length }
    }
  }
  return { status: "rejected", path: pathTo(furthest), explored: nodes.length }
}
