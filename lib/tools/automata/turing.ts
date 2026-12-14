// Máquina de Turing determinista de una cinta (infinita por los dos lados): lectura de la tabla de
// transiciones y simulación paso a paso con límite de pasos. Puro y sin framework.
import type { Parsed } from "./fa.ts"

export type Move = "L" | "R" | "S"

export type TmTransition = { from: string; read: string; to: string; write: string; move: Move }

export type Tm = {
  states: string[]
  start: string
  accepting: string[]
  blank: string
  transitions: TmTransition[]
}

export const MAX_TM_STATES = 60
export const MAX_STEPS = 5000
const MAX_LINES = 400

const MOVES: Record<string, Move> = { l: "L", i: "L", "←": "L", r: "R", d: "R", "→": "R", s: "S", n: "S", "-": "S", "↓": "S" }

// Cada línea: `estado, leído -> nuevo, escrito, movimiento` (L o I: izquierda; R o D: derecha; S o N: quieta).
// El blanco es `_`. Las líneas en blanco y las que empiezan por # se ignoran.
export function parseTm(text: string, start: string, acceptingText: string, blank = "_"): Parsed<Tm> {
  const startState = start.trim()
  if (!startState) return { ok: false, error: "Indica el estado inicial." }
  if (/[\s,]/.test(startState)) return { ok: false, error: "El estado inicial es uno solo (sin espacios ni comas)." }
  const blankSymbol = blank.trim() || "_"
  if (Array.from(blankSymbol).length !== 1) return { ok: false, error: "El blanco es un solo carácter." }
  const symbol = (raw: string) => (raw === "_" || raw === "␣" || raw === "□" ? blankSymbol : raw)

  const transitions: TmTransition[] = []
  const lines = text.split(/\r?\n/)
  if (lines.length > MAX_LINES) return { ok: false, error: `Demasiadas líneas (máximo ${MAX_LINES}).` }
  const seen = new Map<string, number>()
  for (const [index, raw] of lines.entries()) {
    const line = raw.trim()
    if (!line || line.startsWith("#")) continue
    const where = `Línea ${index + 1}`
    const parts = line.split(/->|→|=>/)
    if (parts.length !== 2) return { ok: false, error: `${where}: usa el formato «estado, leído -> nuevo, escrito, movimiento».` }
    const left = parts[0].split(",").map((piece) => piece.trim())
    const right = parts[1].split(",").map((piece) => piece.trim())
    if (left.length !== 2 || left.some((piece) => piece === "")) return { ok: false, error: `${where}: a la izquierda de «->» van el estado y el símbolo leído.` }
    if (right.length !== 3 || right.some((piece) => piece === "")) return { ok: false, error: `${where}: a la derecha de «->» van el estado nuevo, el símbolo que se escribe y el movimiento (L, R o S).` }
    const read = symbol(left[1])
    const write = symbol(right[1])
    if (Array.from(read).length !== 1 || Array.from(write).length !== 1) return { ok: false, error: `${where}: los símbolos de la cinta son de un solo carácter.` }
    const move = MOVES[right[2].toLowerCase()]
    if (!move) return { ok: false, error: `${where}: el movimiento «${right[2]}» no vale; usa L (izquierda), R (derecha) o S (quieta).` }
    const id = `${left[0]}\u0000${read}`
    if (seen.has(id)) return { ok: false, error: `Línea ${index + 1}: ya hay una transición para (${left[0]}, ${read}) en la línea ${seen.get(id)}; la máquina tiene que ser determinista.` }
    seen.set(id, index + 1)
    transitions.push({ from: left[0], read, to: right[0], write, move })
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
  if (states.length > MAX_TM_STATES) return { ok: false, error: `Demasiados estados (máximo ${MAX_TM_STATES}).` }
  return { ok: true, value: { states, start: startState, accepting: [...new Set(accepting)], blank: blankSymbol, transitions } }
}

export type TmConfig = {
  state: string
  // Cinta de la primera a la última casilla no blanca (o donde está la cabeza) y posición de la cabeza en ella.
  tape: string[]
  head: number
}

export type TmStep = { config: TmConfig; via: TmTransition | null }

export type TmRun = {
  // «accepted»: para en un estado de aceptación; «rejected»: para en otro estado (sin transición aplicable);
  // «limit»: no ha parado en `maxSteps` pasos.
  status: "accepted" | "rejected" | "limit"
  steps: TmStep[]
}

export const tmTransitionText = (t: TmTransition) => `${t.from}, ${t.read} → ${t.to}, ${t.write}, ${t.move}`

export function simulateTm(tm: Tm, input: string, maxSteps = 1000): TmRun {
  const cells = Array.from(input).length > 0 ? Array.from(input) : [tm.blank]
  let tape = [...cells]
  let head = 0
  let state = tm.start
  const snapshot = (): TmConfig => {
    // Se recorta por los dos lados lo que sea blanco y no esté bajo la cabeza.
    let from = 0
    let to = tape.length - 1
    while (from < head && tape[from] === tm.blank) from++
    while (to > head && tape[to] === tm.blank) to--
    return { state, tape: tape.slice(from, to + 1), head: head - from }
  }
  const steps: TmStep[] = [{ config: snapshot(), via: null }]
  for (let count = 0; ; count++) {
    if (tm.accepting.includes(state)) return { status: "accepted", steps }
    const t = tm.transitions.find((candidate) => candidate.from === state && candidate.read === tape[head])
    if (!t) return { status: "rejected", steps }
    if (count >= maxSteps) return { status: "limit", steps }
    tape[head] = t.write
    state = t.to
    if (t.move === "R") {
      head++
      if (head === tape.length) tape.push(tm.blank)
    } else if (t.move === "L") {
      if (head === 0) tape = [tm.blank, ...tape]
      else head--
    }
    steps.push({ config: snapshot(), via: t })
  }
}

// Contenido de la cinta al final, sin blancos por los lados.
export function tapeContent(config: TmConfig, blank: string): string {
  return config.tape.join("").replace(new RegExp(`^${escape(blank)}+|${escape(blank)}+$`, "g"), "")
}
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
