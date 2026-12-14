// Expresiones regulares: lectura, paso a AFND-ε por el método de Thompson y paso de un autómata a expresión
// regular por eliminación de estados. Puro y sin framework.
import type { Automaton, Parsed, Transition } from "./fa.ts"

export type Regex =
  | { t: "empty" }
  | { t: "eps" }
  | { t: "sym"; c: string }
  | { t: "union"; a: Regex; b: Regex }
  | { t: "cat"; a: Regex; b: Regex }
  | { t: "star"; a: Regex }

const MAX_REGEX_LENGTH = 300

// Constructores que simplifican como se hace a mano: ∅ absorbe en la concatenación, ε es neutro, R + R = R…
export const EMPTY: Regex = { t: "empty" }
export const EPS: Regex = { t: "eps" }
export const sym = (c: string): Regex => ({ t: "sym", c })

export function regexKey(r: Regex): string {
  switch (r.t) {
    case "empty":
      return "∅"
    case "eps":
      return "ε"
    case "sym":
      return r.c
    case "union":
      return `(${regexKey(r.a)}+${regexKey(r.b)})`
    case "cat":
      return `(${regexKey(r.a)}${regexKey(r.b)})`
    case "star":
      return `${regexKey(r.a)}*`
  }
}

export function union(a: Regex, b: Regex): Regex {
  if (a.t === "empty") return b
  if (b.t === "empty") return a
  if (regexKey(a) === regexKey(b)) return a
  return { t: "union", a, b }
}
export function cat(a: Regex, b: Regex): Regex {
  if (a.t === "empty" || b.t === "empty") return EMPTY
  if (a.t === "eps") return b
  if (b.t === "eps") return a
  return { t: "cat", a, b }
}
export function star(a: Regex): Regex {
  if (a.t === "empty" || a.t === "eps") return EPS
  if (a.t === "star") return a
  // (ε + R)* = R*
  if (a.t === "union" && a.a.t === "eps") return star(a.b)
  if (a.t === "union" && a.b.t === "eps") return star(a.a)
  return { t: "star", a }
}

const PREC = { union: 1, cat: 2, star: 3, sym: 4, eps: 4, empty: 4 } as const

// «a(b+c)*»: con los paréntesis justos. La unión se escribe +, como en los apuntes.
export function regexText(r: Regex, parent = 0): string {
  let body: string
  switch (r.t) {
    case "empty":
      return "∅"
    case "eps":
      return "ε"
    case "sym":
      return r.c
    case "union":
      body = `${regexText(r.a, PREC.union)}+${regexText(r.b, PREC.union)}`
      break
    case "cat":
      body = `${regexText(r.a, PREC.cat)}${regexText(r.b, PREC.cat)}`
      break
    case "star":
      body = `${regexText(r.a, PREC.star)}*`
      break
  }
  return PREC[r.t] < parent ? `(${body})` : body
}

// Letras que usa la expresión.
export function regexSymbols(r: Regex, found = new Set<string>()): string[] {
  if (r.t === "sym") found.add(r.c)
  else if (r.t === "union" || r.t === "cat") {
    regexSymbols(r.a, found)
    regexSymbols(r.b, found)
  } else if (r.t === "star") regexSymbols(r.a, found)
  return [...found].sort()
}

