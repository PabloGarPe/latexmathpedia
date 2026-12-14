// Lógica proposicional: lectura de fórmulas, tablas de verdad, clasificación (tautología, contradicción o
// contingencia) y formas normales (FND y FNC) por tabla y por transformación algebraica. Puro y sin framework.

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export type Formula =
  | { type: "var"; name: string }
  | { type: "const"; value: boolean }
  | { type: "not"; arg: Formula }
  | { type: "and" | "or" | "implies" | "iff"; left: Formula; right: Formula }

export const MAX_VARIABLES = 8
const MAX_LENGTH = 500
const MAX_CLAUSES = 2000

type Token = { kind: "var"; name: string } | { kind: "const"; value: boolean } | { kind: "op"; op: "not" | "and" | "or" | "implies" | "iff" | "(" | ")" }

// Símbolos admitidos (el teclado no tiene ∧ ni →): ¬ ! ~ · ∧ & /\ · ∨ | \/ · → -> => · ↔ <-> <=> · ⊤ ⊥ 1 0.
const OPERATORS: [string, Extract<Token, { kind: "op" }>["op"]][] = [
  ["<->", "iff"],
  ["<=>", "iff"],
  ["↔", "iff"],
  ["->", "implies"],
  ["=>", "implies"],
  ["→", "implies"],
  ["⇒", "implies"],
  ["/\\", "and"],
  ["\\/", "or"],
  ["&&", "and"],
  ["||", "or"],
  ["∧", "and"],
  ["∨", "or"],
  ["&", "and"],
  ["|", "or"],
  ["¬", "not"],
  ["!", "not"],
  ["~", "not"],
  ["(", "("],
  [")", ")"],
]

function tokenize(text: string): Parsed<Token[]> {
  const tokens: Token[] = []
  let i = 0
  while (i < text.length) {
    const char = text[i]
    if (/\s/.test(char)) {
      i++
      continue
    }
    const operator = OPERATORS.find(([symbol]) => text.startsWith(symbol, i))
    if (operator) {
      tokens.push({ kind: "op", op: operator[1] })
      i += operator[0].length
      continue
    }
    if (char === "⊤" || char === "1") {
      tokens.push({ kind: "const", value: true })
      i++
      continue
    }
    if (char === "⊥" || char === "0") {
      tokens.push({ kind: "const", value: false })
      i++
      continue
    }
    const name = /^\p{L}[\d₀-₉]*/u.exec(text.slice(i))
    if (name) {
      tokens.push({ kind: "var", name: name[0] })
      i += name[0].length
      continue
    }
    return { ok: false, error: `No reconozco el símbolo «${char}».` }
  }
  return { ok: true, value: tokens }
}

// Precedencia: ¬ > ∧ > ∨ > → (asociativa por la derecha) > ↔.
export function parseFormula(text: string): Parsed<Formula> {
  if (text.trim() === "") return { ok: false, error: "Escribe una fórmula." }
  if (text.length > MAX_LENGTH) return { ok: false, error: `La fórmula es demasiado larga (máximo ${MAX_LENGTH} caracteres).` }
  const lexed = tokenize(text)
  if (!lexed.ok) return lexed
  const tokens = lexed.value
  let position = 0
  const fail = (message: string): never => {
    throw new Error(message)
  }
  const peek = () => tokens[position]
  const isOp = (token: Token | undefined, op: string) => token?.kind === "op" && token.op === op

  const parseIff = (): Formula => {
    let left = parseImplies()
    while (isOp(peek(), "iff")) {
      position++
      left = { type: "iff", left, right: parseImplies() }
    }
    return left
  }
  const parseImplies = (): Formula => {
    const left = parseOr()
    if (isOp(peek(), "implies")) {
      position++
      return { type: "implies", left, right: parseImplies() }
    }
    return left
  }
  const parseOr = (): Formula => {
    let left = parseAnd()
    while (isOp(peek(), "or")) {
      position++
      left = { type: "or", left, right: parseAnd() }
    }
    return left
  }
  const parseAnd = (): Formula => {
    let left = parseNot()
    while (isOp(peek(), "and")) {
      position++
      left = { type: "and", left, right: parseNot() }
    }
    return left
  }
  const parseNot = (): Formula => {
    if (isOp(peek(), "not")) {
      position++
      return { type: "not", arg: parseNot() }
    }
    return parseAtom()
  }
  const parseAtom = (): Formula => {
    const token = peek()
    if (!token) return fail("La fórmula termina antes de tiempo: falta un operando.")
    position++
    if (token.kind === "var") return { type: "var", name: token.name }
    if (token.kind === "const") return { type: "const", value: token.value }
    if (token.op === "(") {
      const inner = parseIff()
      if (!isOp(peek(), ")")) return fail("Falta cerrar un paréntesis.")
      position++
      return inner
    }
    return fail(token.op === ")" ? "Hay un paréntesis de cierre sin abrir." : "Falta un operando antes del operador.")
  }

  try {
    const formula = parseIff()
    if (position < tokens.length) {
      const extra = tokens[position]
      return { ok: false, error: isOp(extra, ")") ? "Hay un paréntesis de cierre sin abrir." : "Falta un operador entre dos operandos (por ejemplo p ∧ q)." }
    }
    return { ok: true, value: formula }
  } catch (error) {
    return { ok: false, error: (error as Error).message }
  }
}

