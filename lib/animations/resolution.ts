import { applyTerm, clauseText, literalText, parseTerm, termEquals, termText, unify, type Clause, type Literal, type Subst, type Term } from "../tools/logic/predicate.ts"

// Cálculos de las animaciones de resolución y unificación (#687), con los ejemplos y la notación de los apuntes de
// Computabilidad: las variables empiezan por mayúscula.

// Los números pegados a una letra (X1, q0) van en subíndice; las constantes, no.
export const sub = (text: string) => text.replace(/([A-Za-z])(\d)/g, (_, letter: string, digit: string) => letter + "₀₁₂₃₄₅₆₇₈₉"[Number(digit)])

// --- Resolución proposicional ------------------------------------------------------------------------------------------------

// Una cláusula es una lista de literales, «p» o «¬p»; la vacía es ☐.
export type Clausula = string[]
export type Reasoning = { id: string; text: string; premises: string[]; conclusion: string; clauses: Clausula[]; negated: number }
export const REASONINGS: Reasoning[] = [
  { id: "cena", text: "La cena", premises: ["p → ¬q", "r → q"], conclusion: "¬(p ∧ r)", clauses: [["¬p", "¬q"], ["q", "¬r"], ["p"], ["r"]], negated: 2 },
  { id: "caminos", text: "Dos caminos", premises: ["p ∨ q", "p → r", "q → r"], conclusion: "r", clauses: [["p", "q"], ["¬p", "r"], ["¬q", "r"], ["¬r"]], negated: 3 },
  { id: "falacia", text: "Una trampa", premises: ["p → q", "q → r", "r"], conclusion: "p", clauses: [["¬p", "q"], ["¬q", "r"], ["r"], ["¬p"]], negated: 3 },
]
export const opposite = (literal: string) => (literal.startsWith("¬") ? literal.slice(1) : `¬${literal}`)
export const showClause = (clause: Clausula) => (clause.length ? clause.join(" ∨ ") : "☐")
const keyOf = (clause: Clausula) => [...clause].sort().join()
const order = (a: string, b: string) => a.replace("¬", "").localeCompare(b.replace("¬", ""))

// El literal por el que se pueden juntar; si hay dos, lo que sale es siempre verdadero y no sirve.
export function clash(a: Clausula, b: Clausula): string | null {
  const found = a.filter((literal) => b.includes(opposite(literal)))
  return found.length === 1 ? found[0] : null
}
export function resolvent(a: Clausula, b: Clausula): Clausula | null {
  const on = clash(a, b)
  return on === null ? null : [...new Set([...a.filter((literal) => literal !== on), ...b.filter((literal) => literal !== opposite(on))])].sort(order)
}
export type Pair = [number, number]
// Parejas que dan una cláusula que aún no estaba.
export function usefulPairs(clauses: Clausula[]): Pair[] {
  const known = new Set(clauses.map(keyOf))
  return clauses.flatMap((a, i) => clauses.slice(i + 1).flatMap((b, k): Pair[] => {
    const made = resolvent(a, b)
    return made && !known.has(keyOf(made)) ? [[i, i + 1 + k]] : []
  }))
}
// La siguiente pareja del camino más corto hasta ☐ que encuentra la búsqueda a lo ancho; si no lo hay, cualquiera útil.
export function hint(clauses: Clausula[]): Pair | null {
  const all = clauses.map((clause) => ({ clause, from: null as Pair | null }))
  const known = new Set(clauses.map(keyOf))
  for (let i = 1; i < all.length; i++)
    for (let j = 0; j < i; j++) {
      const made = resolvent(all[j].clause, all[i].clause)
      if (!made || known.has(keyOf(made))) continue
      known.add(keyOf(made))
      all.push({ clause: made, from: [j, i] })
      if (made.length) continue
      const needed = [all.length - 1]
      for (const index of needed) {
        const { from } = all[index]
        if (from && from.every((parent) => parent < clauses.length)) return from
        if (from) needed.push(...from)
      }
    }
  return usefulPairs(clauses)[0] ?? null
}
// Una interpretación que hace verdaderas todas las cláusulas, si existe.
export function modelOf(clauses: Clausula[]): Record<string, boolean> | null {
  const names = [...new Set(clauses.flat().map((literal) => literal.replace("¬", "")))].sort()
  for (let mask = 0; mask < 2 ** names.length; mask++) {
    const model = Object.fromEntries(names.map((name, i) => [name, Boolean(mask & (1 << i))]))
    if (clauses.every((clause) => clause.some((literal) => (literal.startsWith("¬") ? !model[literal.slice(1)] : model[literal])))) return model
  }
  return null
}

