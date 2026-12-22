// Lógica de predicados: términos, sustituciones y unificación (umg con la traza del algoritmo de los apuntes),
// forma normal de Skolem y forma clausal, y resolución general. Puro y sin framework.

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export type Term = { kind: "var"; name: string } | { kind: "fn"; name: string; args: Term[] }
export type Subst = [string, Term][]

export type Formula =
  | { t: "atom"; name: string; args: Term[] }
  | { t: "not"; arg: Formula }
  | { t: "and" | "or" | "imp" | "iff"; l: Formula; r: Formula }
  | { t: "all" | "ex"; v: string; body: Formula }

const MAX_LENGTH = 800

// ───────────── Lectura ─────────────

type Token = { k: "id"; text: string } | { k: "sym"; text: string }

const SYMBOLS: [string, string][] = [
  ["<->", "iff"],
  ["<=>", "iff"],
  ["↔", "iff"],
  ["->", "imp"],
  ["=>", "imp"],
  ["→", "imp"],
  ["⇒", "imp"],
  ["/\\", "and"],
  ["\\/", "or"],
  ["∧", "and"],
  ["∨", "or"],
  ["&", "and"],
  ["|", "or"],
  ["¬", "not"],
  ["!", "not"],
  ["~", "not"],
  ["∀", "all"],
  ["∃", "ex"],
  ["(", "("],
  [")", ")"],
  [",", ","],
  [".", "."],
  ["{", "{"],
  ["}", "}"],
  ["/", "/"],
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
    const symbol = SYMBOLS.find(([s]) => text.startsWith(s, i))
    if (symbol) {
      tokens.push({ k: "sym", text: symbol[1] })
      i += symbol[0].length
      continue
    }
    const word = /^[\p{L}\p{N}_][\p{L}\p{N}_']*/u.exec(text.slice(i))
    if (word) {
      const lower = word[0].toLowerCase()
      if (lower === "forall") tokens.push({ k: "sym", text: "all" })
      else if (lower === "exists") tokens.push({ k: "sym", text: "ex" })
      else tokens.push({ k: "id", text: word[0] })
      i += word[0].length
      continue
    }
    return { ok: false, error: `No reconozco el símbolo «${char}».` }
  }
  return { ok: true, value: tokens }
}

export const isVariableName = (name: string) => /^[\p{Lu}_]/u.test(name)

class Reader {
  pos = 0
  tokens: Token[]
  constructor(tokens: Token[]) {
    this.tokens = tokens
  }
  peek = () => this.tokens[this.pos]
  atEnd = () => this.pos >= this.tokens.length
  isSym(text: string) {
    const token = this.peek()
    return token?.k === "sym" && token.text === text
  }
  eat(text: string) {
    if (this.isSym(text)) {
      this.pos++
      return true
    }
    return false
  }
}

class ParseError extends Error {}

function readTerm(reader: Reader): Term {
  const token = reader.peek()
  if (!token || token.k !== "id") throw new ParseError("Esperaba un término (una variable, una constante o f(…)).")
  reader.pos++
  if (isVariableName(token.text)) {
    if (reader.isSym("(")) throw new ParseError(`«${token.text}» empieza por mayúscula, así que es una variable y no puede llevar argumentos.`)
    return { kind: "var", name: token.text }
  }
  const args: Term[] = []
  if (reader.eat("(")) {
    if (reader.eat(")")) throw new ParseError(`«${token.text}()» no lleva argumentos: escribe «${token.text}».`)
    do args.push(readTerm(reader))
    while (reader.eat(","))
    if (!reader.eat(")")) throw new ParseError("Falta cerrar un paréntesis.")
  }
  return { kind: "fn", name: token.text, args }
}