export function variablesOf(formula: Formula, found = new Set<string>()): string[] {
  switch (formula.type) {
    case "var":
      found.add(formula.name)
      break
    case "const":
      break
    case "not":
      variablesOf(formula.arg, found)
      break
    default:
      variablesOf(formula.left, found)
      variablesOf(formula.right, found)
  }
  return [...found].sort((a, b) => a.localeCompare(b, "es"))
}

export function evaluate(formula: Formula, values: Record<string, boolean>): boolean {
  switch (formula.type) {
    case "var":
      return values[formula.name] ?? false
    case "const":
      return formula.value
    case "not":
      return !evaluate(formula.arg, values)
    default: {
      const a = evaluate(formula.left, values)
      const b = evaluate(formula.right, values)
      return formula.type === "and" ? a && b : formula.type === "or" ? a || b : formula.type === "implies" ? !a || b : a === b
    }
  }
}

const SYMBOLS = { and: "∧", or: "∨", implies: "→", iff: "↔" } as const
const TEX_SYMBOLS = { and: "\\land", or: "\\lor", implies: "\\to", iff: "\\leftrightarrow" } as const

const SUBSCRIPTS = "₀₁₂₃₄₅₆₇₈₉"
// p1 y p₁ salen como p_{1}.
function texVariable(name: string) {
  const [head, ...rest] = Array.from(name)
  if (rest.length === 0) return head
  return `${head}_{${rest.map((char) => (SUBSCRIPTS.includes(char) ? SUBSCRIPTS.indexOf(char) : char)).join("")}}`
}

// Con paréntesis siempre que se mezclan conectivas distintas (p ∧ q) ∨ r, aunque la precedencia los haría
// innecesarios: así se lee igual que se escribe en clase. ∧ y ∨ encadenadas no los llevan (son asociativas).
function render(formula: Formula, tex: boolean, parent?: Formula["type"]): string {
  switch (formula.type) {
    case "var":
      return tex ? texVariable(formula.name) : formula.name
    case "const":
      return tex ? (formula.value ? "\\top" : "\\bot") : formula.value ? "⊤" : "⊥"
    case "not":
      return `${tex ? "\\lnot " : "¬"}${render(formula.arg, tex, "not")}`
    default: {
      const symbol = tex ? TEX_SYMBOLS[formula.type] : SYMBOLS[formula.type]
      const body = `${render(formula.left, tex, formula.type)} ${symbol} ${render(formula.right, tex, formula.type)}`
      const chained = parent === formula.type && (parent === "and" || parent === "or")
      return parent && !chained ? `(${body})` : body
    }
  }
}

export const formulaText = (formula: Formula) => render(formula, false)
export const formulaTex = (formula: Formula) => render(formula, true)

// Subfórmulas que no son una variable ni una constante, de dentro afuera y sin repetir (las columnas de la tabla).
export function subformulas(formula: Formula): Formula[] {
  const found = new Map<string, Formula>()
  const visit = (node: Formula) => {
    if (node.type === "var" || node.type === "const") return
    if (node.type === "not") visit(node.arg)
    else {
      visit(node.left)
      visit(node.right)
    }
    const key = formulaText(node)
    if (!found.has(key)) found.set(key, node)
  }
  visit(formula)
  return [...found.values()]
}