// --- Unificación ---------------------------------------------------------------------------------------------------------------

export const UNIFICATIONS = [
  { value: "apuntes", text: "Tres huecos", terms: ["p(X, a, f(g(Y)))", "p(f(Z), Z, f(U))"] },
  { value: "dos", text: "Un hueco cada una", terms: ["p(X, f(b), a)", "p(a, f(Y), a)"] },
  { value: "distintas", text: "Piezas distintas", terms: ["p(X, f(X))", "p(a, g(Y))"] },
  { value: "dentro", text: "Dentro de sí misma", terms: ["p(X, X)", "p(Y, f(Y))"] },
]
const read = (text: string): Term => {
  const parsed = parseTerm(text)
  if (!parsed.ok) throw new Error(parsed.error)
  return parsed.value
}
// Camino (número de argumento en cada nivel) hasta el primer sitio en que no coinciden.
export function clashPath(a: Term, b: Term): number[] | null {
  if (termEquals(a, b)) return null
  if (a.kind === "fn" && b.kind === "fn" && a.name === b.name && a.args.length === b.args.length)
    for (let i = 0; i < a.args.length; i++) {
      const inner = clashPath(a.args[i], b.args[i])
      if (inner) return [i, ...inner]
    }
  return []
}
export type UnifyFrame = { mu: Subst; path: number[] | null; title: string; note: string; tone: "moving" | "ok" | "bad" }
export function unifyFrames(texts: string[]): { terms: Term[]; frames: UnifyFrame[] } {
  const terms = texts.map(read)
  const result = unify(terms)
  const frames = result.steps.map(({ mu, instances, disagreement, chosen }): UnifyFrame => {
    const path = clashPath(instances[0], instances[1])
    if (!disagreement) return { mu, path, title: "Las dos son la misma pieza", note: `Lo que se ha metido en cada hueco es el unificador más general: {${mu.map(([name, term]) => `${sub(name)} / ${sub(termText(term))}`).join(", ")}}.`, tone: "ok" }
    if (chosen) return { mu, path, title: `Encaja ${sub(termText(chosen[1]))} en el hueco ${sub(chosen[0])}`, note: `Es el primer sitio en que no coinciden, y uno de los dos lados es un hueco. Se rellena en todas partes a la vez.`, tone: "moving" }
    const hole = disagreement.find((term) => term.kind === "var")
    const other = disagreement.find((term) => term.kind === "fn")
    return hole
      ? { mu, path, title: `✗ ${termText(hole)} tendría que contener a ${termText(hole)}`, note: `Para rellenar ${termText(hole)} con ${termText(other!)} haría falta una pieza que se contiene a sí misma. No se puede.`, tone: "bad" }
      : { mu, path, title: `✗ ${termText(disagreement[0])} y ${termText(disagreement[1])} no son huecos`, note: "Las dos son piezas ya hechas, y son distintas. No hay nada que rellenar.", tone: "bad" }
  })
  return { terms, frames }
}

// --- Resolución con predicados -------------------------------------------------------------------------------------------------

const literal = (text: string): Literal => {
  const neg = text.startsWith("¬")
  const term = read(neg ? text.slice(1) : text)
  return term.kind === "fn" ? { neg, name: term.name, args: term.args } : { neg, name: term.name, args: [] }
}
export const PREDICATE_START = "¬r(f(X1))"
export const PREDICATE_SIDES = ["r(X) ∨ ¬q(X)", "q(X2) ∨ ¬p(X2)", "p(f(a))"]
export type PredicateStep = { left: string; right: string; mu: string; result: string }
// Cada cláusula de la izquierda se junta por su primer literal con lo que llevamos.
export function predicateSteps(): PredicateStep[] {
  let current: Clause = [literal(PREDICATE_START)]
  return PREDICATE_SIDES.map((text) => {
    const [head, ...rest] = text.split(" ∨ ").map(literal)
    const [target, ...others] = current
    const result = unify([{ kind: "fn", name: head.name, args: head.args }, { kind: "fn", name: target.name, args: target.args }])
    if (!result.ok || head.neg === target.neg) throw new Error(`No se pueden juntar ${literalText(head)} y ${literalText(target)}`)
    const right = clauseText(current)
    current = [...rest, ...others].map((item) => ({ ...item, args: item.args.map((term) => applyTerm(term, result.mgu)) }))
    return { left: text, right, mu: `{${result.mgu.map(([name, term]) => `${name} / ${termText(term)}`).join(", ")}}`, result: clauseText(current) }
  })
}