function readUnary(reader: Reader): Formula {
  if (reader.eat("not")) return { t: "not", arg: readUnary(reader) }
  const quantifier = reader.isSym("all") ? "all" : reader.isSym("ex") ? "ex" : null
  if (quantifier) {
    reader.pos++
    const vars: string[] = []
    do {
      const token = reader.peek()
      if (!token || token.k !== "id" || !isVariableName(token.text)) throw new ParseError("Tras ∀ o ∃ va una variable (empieza por mayúscula).")
      vars.push(token.text)
      reader.pos++
    } while (reader.eat(","))
    reader.eat(".")
    let body = readUnary(reader)
    for (const v of [...vars].reverse()) body = { t: quantifier, v, body }
    return body
  }
  if (reader.eat("(")) {
    const inner = readIff(reader)
    if (!reader.eat(")")) throw new ParseError("Falta cerrar un paréntesis.")
    return inner
  }
  const token = reader.peek()
  if (!token || token.k !== "id") throw new ParseError("Esperaba una fórmula atómica como p(X) o una fórmula entre paréntesis.")
  if (isVariableName(token.text)) throw new ParseError(`«${token.text}» empieza por mayúscula: los predicados se escriben en minúscula.`)
  const term = readTerm(reader)
  if (term.kind !== "fn") throw new ParseError("Esperaba un predicado.")
  return { t: "atom", name: term.name, args: term.args }
}

function readAnd(reader: Reader): Formula {
  let left = readUnary(reader)
  while (reader.eat("and")) left = { t: "and", l: left, r: readUnary(reader) }
  return left
}

function readOr(reader: Reader): Formula {
  let left = readAnd(reader)
  while (reader.eat("or")) left = { t: "or", l: left, r: readAnd(reader) }
  return left
}

function readImp(reader: Reader): Formula {
  const left = readOr(reader)
  return reader.eat("imp") ? { t: "imp", l: left, r: readImp(reader) } : left
}

function readIff(reader: Reader): Formula {
  let left = readImp(reader)
  while (reader.eat("iff")) left = { t: "iff", l: left, r: readImp(reader) }
  return left
}

function run<T>(text: string, body: (reader: Reader) => T): Parsed<T> {
  if (text.length > MAX_LENGTH) return { ok: false, error: `El texto es demasiado largo (máximo ${MAX_LENGTH} caracteres).` }
  const tokens = tokenize(text)
  if (!tokens.ok) return tokens
  if (tokens.value.length === 0) return { ok: false, error: "Está vacío." }
  const reader = new Reader(tokens.value)
  try {
    const value = body(reader)
    if (!reader.atEnd()) return { ok: false, error: "Sobra texto al final: revisa los paréntesis y los conectores." }
    return { ok: true, value }
  } catch (error) {
    if (error instanceof ParseError) return { ok: false, error: error.message }
    throw error
  }
}

export const parseTerm = (text: string): Parsed<Term> => run(text, readTerm)
export const parseFormula = (text: string): Parsed<Formula> => run(text, readIff)

// Una sustitución se escribe {X/a, Y/f(Z)} (las llaves son opcionales).
export function parseSubstitution(text: string): Parsed<Subst> {
  return run(text, (reader) => {
    const braced = reader.eat("{")
    const subst: Subst = []
    if (!(braced && reader.isSym("}"))) {
      do {
        const token = reader.peek()
        if (!token || token.k !== "id" || !isVariableName(token.text)) throw new ParseError("Cada par es Variable/término, con la variable en mayúscula (X/a).")
        reader.pos++
        if (!reader.eat("/")) throw new ParseError(`Falta la barra en el par de ${token.text} (X/a).`)
        if (subst.some(([v]) => v === token.text)) throw new ParseError(`La variable ${token.text} aparece dos veces.`)
        subst.push([token.text, readTerm(reader)])
      } while (reader.eat(","))
    }
    if (braced && !reader.eat("}")) throw new ParseError("Falta la llave de cierre.")
    for (const [v, t] of subst) if (occurs(v, t)) throw new ParseError(`Una sustitución no puede cambiar ${v} por un término que lo contiene (${termText(t)}).`)
    return subst.filter(([v, t]) => !(t.kind === "var" && t.name === v))
  })
}

// ───────────── Texto ─────────────

export function termText(term: Term): string {
  return term.kind === "var" || term.args.length === 0 ? term.name : `${term.name}(${term.args.map(termText).join(", ")})`
}

export const atomText = (name: string, args: Term[]) => (args.length ? `${name}(${args.map(termText).join(", ")})` : name)

export const substText = (subst: Subst) => `{${subst.map(([v, t]) => `${v}/${termText(t)}`).join(", ")}}`

const PRECEDENCE: Record<Formula["t"], number> = { iff: 1, imp: 2, or: 3, and: 4, not: 6, all: 6, ex: 6, atom: 7 }