// Lectura: `+` o `|` unen, el producto es la yuxtaposición y `*` y `?` van detrás. ε (o λ) es la
// palabra vacía y ∅ el lenguaje vacío; cualquier otro carácter es un símbolo.
export function parseRegex(text: string): Parsed<Regex> {
  const source = text.replace(/\s+/g, "")
  if (source === "") return { ok: false, error: "Escribe una expresión regular." }
  if (source.length > MAX_REGEX_LENGTH) return { ok: false, error: `La expresión es demasiado larga (máximo ${MAX_REGEX_LENGTH} caracteres).` }
  const chars = Array.from(source)
  let position = 0
  const fail = (message: string): never => {
    throw new Error(message)
  }
  const parseUnion = (): Regex => {
    let left = parseCat()
    while (chars[position] === "+" || chars[position] === "|") {
      position++
      left = union(left, parseCat())
    }
    return left
  }
  const startsAtom = (c: string | undefined) => c != null && c !== ")" && c !== "+" && c !== "|" && c !== "*" && c !== "?"
  const parseCat = (): Regex => {
    if (!startsAtom(chars[position])) return fail(position >= chars.length ? "La expresión termina antes de tiempo: falta un operando." : `Falta un operando antes de «${chars[position]}».`)
    let left = parseRepeat()
    while (startsAtom(chars[position])) left = cat(left, parseRepeat())
    return left
  }
  const parseRepeat = (): Regex => {
    let node = parseAtom()
    while (chars[position] === "*" || chars[position] === "?") {
      node = chars[position] === "*" ? star(node) : union(EPS, node)
      position++
    }
    return node
  }
  const parseAtom = (): Regex => {
    const c = chars[position++]
    if (c === "(") {
      const inner = parseUnion()
      if (chars[position] !== ")") return fail("Falta cerrar un paréntesis.")
      position++
      return inner
    }
    if (c === "ε" || c === "λ") return EPS
    if (c === "∅" || c === "Ø") return EMPTY
    return sym(c)
  }
  try {
    const result = parseUnion()
    if (position < chars.length) return { ok: false, error: chars[position] === ")" ? "Hay un paréntesis de cierre sin abrir." : `No esperaba «${chars[position]}» aquí.` }
    return { ok: true, value: result }
  } catch (error) {
    return { ok: false, error: (error as Error).message }
  }
}

// Método de Thompson: cada operador construye un trozo con un solo estado inicial y uno final, y solo se añaden
// transiciones ε entre ellos. Los estados se renombran q0, q1… en orden de anchura desde el inicial.
export function thompson(regex: Regex): Automaton {
  let counter = 0
  const fresh = () => counter++
  const transitions: { from: number; symbol: string | null; to: number }[] = []
  const build = (r: Regex): [number, number] => {
    const start = fresh()
    const end = fresh()
    switch (r.t) {
      case "empty":
        break
      case "eps":
        transitions.push({ from: start, symbol: null, to: end })
        break
      case "sym":
        transitions.push({ from: start, symbol: r.c, to: end })
        break
      case "union": {
        const [a1, a2] = build(r.a)
        const [b1, b2] = build(r.b)
        transitions.push({ from: start, symbol: null, to: a1 }, { from: start, symbol: null, to: b1 }, { from: a2, symbol: null, to: end }, { from: b2, symbol: null, to: end })
        break
      }
      case "cat": {
        const [a1, a2] = build(r.a)
        const [b1, b2] = build(r.b)
        transitions.push({ from: start, symbol: null, to: a1 }, { from: a2, symbol: null, to: b1 }, { from: b2, symbol: null, to: end })
        break
      }
      case "star": {
        const [a1, a2] = build(r.a)
        transitions.push({ from: start, symbol: null, to: a1 }, { from: a2, symbol: null, to: a1 }, { from: a2, symbol: null, to: end }, { from: start, symbol: null, to: end })
        break
      }
    }
    return [start, end]
  }
  const [start, end] = build(regex)

  // Renombrado por anchura (los estados sueltos, al final).
  const order: number[] = [start]
  for (let cursor = 0; cursor < order.length; cursor++) {
    for (const t of transitions) if (t.from === order[cursor] && !order.includes(t.to)) order.push(t.to)
  }
  for (let i = 0; i < counter; i++) if (!order.includes(i)) order.push(i)
  const name = (id: number) => `q${order.indexOf(id)}`
  const named: Transition[] = transitions
    .map((t) => ({ from: name(t.from), symbol: t.symbol, to: name(t.to) }))
    .sort((a, b) => Number(a.from.slice(1)) - Number(b.from.slice(1)) || Number(a.to.slice(1)) - Number(b.to.slice(1)))
  return {
    states: order.map((id) => name(id)),
    alphabet: regexSymbols(regex),
    start: name(start),
    accepting: [name(end)],
    transitions: named,
    hasEpsilon: named.some((t) => t.symbol == null),
    deterministic: false,
  }
}

