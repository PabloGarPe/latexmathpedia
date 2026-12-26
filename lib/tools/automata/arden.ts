// Regla de Arden: el lenguaje de cada estado de un autómata cumple un sistema de ecuaciones
//   X_i = Σ_j C_ij · X_j + K_i      (K_i = ε si i es de aceptación, más lo que sale de las transiciones ε)
// que se resuelve despejando un estado tras otro con X = R·X + S  ⇒  X = R*·S.
import type { Automaton } from "./fa.ts"
import { cat, EMPTY, EPS, regexText, star, sym, union, type Regex } from "./regex.ts"

export type Equation = {
  state: string
  // Coeficiente de cada incógnita X_j (j distinto de «state» o el mismo, que es el bucle).
  terms: { variable: string; coefficient: Regex }[]
  // Parte sin incógnitas.
  constant: Regex
}

export type ArdenStep = {
  // Estado que se despeja (null: el sistema de partida).
  solved: string | null
  // Regla aplicada: X = R·X + S ⇒ X = R*·S (solo si se despeja un estado).
  loop: Regex | null
  equations: Equation[]
}

export type ArdenSolution = { regex: Regex; steps: ArdenStep[]; order: string[] }

type System = Map<string, { coefficients: Map<string, Regex>; constant: Regex }>

function snapshot(system: System, order: string[]): Equation[] {
  return order
    .filter((state) => system.has(state))
    .map((state) => {
      const row = system.get(state)!
      return {
        state,
        terms: [...row.coefficients.entries()].filter(([, c]) => c.t !== "empty").map(([variable, coefficient]) => ({ variable, coefficient })),
        constant: row.constant,
      }
    })
}

// Texto de una ecuación: «X_p = a X_q + b X_p + ε».
export function equationText(equation: Equation): string {
  const parts = equation.terms.map(({ variable, coefficient }) => {
    const text = regexText(coefficient, 1)
    return coefficient.t === "eps" ? `X_${variable}` : `${text}·X_${variable}`
  })
  if (equation.constant.t !== "empty") parts.push(regexText(equation.constant))
  return `X_${equation.state} = ${parts.length === 0 ? "∅" : parts.join(" + ")}`
}

// Resuelve el sistema del autómata. Se despejan primero los estados alcanzables que no son el inicial, de atrás hacia delante;
// el último es el inicial y su ecuación X = R·X + S da el lenguaje.
export function ardenSolve(automaton: Automaton): ArdenSolution {
  const reachable = new Set<string>([automaton.start])
  for (let changed = true; changed; ) {
    changed = false
    for (const t of automaton.transitions) {
      if (reachable.has(t.from) && !reachable.has(t.to)) (reachable.add(t.to), (changed = true))
    }
  }
  const order = automaton.states.filter((state) => reachable.has(state))
  const system: System = new Map()
  for (const state of order) system.set(state, { coefficients: new Map(), constant: automaton.accepting.includes(state) ? EPS : EMPTY })
  for (const t of automaton.transitions) {
    if (!reachable.has(t.from)) continue
    const row = system.get(t.from)!
    row.coefficients.set(t.to, union(row.coefficients.get(t.to) ?? EMPTY, t.symbol == null ? EPS : sym(t.symbol)))
  }

  const steps: ArdenStep[] = [{ solved: null, loop: null, equations: snapshot(system, order) }]
  const toSolve = order.filter((state) => state !== automaton.start).reverse()
  for (const target of toSolve) {
    const row = system.get(target)!
    const loop = row.coefficients.get(target) ?? EMPTY
    const closure = star(loop)
    // X_t = R·X_t + (resto)  ⇒  X_t = R*·(resto)
    const rest = new Map<string, Regex>()
    for (const [variable, coefficient] of row.coefficients) if (variable !== target) rest.set(variable, cat(closure, coefficient))
    const constant = cat(closure, row.constant)
    system.delete(target)
    // Se sustituye X_t en las demás ecuaciones.
    for (const other of system.values()) {
      const factor = other.coefficients.get(target)
      if (factor == null || factor.t === "empty") {
        other.coefficients.delete(target)
        continue
      }
      other.coefficients.delete(target)
      for (const [variable, coefficient] of rest) other.coefficients.set(variable, union(other.coefficients.get(variable) ?? EMPTY, cat(factor, coefficient)))
      other.constant = union(other.constant, cat(factor, constant))
    }
    steps.push({ solved: target, loop, equations: snapshot(system, order) })
  }

  const last = system.get(automaton.start)!
  const loop = last.coefficients.get(automaton.start) ?? EMPTY
  const regex = cat(star(loop), last.constant)
  steps.push({ solved: automaton.start, loop, equations: [{ state: automaton.start, terms: [], constant: regex }] })
  return { regex, steps, order }
}