export function formulaText(formula: Formula, parent = 0): string {
  let text: string
  switch (formula.t) {
    case "atom":
      return atomText(formula.name, formula.args)
    case "not":
      return `¬${formulaText(formula.arg, 6)}`
    case "all":
    case "ex":
      text = `${formula.t === "all" ? "∀" : "∃"}${formula.v} ${formulaText(formula.body, 6)}`
      break
    default: {
      const symbol = { and: "∧", or: "∨", imp: "→", iff: "↔" }[formula.t]
      const level = PRECEDENCE[formula.t]
      // → es asociativa por la derecha; el resto, por la izquierda: se paréntesa el lado que cambiaría la lectura.
      const left = formulaText(formula.l, formula.t === "imp" || formula.t === "iff" ? level + 1 : level)
      const right = formulaText(formula.r, formula.t === "imp" ? level : level + 1)
      text = `${left} ${symbol} ${right}`
    }
  }
  return PRECEDENCE[formula.t] < parent ? `(${text})` : text
}

// ───────────── Términos y sustituciones ─────────────

export function termEquals(a: Term, b: Term): boolean {
  if (a.kind === "var" || b.kind === "var") return a.kind === b.kind && a.name === b.name
  return a.name === b.name && a.args.length === b.args.length && a.args.every((x, i) => termEquals(x, b.args[i]))
}

export function occurs(name: string, term: Term): boolean {
  return term.kind === "var" ? term.name === name : term.args.some((arg) => occurs(name, arg))
}

export function termVariables(term: Term, into: string[] = []): string[] {
  if (term.kind === "var") {
    if (!into.includes(term.name)) into.push(term.name)
  } else term.args.forEach((arg) => termVariables(arg, into))
  return into
}

export function applyTerm(term: Term, subst: Subst): Term {
  if (term.kind === "var") return subst.find(([v]) => v === term.name)?.[1] ?? term
  return { kind: "fn", name: term.name, args: term.args.map((arg) => applyTerm(arg, subst)) }
}

// Composición σ₁σ₂: se aplica σ₂ a los términos de σ₁ y se añaden los pares de σ₂ cuya variable no está en σ₁.
export function composeSubst(first: Subst, second: Subst): Subst {
  const result: Subst = first.map(([v, t]) => [v, applyTerm(t, second)] as [string, Term]).filter(([v, t]) => !(t.kind === "var" && t.name === v))
  for (const pair of second) if (!first.some(([v]) => v === pair[0])) result.push(pair)
  return result
}

// ───────────── Unificación ─────────────

export type UnifyStep = {
  // Sustitución acumulada μᵢ y los términos con ella aplicada.
  mu: Subst
  instances: Term[]
  // Conjunto de desacuerdos D(Tμᵢ); null cuando ya son idénticos.
  disagreement: Term[] | null
  // El par x/t elegido (δ).
  chosen: [string, Term] | null
}

export type Unification =
  | { ok: true; mgu: Subst; steps: UnifyStep[] }
  | { ok: false; reason: string; steps: UnifyStep[] }

function disagreement(terms: Term[]): Term[] | null {
  const first = terms[0]
  if (terms.every((term) => termEquals(term, first))) return null
  if (first.kind === "fn" && terms.every((term) => term.kind === "fn" && term.name === first.name && term.args.length === first.args.length)) {
    for (let i = 0; i < first.args.length; i++) {
      const found = disagreement(terms.map((term) => (term as Extract<Term, { kind: "fn" }>).args[i]))
      if (found) return found
    }
  }
  const unique: Term[] = []
  for (const term of terms) if (!unique.some((other) => termEquals(other, term))) unique.push(term)
  return unique
}

const MAX_UNIFY_STEPS = 60

export function unify(terms: Term[]): Unification {
  let mu: Subst = []
  const steps: UnifyStep[] = []
  for (let guard = 0; guard < MAX_UNIFY_STEPS; guard++) {
    const instances = terms.map((term) => applyTerm(term, mu))
    const diff = disagreement(instances)
    if (!diff) {
      steps.push({ mu, instances, disagreement: null, chosen: null })
      return { ok: true, mgu: mu, steps }
    }
    let chosen: [string, Term] | null = null
    for (const candidate of diff) {
      if (candidate.kind !== "var") continue
      const other = diff.find((term) => !(term.kind === "var" && term.name === candidate.name) && !occurs(candidate.name, term))
      if (other) {
        chosen = [candidate.name, other]
        break
      }
    }
    steps.push({ mu, instances, disagreement: diff, chosen })
    if (!chosen) {
      const variable = diff.find((term): term is Extract<Term, { kind: "var" }> => term.kind === "var")
      const reason = variable
        ? `${variable.name} aparece dentro de ${termText(diff.find((term) => term.kind === "fn" && occurs(variable.name, term)) ?? diff[0])}: unificarlos daría un término infinito (comprobación de ocurrencia).`
        : `${termText(diff[0])} y ${termText(diff[1])} empiezan por símbolos distintos y ninguno es una variable: no se pueden igualar.`
      return { ok: false, reason, steps }
    }
    mu = composeSubst(mu, [chosen])
  }
  return { ok: false, reason: "El algoritmo no ha terminado en un número razonable de pasos.", steps }
}

