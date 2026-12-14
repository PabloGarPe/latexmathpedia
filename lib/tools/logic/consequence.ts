// Consecuencia lógica Γ ⊨ φ, por tablas de verdad y por resolución (forma clausal y refutación).
import {
  clauseKey,
  clauseText,
  evaluate,
  formulaText,
  isTautologicalClause,
  normalForm,
  rowAssignment,
  variablesOf,
  type Clause,
  type Formula,
  type Parsed,
} from "./propositional.ts"

export const MAX_PREMISES = 12
export const MAX_CONSEQUENCE_VARIABLES = 10
const MAX_RESOLUTION_CLAUSES = 4000

export type ConsequenceTable = {
  variables: string[]
  // Una fila por valuación (de arriba abajo, empezando por todo verdadero).
  rows: { assignment: boolean[]; premises: boolean[]; conclusion: boolean; allPremises: boolean }[]
  // Valuaciones que hacen verdaderas todas las premisas (los modelos de Γ).
  models: number[]
  // Modelos de Γ que hacen falsa la conclusión: si no hay ninguno, Γ ⊨ φ.
  counterexamples: number[]
  holds: boolean
}

export function consequenceByTable(premises: Formula[], conclusion: Formula): Parsed<ConsequenceTable> {
  const variables = [...new Set([...premises, conclusion].flatMap((formula) => variablesOf(formula)))].sort((a, b) => a.localeCompare(b, "es"))
  if (variables.length > MAX_CONSEQUENCE_VARIABLES) {
    return { ok: false, error: `Hay ${variables.length} variables: la tabla llevaría ${2 ** variables.length} filas (máximo ${MAX_CONSEQUENCE_VARIABLES} variables). Usa la resolución.` }
  }
  const rows = Array.from({ length: 2 ** variables.length }, (_, row) => {
    const values = rowAssignment(variables, row)
    const premiseValues = premises.map((premise) => evaluate(premise, values))
    return { assignment: variables.map((name) => values[name]), premises: premiseValues, conclusion: evaluate(conclusion, values), allPremises: premiseValues.every(Boolean) }
  })
  const models = rows.flatMap((row, index) => (row.allPremises ? [index] : []))
  const counterexamples = models.filter((index) => !rows[index].conclusion)
  return { ok: true, value: { variables, rows, models, counterexamples, holds: counterexamples.length === 0 } }
}

export type ResolutionClause = {
  id: number
  clause: Clause
  // Origen: una premisa (índice desde 1), la negación de la conclusión o un resolvente de dos cláusulas.
  origin: { kind: "premise"; index: number } | { kind: "negated-conclusion" } | { kind: "resolvent"; from: [number, number]; on: string }
}

export type Refutation = {
  // Cláusulas de la forma clausal de Γ ∪ {¬φ}, numeradas desde 1.
  initial: ResolutionClause[]
  // La refutación (si se llegó a ☐): las cláusulas necesarias, en orden, con su numeración propia.
  proof: ResolutionClause[] | null
  // true: se llegó a la cláusula vacía, Γ ∪ {¬φ} es insatisfacible y Γ ⊨ φ.
  // false: se saturó sin la vacía (Γ ⊭ φ). null: se cortó por tamaño.
  entails: boolean | null
  generated: number
}

export function clausalForm(formula: Formula): Clause[] | null {
  return normalForm(formula, "cnf")
}

// Resolvente de dos cláusulas por la variable `name` (una la lleva positiva y la otra negada).
function resolve(a: Clause, b: Clause, name: string): Clause {
  const merged = [...a.filter((l) => l.name !== name), ...b.filter((l) => l.name !== name)]
  const unique = new Map(merged.map((l) => [`${l.negated}${l.name}`, l]))
  return [...unique.values()].sort((x, y) => x.name.localeCompare(y.name, "es") || Number(x.negated) - Number(y.negated))
}

const subsumes = (small: Clause, big: Clause) => small.length <= big.length && small.every((l) => big.some((m) => m.name === l.name && m.negated === l.negated))

export function refute(premises: Formula[], conclusion: Formula): Parsed<Refutation> {
  const initial: ResolutionClause[] = []
  const known = new Set<string>()
  const add = (clauses: Clause[], origin: (clauseIndex: number) => ResolutionClause["origin"]) => {
    for (const clause of clauses) {
      const key = clauseKey(clause)
      if (known.has(key)) continue
      known.add(key)
      initial.push({ id: initial.length + 1, clause, origin: origin(initial.length) })
    }
  }
  for (const [index, premise] of premises.entries()) {
    const clauses = clausalForm(premise)
    if (!clauses) return { ok: false, error: `La premisa ${index + 1} da demasiadas cláusulas al pasarla a forma clausal.` }
    add(clauses, () => ({ kind: "premise", index: index + 1 }))
  }
  const negated = clausalForm({ type: "not", arg: conclusion })
  if (!negated) return { ok: false, error: "La negación de la conclusión da demasiadas cláusulas al pasarla a forma clausal." }
  add(negated, () => ({ kind: "negated-conclusion" }))

  const all: ResolutionClause[] = [...initial]
  const empty = all.find((entry) => entry.clause.length === 0)
  let emptyClause: ResolutionClause | undefined = empty
  let truncated = false

  // Saturación por niveles: cada cláusula nueva se resuelve con todas las anteriores.
  for (let i = 1; i < all.length && !emptyClause; i++) {
    for (let j = 0; j < i && !emptyClause; j++) {
      const a = all[j].clause
      const b = all[i].clause
      for (const literal of a) {
        if (!b.some((other) => other.name === literal.name && other.negated !== literal.negated)) continue
        const resolvent = resolve(a, b, literal.name)
        if (isTautologicalClause(resolvent)) continue
        const key = clauseKey(resolvent)
        if (known.has(key)) continue
        // Subsunción hacia delante: si ya hay una cláusula más corta contenida en ella, no aporta nada.
        if (all.some((entry) => subsumes(entry.clause, resolvent))) continue
        known.add(key)
        const entry: ResolutionClause = { id: all.length + 1, clause: resolvent, origin: { kind: "resolvent", from: [all[j].id, all[i].id], on: literal.name } }
        all.push(entry)
        if (resolvent.length === 0) {
          emptyClause = entry
          break
        }
        if (all.length > MAX_RESOLUTION_CLAUSES) {
          truncated = true
          break
        }
      }
      if (truncated) break
    }
    if (truncated) break
  }

  const generated = all.length - initial.length
  if (!emptyClause) return { ok: true, value: { initial, proof: null, entails: truncated ? null : false, generated } }

  // Solo las cláusulas de las que depende ☐, con la numeración original (los saltos se ven: es una refutación).
  const needed = new Set<number>()
  const stack = [emptyClause.id]
  while (stack.length) {
    const id = stack.pop() as number
    if (needed.has(id)) continue
    needed.add(id)
    const origin = all[id - 1].origin
    if (origin.kind === "resolvent") stack.push(...origin.from)
  }
  const proof = all.filter((entry) => needed.has(entry.id))
  return { ok: true, value: { initial, proof, entails: true, generated } }
}

export function originText(entry: ResolutionClause): string {
  switch (entry.origin.kind) {
    case "premise":
      return `premisa ${entry.origin.index}`
    case "negated-conclusion":
      return "¬ conclusión"
    case "resolvent":
      return `resolvente de ${entry.origin.from[0]} y ${entry.origin.from[1]} por ${entry.origin.on}`
  }
}

export const refutationLine = (entry: ResolutionClause) => `${entry.id}. ${clauseText(entry.clause)}  (${originText(entry)})`
export { formulaText }