// Valores de las variables en la fila `row`: la primera variable es el bit más significativo y la fila 0 es todo
// verdadero, como se escribe a mano (V…V arriba, F…F abajo).
export const rowAssignment = (variables: string[], row: number): Record<string, boolean> =>
  Object.fromEntries(variables.map((name, i) => [name, !((row >> (variables.length - 1 - i)) & 1)]))

export type TruthTable = {
  variables: string[]
  columns: Formula[]
  // rows[i].values[j] es el valor de columns[j]; el último es el de la fórmula entera.
  rows: { assignment: boolean[]; values: boolean[] }[]
}

export function truthTable(formula: Formula, variables = variablesOf(formula)): TruthTable {
  const columns = subformulas(formula)
  if (formula.type === "var" || formula.type === "const") columns.push(formula)
  const rows = Array.from({ length: 2 ** variables.length }, (_, row) => {
    const assignment = rowAssignment(variables, row)
    return { assignment: variables.map((name) => assignment[name]), values: columns.map((column) => evaluate(column, assignment)) }
  })
  return { variables, columns, rows }
}

export type Classification = "tautology" | "contradiction" | "contingency"

export function classify(results: boolean[]): Classification {
  if (results.every(Boolean)) return "tautology"
  if (results.every((value) => !value)) return "contradiction"
  return "contingency"
}

// Filas (desde 0, de arriba abajo) donde la fórmula vale 1 y 0.
export function trueRows(table: TruthTable): number[] {
  return table.rows.flatMap((row, index) => (row.values[row.values.length - 1] ? [index] : []))
}
export function falseRows(table: TruthTable): number[] {
  return table.rows.flatMap((row, index) => (row.values[row.values.length - 1] ? [] : [index]))
}

// ——— Literales, cláusulas y formas normales ———

export type Literal = { name: string; negated: boolean }
// Una cláusula (disyunción) o un término (conjunción): conjunto de literales sin repetir, ordenado.
export type Clause = Literal[]

export const literalText = (literal: Literal) => `${literal.negated ? "¬" : ""}${literal.name}`
const literalKey = (literal: Literal) => `${literal.negated ? "-" : "+"}${literal.name}`
export const clauseKey = (clause: Clause) => clause.map(literalKey).join(",")
const sortLiterals = (literals: Literal[]): Clause => {
  const unique = new Map(literals.map((literal) => [literalKey(literal), literal]))
  return [...unique.values()].sort((a, b) => a.name.localeCompare(b.name, "es") || Number(a.negated) - Number(b.negated))
}
export const isTautologicalClause = (clause: Clause) => clause.some((a) => clause.some((b) => a.name === b.name && a.negated !== b.negated))

// {p, ¬q, r}; la vacía es ☐.
export const clauseText = (clause: Clause) => (clause.length === 0 ? "☐" : `{${clause.map(literalText).join(", ")}}`)

// Elimina → y ↔ (p → q ≡ ¬p ∨ q; p ↔ q ≡ (¬p ∨ q) ∧ (¬q ∨ p)).
export function eliminateConditionals(formula: Formula): Formula {
  switch (formula.type) {
    case "var":
    case "const":
      return formula
    case "not":
      return { type: "not", arg: eliminateConditionals(formula.arg) }
    case "implies":
      return { type: "or", left: { type: "not", arg: eliminateConditionals(formula.left) }, right: eliminateConditionals(formula.right) }
    case "iff": {
      const a = eliminateConditionals(formula.left)
      const b = eliminateConditionals(formula.right)
      return {
        type: "and",
        left: { type: "or", left: { type: "not", arg: a }, right: b },
        right: { type: "or", left: { type: "not", arg: b }, right: a },
      }
    }
    default:
      return { type: formula.type, left: eliminateConditionals(formula.left), right: eliminateConditionals(formula.right) }
  }
}

// Forma normal negativa: solo ∧, ∨ y negaciones delante de variables (De Morgan y doble negación).
export function toNnf(formula: Formula, negate = false): Formula {
  const f = eliminateConditionals(formula)
  const go = (node: Formula, neg: boolean): Formula => {
    switch (node.type) {
      case "var":
        return neg ? { type: "not", arg: node } : node
      case "const":
        return { type: "const", value: neg ? !node.value : node.value }
      case "not":
        return go(node.arg, !neg)
      case "and":
      case "or": {
        const type = neg ? (node.type === "and" ? "or" : "and") : node.type
        return { type, left: go(node.left, neg), right: go(node.right, neg) }
      }
      default:
        return node
    }
  }
  return go(f, negate)
}