// Variante de un símbolo atómico como término: p(X, a) se trata como un término más.
export const atomAsTerm = (name: string, args: Term[]): Term => ({ kind: "fn", name, args })

// ───────────── Forma normal de Skolem ─────────────

export type Literal = { neg: boolean; name: string; args: Term[] }
export type Clause = Literal[]

export const literalText = (literal: Literal) => `${literal.neg ? "¬" : ""}${atomText(literal.name, literal.args)}`
export const clauseText = (clause: Clause) => (clause.length ? clause.map(literalText).join(" ∨ ") : "☐")

export type SkolemStep = { title: string; text: string }
export type SkolemResult = { steps: SkolemStep[]; skolem: SkolemSymbol[]; clauses: Clause[] }
export type SkolemSymbol = { name: string; replaces: string; arguments: string[] }

const MAX_CLAUSES = 120

function freeVariables(formula: Formula, bound: string[] = [], into: string[] = []): string[] {
  switch (formula.t) {
    case "atom":
      for (const arg of formula.args) for (const v of termVariables(arg)) if (!bound.includes(v) && !into.includes(v)) into.push(v)
      break
    case "not":
      freeVariables(formula.arg, bound, into)
      break
    case "all":
    case "ex":
      freeVariables(formula.body, [...bound, formula.v], into)
      break
    default:
      freeVariables(formula.l, bound, into)
      freeVariables(formula.r, bound, into)
  }
  return into
}

export function symbolsOf(formula: Formula, into = new Set<string>()): Set<string> {
  const walk = (term: Term) => {
    if (term.kind === "fn") {
      into.add(term.name)
      term.args.forEach(walk)
    }
  }
  switch (formula.t) {
    case "atom":
      into.add(formula.name)
      formula.args.forEach(walk)
      break
    case "not":
      symbolsOf(formula.arg, into)
      break
    case "all":
    case "ex":
      symbolsOf(formula.body, into)
      break
    default:
      symbolsOf(formula.l, into)
      symbolsOf(formula.r, into)
  }
  return into
}

function removeConditionals(formula: Formula): Formula {
  switch (formula.t) {
    case "atom":
      return formula
    case "not":
      return { t: "not", arg: removeConditionals(formula.arg) }
    case "all":
    case "ex":
      return { ...formula, body: removeConditionals(formula.body) }
    case "imp":
      return { t: "or", l: { t: "not", arg: removeConditionals(formula.l) }, r: removeConditionals(formula.r) }
    case "iff": {
      const l = removeConditionals(formula.l)
      const r = removeConditionals(formula.r)
      return { t: "and", l: { t: "or", l: { t: "not", arg: l }, r }, r: { t: "or", l: { t: "not", arg: r }, r: l } }
    }
    default:
      return { t: formula.t, l: removeConditionals(formula.l), r: removeConditionals(formula.r) }
  }
}

// Negaciones solo sobre átomos (doble negación, De Morgan y su versión con cuantificadores).
function negationNormal(formula: Formula, negate = false): Formula {
  switch (formula.t) {
    case "atom":
      return negate ? { t: "not", arg: formula } : formula
    case "not":
      return negationNormal(formula.arg, !negate)
    case "all":
    case "ex": {
      const kind = negate ? (formula.t === "all" ? "ex" : "all") : formula.t
      return { t: kind, v: formula.v, body: negationNormal(formula.body, negate) }
    }
    default: {
      const kind = negate ? (formula.t === "and" ? "or" : "and") : formula.t
      return { t: kind as "and" | "or", l: negationNormal(formula.l, negate), r: negationNormal(formula.r, negate) }
    }
  }
}