export type EliminationStep = {
  // Estado que se elimina (null: el estado de partida con los nuevos inicial y final).
  removed: string | null
  // Aristas que quedan, con su expresión.
  edges: { from: string; to: string; label: Regex }[]
}

export type StateElimination = { regex: Regex; steps: EliminationStep[] }

export const NEW_START = "ini"
export const NEW_FINAL = "fin"

// Eliminación de estados: se añaden un inicial y un final nuevos unidos con ε, y se quitan los estados uno a uno
// sustituyendo cada camino p → s → q por una arista p → q con R(p,s)·R(s,s)*·R(s,q) (unida a la que ya hubiera).
// Se empiezan quitando los estados que menos aristas nuevas crean. Sirve para AFD, AFND y AFND-ε.
export function stateElimination(automaton: Automaton): StateElimination {
  // Estados útiles: alcanzables desde el inicial y desde los que se llega a uno de aceptación.
  const forward = new Set<string>([automaton.start])
  const backward = new Set<string>(automaton.accepting)
  for (let changed = true; changed; ) {
    changed = false
    for (const t of automaton.transitions) {
      if (forward.has(t.from) && !forward.has(t.to)) (forward.add(t.to), (changed = true))
      if (backward.has(t.to) && !backward.has(t.from)) (backward.add(t.from), (changed = true))
    }
  }
  const useful = automaton.states.filter((state) => forward.has(state) && backward.has(state))

  const labels = new Map<string, Regex>()
  const key = (from: string, to: string) => `${from}\u0000${to}`
  const put = (from: string, to: string, label: Regex) => labels.set(key(from, to), union(labels.get(key(from, to)) ?? EMPTY, label))
  for (const t of automaton.transitions) {
    if (useful.includes(t.from) && useful.includes(t.to)) put(t.from, t.to, t.symbol == null ? EPS : sym(t.symbol))
  }
  put(NEW_START, automaton.start, EPS)
  for (const state of automaton.accepting) if (useful.includes(state)) put(state, NEW_FINAL, EPS)
  if (!useful.includes(automaton.start)) return { regex: EMPTY, steps: [] }

  const snapshot = (removed: string | null): EliminationStep => ({
    removed,
    edges: [...labels.entries()].flatMap(([k, label]) => {
      const [from, to] = k.split("\u0000")
      return label.t === "empty" ? [] : [{ from, to, label }]
    }),
  })
  const steps: EliminationStep[] = [snapshot(null)]

  const remaining = [...useful]
  while (remaining.length > 0) {
    // El estado que menos caminos crea: (entradas · salidas), sin contar el bucle.
    const cost = (state: string) => {
      const ins = [...labels.keys()].filter((k) => k.endsWith(`\u0000${state}`) && !k.startsWith(`${state}\u0000`)).length
      const outs = [...labels.keys()].filter((k) => k.startsWith(`${state}\u0000`) && !k.endsWith(`\u0000${state}`)).length
      return ins * outs
    }
    const next = remaining.reduce((best, state) => (cost(state) < cost(best) ? state : best))
    remaining.splice(remaining.indexOf(next), 1)

    const loop = labels.get(key(next, next)) ?? EMPTY
    const ins = [...labels.entries()].filter(([k]) => k.endsWith(`\u0000${next}`) && !k.startsWith(`${next}\u0000`))
    const outs = [...labels.entries()].filter(([k]) => k.startsWith(`${next}\u0000`) && !k.endsWith(`\u0000${next}`))
    for (const [inKey, inLabel] of ins) {
      for (const [outKey, outLabel] of outs) {
        const from = inKey.split("\u0000")[0]
        const to = outKey.split("\u0000")[1]
        put(from, to, cat(cat(inLabel, star(loop)), outLabel))
      }
    }
    for (const k of [...labels.keys()]) if (k.startsWith(`${next}\u0000`) || k.endsWith(`\u0000${next}`)) labels.delete(k)
    steps.push(snapshot(next))
  }
  return { regex: labels.get(key(NEW_START, NEW_FINAL)) ?? EMPTY, steps }
}