// Quita las cláusulas (o términos) que contienen a otra: {p, q} sobra si está {p} (absorción).
function absorb(sets: Clause[]): Clause[] {
  const unique = [...new Map(sets.map((set) => [clauseKey(set), set])).values()]
  return unique
    .filter((set) => !unique.some((other) => other !== set && other.length < set.length && other.every((literal) => set.some((l) => literalKey(l) === literalKey(literal)))))
    .sort((a, b) => a.length - b.length || (clauseKey(a) < clauseKey(b) ? -1 : clauseKey(a) > clauseKey(b) ? 1 : 0))
}

// FNC (`cnf`: conjunto de cláusulas) o FND (`dnf`: conjunto de términos) por distribución, con las tautologías (o
// contradicciones) y la absorción ya aplicadas. `null` si crece más de lo razonable.
export function normalForm(formula: Formula, kind: "cnf" | "dnf"): Clause[] | null {
  const outer = kind === "cnf" ? "and" : "or"
  const nnf = toNnf(formula)
  let overflow = false
  const go = (node: Formula): Clause[] => {
    if (overflow) return []
    switch (node.type) {
      case "const":
        // Elemento neutro del operador externo: la FNC de ⊤ no tiene cláusulas; la de ⊥ tiene la vacía.
        return node.value === (kind === "cnf") ? [] : [[]]
      case "var":
        return [[{ name: node.name, negated: false }]]
      case "not":
        return [[{ name: (node.arg as { name: string }).name, negated: true }]]
      default: {
        const left = go(node.left)
        const right = go(node.right)
        if (node.type === outer) return absorb([...left, ...right])
        const product: Clause[] = []
        for (const a of left) {
          for (const b of right) {
            const merged = sortLiterals([...a, ...b])
            if (!isTautologicalClause(merged)) product.push(merged)
          }
          if (product.length > MAX_CLAUSES * 10) overflow = true
        }
        return absorb(product)
      }
    }
  }
  const result = go(nnf)
  return overflow || result.length > MAX_CLAUSES ? null : result
}

// «(p ∨ ¬q) ∧ r» a partir de las cláusulas (CNF) o términos (FND).
export function normalFormText(sets: Clause[], kind: "cnf" | "dnf"): string {
  const inner = kind === "cnf" ? " ∨ " : " ∧ "
  const outer = kind === "cnf" ? " ∧ " : " ∨ "
  if (sets.length === 0) return kind === "cnf" ? "⊤" : "⊥"
  const parts = sets.map((set) => (set.length === 0 ? (kind === "cnf" ? "⊥" : "⊤") : set.map(literalText).join(inner)))
  return parts.map((part, i) => (sets.length > 1 && sets[i].length > 1 ? `(${part})` : part)).join(outer)
}

export function normalFormTex(sets: Clause[], kind: "cnf" | "dnf"): string {
  const inner = kind === "cnf" ? " \\lor " : " \\land "
  const outer = kind === "cnf" ? " \\land " : " \\lor "
  const lit = (l: Literal) => `${l.negated ? "\\lnot " : ""}${render({ type: "var", name: l.name }, true)}`
  if (sets.length === 0) return kind === "cnf" ? "\\top" : "\\bot"
  const parts = sets.map((set) => (set.length === 0 ? (kind === "cnf" ? "\\bot" : "\\top") : set.map(lit).join(inner)))
  return parts.map((part, i) => (sets.length > 1 && sets[i].length > 1 ? `(${part})` : part)).join(outer)
}

// Forma canónica desde la tabla: FND = ∨ de los mintérminos (filas con 1); FNC = ∧ de los maxtérminos (filas con 0).
export function canonicalForm(table: TruthTable, kind: "cnf" | "dnf"): Clause[] {
  const rows = kind === "dnf" ? trueRows(table) : falseRows(table)
  return rows.map((row) =>
    table.variables.map((name, i) => {
      const value = table.rows[row].assignment[i]
      // Mintérmino: la variable tal cual si vale 1 y negada si vale 0. Maxtérmino: al revés.
      return { name, negated: kind === "dnf" ? !value : value }
    }),
  )
}