function substituteVariable(term: Term, name: string, by: Term): Term {
  if (term.kind === "var") return term.name === name ? by : term
  return { kind: "fn", name: term.name, args: term.args.map((arg) => substituteVariable(arg, name, by)) }
}

function substituteInFormula(formula: Formula, name: string, by: Term): Formula {
  switch (formula.t) {
    case "atom":
      return { ...formula, args: formula.args.map((arg) => substituteVariable(arg, name, by)) }
    case "not":
      return { t: "not", arg: substituteInFormula(formula.arg, name, by) }
    case "all":
    case "ex":
      return { ...formula, body: substituteInFormula(formula.body, name, by) }
    default:
      return { t: formula.t, l: substituteInFormula(formula.l, name, by), r: substituteInFormula(formula.r, name, by) }
  }
}

// Cada cuantificador recibe una variable propia (X, X1, X2…) para que subir los cuantificadores no mezcle ámbitos.
function renameApart(formula: Formula, used: Set<string>): Formula {
  switch (formula.t) {
    case "atom":
      return formula
    case "not":
      return { t: "not", arg: renameApart(formula.arg, used) }
    case "all":
    case "ex": {
      let name = formula.v
      for (let n = 1; used.has(name); n++) name = `${formula.v}${n}`
      used.add(name)
      const body = name === formula.v ? formula.body : substituteInFormula(formula.body, formula.v, { kind: "var", name })
      return { t: formula.t, v: name, body: renameApart(body, used) }
    }
    default:
      return { t: formula.t, l: renameApart(formula.l, used), r: renameApart(formula.r, used) }
  }
}

type Prefix = { q: "all" | "ex"; v: string }[]

function pullQuantifiers(formula: Formula): { prefix: Prefix; matrix: Formula } {
  switch (formula.t) {
    case "all":
    case "ex": {
      const inner = pullQuantifiers(formula.body)
      return { prefix: [{ q: formula.t, v: formula.v }, ...inner.prefix], matrix: inner.matrix }
    }
    case "and":
    case "or": {
      const left = pullQuantifiers(formula.l)
      const right = pullQuantifiers(formula.r)
      return { prefix: [...left.prefix, ...right.prefix], matrix: { t: formula.t, l: left.matrix, r: right.matrix } }
    }
    default:
      return { prefix: [], matrix: formula }
  }
}

function conjunctiveClauses(formula: Formula): Clause[] {
  switch (formula.t) {
    case "and":
      return [...conjunctiveClauses(formula.l), ...conjunctiveClauses(formula.r)]
    case "or": {
      const left = conjunctiveClauses(formula.l)
      const right = conjunctiveClauses(formula.r)
      if (left.length * right.length > MAX_CLAUSES * 4) throw new ParseError("La forma clausal tiene demasiadas cláusulas: simplifica la fórmula.")
      return left.flatMap((a) => right.map((b) => [...a, ...b]))
    }
    case "not":
      return [[{ neg: true, name: (formula.arg as Extract<Formula, { t: "atom" }>).name, args: (formula.arg as Extract<Formula, { t: "atom" }>).args }]]
    case "atom":
      return [[{ neg: false, name: formula.name, args: formula.args }]]
    default:
      throw new ParseError("Quedó un cuantificador dentro del núcleo.")
  }
}

const sameLiteral = (a: Literal, b: Literal) => a.neg === b.neg && a.name === b.name && a.args.length === b.args.length && a.args.every((arg, i) => termEquals(arg, b.args[i]))

export function cleanClause(clause: Clause): Clause | null {
  const result: Clause = []
  for (const literal of clause) if (!result.some((other) => sameLiteral(other, literal))) result.push(literal)
  const tautology = result.some((a) => result.some((b) => a.neg !== b.neg && a.name === b.name && a.args.length === b.args.length && a.args.every((arg, i) => termEquals(arg, b.args[i]))))
  return tautology ? null : result
}

function prenexText(prefix: Prefix, matrix: Formula) {
  const quantifiers = prefix.map((item) => `${item.q === "all" ? "∀" : "∃"}${item.v}`).join(" ")
  return `${quantifiers}${quantifiers ? " " : ""}${prefix.length ? `(${formulaText(matrix)})` : formulaText(matrix)}`
}

export type SkolemNames = { next: (kind: "constant" | "function") => string }

export function skolemNames(used: Set<string>): SkolemNames {
  const counters = { constant: 0, function: 0 }
  return {
    next(kind) {
      const prefix = kind === "constant" ? "a" : "f"
      let name: string
      do name = `${prefix}${++counters[kind]}`
      while (used.has(name))
      used.add(name)
      return name
    },
  }
}

export function skolemize(formula: Formula, names: SkolemNames): Parsed<SkolemResult> {
  const free = freeVariables(formula)
  if (free.length) {
    return { ok: false, error: `${free.length === 1 ? "La variable" : "Las variables"} ${free.join(", ")} no ${free.length === 1 ? "está" : "están"} cuantificada${free.length === 1 ? "" : "s"}: hace falta una sentencia (cierra la fórmula con ∀ o ∃).` }
  }
  try {
    const steps: SkolemStep[] = [{ title: "Fórmula", text: formulaText(formula) }]
    const plain = removeConditionals(formula)
    steps.push({ title: "Sin ↔ ni →", text: formulaText(plain) })
    const nnf = negationNormal(plain)
    steps.push({ title: "Negaciones sobre los átomos", text: formulaText(nnf) })
    const used = new Set<string>()
    const renamed = renameApart(nnf, used)
    steps.push({ title: "Variables renombradas", text: formulaText(renamed) })
    const { prefix, matrix } = pullQuantifiers(renamed)
    steps.push({ title: "Cuantificadores al principio", text: prenexText(prefix, matrix) })
    const universals: string[] = []
    const skolem: SkolemSymbol[] = []
    let core = matrix
    const kept: Prefix = []
    for (const item of prefix) {
      if (item.q === "all") {
        universals.push(item.v)
        kept.push(item)
        continue
      }
      const name = names.next(universals.length ? "function" : "constant")
      const replacement: Term = { kind: "fn", name, args: universals.map((v) => ({ kind: "var", name: v }) as Term) }
      core = substituteInFormula(core, item.v, replacement)
      skolem.push({ name, replaces: item.v, arguments: [...universals] })
    }
    steps.push({ title: "Sin ∃ (símbolos de Skolem)", text: prenexText(kept, core) })
    const raw = conjunctiveClauses(core)
    const clauses: Clause[] = []
    for (const clause of raw) {
      const clean = cleanClause(clause)
      if (clean && !clauses.some((other) => clauseKey(other) === clauseKey(clean))) clauses.push(clean)
    }
    if (clauses.length > MAX_CLAUSES) return { ok: false, error: "La forma clausal tiene demasiadas cláusulas." }
    const fnc = raw.length
      ? raw
          .map((clause) => `(${clauseText(clause)})`)
          .join(" ∧ ")
      : "⊤"
    steps.push({ title: "Núcleo en forma normal conjuntiva (FNS)", text: `${kept.map((item) => `∀${item.v}`).join(" ")}${kept.length ? " " : ""}${fnc}` })
    return { ok: true, value: { steps, skolem, clauses } }
  } catch (error) {
    if (error instanceof ParseError) return { ok: false, error: error.message }
    throw error
  }
}

// ───────────── Resolución general ─────────────

const VARIABLE_POOL = ["X", "Y", "Z", "U", "V", "W", "S", "T"]

// Renombra las variables de la cláusula por orden de aparición: dos cláusulas iguales salvo nombres dan el mismo texto.
export function normalizeClause(clause: Clause): Clause {
  const order: string[] = []
  for (const literal of clause) for (const arg of literal.args) termVariables(arg, order)
  const subst: Subst = order.map((v, i) => [v, { kind: "var", name: i < VARIABLE_POOL.length ? VARIABLE_POOL[i] : `X${i - VARIABLE_POOL.length + 1}` }])
  return clause.map((literal) => ({ ...literal, args: literal.args.map((arg) => applyTerm(arg, subst)) }))
}

export function clauseKey(clause: Clause): string {
  return normalizeClause(clause)
    .map(literalText)
    .sort()
    .join(" ∨ ")
}

function renameClauseApart(clause: Clause, avoid: Set<string>): Clause {
  const own = new Set<string>()
  for (const literal of clause) for (const arg of literal.args) termVariables(arg).forEach((v) => own.add(v))
  const subst: Subst = []
  for (const v of own) {
    if (!avoid.has(v)) continue
    let name = `${v}'`
    while (avoid.has(name) || own.has(name)) name += "'"
    subst.push([v, { kind: "var", name }])
  }
  return subst.length ? clause.map((literal) => ({ ...literal, args: literal.args.map((arg) => applyTerm(arg, subst)) })) : clause
}

const clauseVariables = (clause: Clause) => new Set(clause.flatMap((literal) => literal.args.flatMap((arg) => termVariables(arg))))

const applyLiteral = (literal: Literal, subst: Subst): Literal => ({ ...literal, args: literal.args.map((arg) => applyTerm(arg, subst)) })

export type ResolutionNode = {
  id: number
  clause: Clause
  origin:
    | { kind: "input"; label: string }
    | { kind: "resolvent"; from: [number, number]; on: string; mgu: Subst }
    | { kind: "factor"; from: number; mgu: Subst }
}

export type Strategy = "breadth" | "support"

export type RefutationResult = {
  inputs: ResolutionNode[]
  // Las cláusulas de la prueba (las que llevan a ☐), renumeradas desde 1, o null si no se llegó a ☐.
  proof: ResolutionNode[] | null
  // true: ☐ derivada (el conjunto es insatisfacible). false: saturado sin ☐. null: se cortó por tamaño.
  refutable: boolean | null
  generated: number
}

export const MAX_NODES = 150
export const MAX_LITERALS = 8

type Input = { clause: Clause; label: string; support: boolean }

function resolventsOf(first: Clause, second: Clause): { clause: Clause; on: string; mgu: Subst }[] {
  const renamed = renameClauseApart(second, clauseVariables(first))
  const found: { clause: Clause; on: string; mgu: Subst }[] = []
  for (let i = 0; i < first.length; i++) {
    for (let j = 0; j < renamed.length; j++) {
      const a = first[i]
      const b = renamed[j]
      if (a.neg === b.neg || a.name !== b.name || a.args.length !== b.args.length) continue
      const result = unify([atomAsTerm(a.name, a.args), atomAsTerm(b.name, b.args)])
      if (!result.ok) continue
      const rest = [...first.filter((_, k) => k !== i), ...renamed.filter((_, k) => k !== j)].map((literal) => applyLiteral(literal, result.mgu))
      const clean = cleanClause(rest)
      if (clean) found.push({ clause: clean, on: `${a.neg ? "¬" : ""}${atomText(a.name, a.args)} · ${b.neg ? "¬" : ""}${atomText(b.name, b.args)}`, mgu: result.mgu })
    }
  }
  return found
}

function factorsOf(clause: Clause): { clause: Clause; mgu: Subst }[] {
  const found: { clause: Clause; mgu: Subst }[] = []
  for (let i = 0; i < clause.length; i++) {
    for (let j = i + 1; j < clause.length; j++) {
      const a = clause[i]
      const b = clause[j]
      if (a.neg !== b.neg || a.name !== b.name || a.args.length !== b.args.length) continue
      const result = unify([atomAsTerm(a.name, a.args), atomAsTerm(b.name, b.args)])
      if (!result.ok || result.mgu.length === 0) continue
      const clean = cleanClause(clause.map((literal) => applyLiteral(literal, result.mgu)))
      if (clean && clean.length < clause.length) found.push({ clause: clean, mgu: result.mgu })
    }
  }
  return found
}

export function refuteClauses(inputs: Input[], strategy: Strategy): RefutationResult {
  const nodes: ResolutionNode[] = []
  const support: boolean[] = []
  const known = new Set<string>()
  let generated = 0
  let empty: ResolutionNode | null = null
  let cut = false
  const push = (clause: Clause, origin: ResolutionNode["origin"], inSupport: boolean) => {
    if (empty) return
    const key = clauseKey(clause)
    if (known.has(key)) return
    if (clause.length > MAX_LITERALS || nodes.length >= MAX_NODES) {
      cut = true
      return
    }
    known.add(key)
    const node: ResolutionNode = { id: nodes.length + 1, clause: origin.kind === "input" ? clause : normalizeClause(clause), origin }
    nodes.push(node)
    support.push(inSupport)
    generated++
    if (clause.length === 0) empty = node
  }
  for (const input of inputs) push(input.clause, { kind: "input", label: input.label }, input.support)
  const inputCount = nodes.length
  const useSupport = strategy === "support" && inputs.some((input) => input.support)
  for (let k = 0; k < nodes.length && !empty; k++) {
    const factored = factorsOf(nodes[k].clause)
    for (const factor of factored) push(factor.clause, { kind: "factor", from: nodes[k].id, mgu: factor.mgu }, support[k])
    for (let j = 0; j <= k && !empty; j++) {
      if (useSupport && !support[j] && !support[k]) continue
      for (const result of resolventsOf(nodes[j].clause, nodes[k].clause)) {
        push(result.clause, { kind: "resolvent", from: [nodes[j].id, nodes[k].id], on: result.on, mgu: result.mgu }, support[j] || support[k])
        if (empty) break
      }
    }
  }
  const initial = nodes.slice(0, inputCount)
  if (!empty) return { inputs: initial, proof: null, refutable: cut ? null : false, generated }
  const needed = new Set<number>()
  const collect = (id: number) => {
    if (needed.has(id)) return
    needed.add(id)
    const origin = nodes[id - 1].origin
    if (origin.kind === "resolvent") origin.from.forEach(collect)
    else if (origin.kind === "factor") collect(origin.from)
  }
  collect((empty as ResolutionNode).id)
  const order = nodes.filter((node) => needed.has(node.id))
  const renumber = new Map(order.map((node, i) => [node.id, i + 1]))
  const proof: ResolutionNode[] = order.map((node) => ({
    ...node,
    id: renumber.get(node.id)!,
    origin:
      node.origin.kind === "resolvent"
        ? { ...node.origin, from: [renumber.get(node.origin.from[0])!, renumber.get(node.origin.from[1])!] }
        : node.origin.kind === "factor"
          ? { ...node.origin, from: renumber.get(node.origin.from)! }
          : node.origin,
  }))
  return { inputs: initial, proof, refutable: true, generated }
}

export type PredicateProblem = {
  premises: { text: string; skolem: SkolemResult }[]
  negatedConclusion: { text: string; skolem: SkolemResult } | null
  result: RefutationResult
}

export const MAX_FORMULAS = 10

// Γ ⊨ φ si Γ ∪ {¬φ} es insatisfacible: cada fórmula pasa a forma clausal y se refuta el conjunto.
export function proveEntailment(premiseTexts: string[], conclusionText: string, strategy: Strategy): Parsed<PredicateProblem> {
  if (premiseTexts.length > MAX_FORMULAS) return { ok: false, error: `Hay demasiadas premisas (máximo ${MAX_FORMULAS}).` }
  const parsed: { text: string; formula: Formula }[] = []
  for (const [index, text] of premiseTexts.entries()) {
    const formula = parseFormula(text)
    if (!formula.ok) return { ok: false, error: `Premisa ${index + 1}: ${formula.error}` }
    parsed.push({ text, formula: formula.value })
  }
  let conclusion: Formula | null = null
  if (conclusionText.trim()) {
    const formula = parseFormula(conclusionText)
    if (!formula.ok) return { ok: false, error: `Conclusión: ${formula.error}` }
    conclusion = formula.value
  }
  const used = new Set<string>()
  parsed.forEach((item) => symbolsOf(item.formula, used))
  if (conclusion) symbolsOf(conclusion, used)
  const names = skolemNames(used)
  const premises: PredicateProblem["premises"] = []
  for (const [index, item] of parsed.entries()) {
    const skolem = skolemize(item.formula, names)
    if (!skolem.ok) return { ok: false, error: `Premisa ${index + 1}: ${skolem.error}` }
    premises.push({ text: item.text, skolem: skolem.value })
  }
  let negated: PredicateProblem["negatedConclusion"] = null
  if (conclusion) {
    const skolem = skolemize({ t: "not", arg: conclusion }, names)
    if (!skolem.ok) return { ok: false, error: `Conclusión: ${skolem.error}` }
    negated = { text: formulaText({ t: "not", arg: conclusion }), skolem: skolem.value }
  }
  const inputs: Input[] = []
  premises.forEach((premise, i) => premise.skolem.clauses.forEach((clause) => inputs.push({ clause, label: `Premisa ${i + 1}`, support: false })))
  negated?.skolem.clauses.forEach((clause) => inputs.push({ clause, label: "¬ conclusión", support: true }))
  if (inputs.length === 0) return { ok: false, error: "Escribe al menos una premisa o la conclusión." }
  return { ok: true, value: { premises, negatedConclusion: negated, result: refuteClauses(inputs, strategy) } }
}
