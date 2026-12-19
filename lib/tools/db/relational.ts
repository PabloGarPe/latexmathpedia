// Álgebra relacional: análisis de la expresión, evaluación con el resultado de cada operador y consulta SQL
// equivalente. Semántica de conjuntos (sin filas repetidas), con NULL tratado como un valor más al comparar
// filas y como «desconocido» en las condiciones (una comparación con NULL no se cumple).

import type { Cell, Relation } from "./sample-data.ts"

export type Column = { name: string; rel: string | null }
export type Table = { columns: Column[]; rows: Cell[][] }
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

// ---------- Árbol de la expresión ----------

export type Cond =
  | { kind: "cmp"; op: "=" | "<>" | "<" | "<=" | ">" | ">="; left: Operand; right: Operand }
  | { kind: "and"; left: Cond; right: Cond }
  | { kind: "or"; left: Cond; right: Cond }
  | { kind: "not"; operand: Cond }
export type Operand = { kind: "attr"; name: string; rel: string | null } | { kind: "num"; value: number } | { kind: "str"; value: string } | { kind: "null" }

export type Rename = { relation: string | null; attrs: string[] | null; map: [string, string][] | null }
export type Expr =
  | { kind: "rel"; name: string }
  | { kind: "select"; cond: Cond; input: Expr }
  | { kind: "project"; attrs: { name: string; rel: string | null }[]; input: Expr }
  | { kind: "rename"; rename: Rename; input: Expr }
  | { kind: "product"; left: Expr; right: Expr }
  | { kind: "join"; cond: Cond | null; left: Expr; right: Expr }
  | { kind: "union" | "intersect" | "minus"; left: Expr; right: Expr }

export type Statement = { name: string | null; expr: Expr; source: string }

// ---------- Lexer ----------

type Token = { type: "id" | "num" | "str" | "sym" | "kw"; text: string; pos: number }
const KEYWORDS: Record<string, string> = {
  sigma: "σ", pi: "π", rho: "ρ", join: "⋈", cross: "×", union: "∪", intersect: "∩", minus: "−", and: "∧", or: "∨", not: "¬", null: "NULL",
}

function tokenize(source: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  while (i < source.length) {
    const c = source[i]
    if (/\s/.test(c)) {
      i++
      continue
    }
    if (c === "'" || c === '"') {
      let j = i + 1
      let text = ""
      while (j < source.length && source[j] !== c) text += source[j++]
      if (j >= source.length) throw new SyntaxError(`Falta cerrar el texto que empieza en la posición ${i + 1}.`)
      tokens.push({ type: "str", text, pos: i })
      i = j + 1
      continue
    }
    const number = /^\d+(?:[.,]\d+)?/.exec(source.slice(i))
    if (number) {
      tokens.push({ type: "num", text: number[0].replace(",", "."), pos: i })
      i += number[0].length
      continue
    }
    // σ, π y ρ (y sigma, pi, rho) son operadores solo si les sigue «[»; si no, pueden ser nombres.
    const opener = /^(σ|π|ρ|sigma|pi|rho)(?=\s*\[)/i.exec(source.slice(i))
    if (opener) {
      const lower = opener[1].toLowerCase()
      tokens.push({ type: "kw", text: KEYWORDS[lower] ?? lower, pos: i })
      i += opener[1].length
      continue
    }
    const word = /^[\p{L}_][\p{L}\p{N}_#+]*/u.exec(source.slice(i))
    if (word) {
      const lower = word[0].toLowerCase()
      const symbol = ["sigma", "pi", "rho"].includes(lower) ? undefined : KEYWORDS[lower]
      tokens.push(symbol ? { type: "kw", text: symbol, pos: i } : { type: "id", text: word[0], pos: i })
      i += word[0].length
      continue
    }
    const two = source.slice(i, i + 2)
    const three = source.slice(i, i + 3)
    if (three === "|x|") {
      tokens.push({ type: "kw", text: "⋈", pos: i })
      i += 3
    } else if (["<=", ">=", "<>", "!=", "<-", "->", "=>"].includes(two)) {
      tokens.push({ type: "sym", text: two === "!=" ? "<>" : two === "=>" ? "->" : two, pos: i })
      i += 2
    } else if ("⋈×∪∩∧∨¬←→≤≥≠".includes(c)) {
      const map: Record<string, string> = { "≤": "<=", "≥": ">=", "≠": "<>", "←": "<-", "→": "->" }
      const text = map[c] ?? c
      tokens.push({ type: "⋈×∪∩∧∨¬".includes(c) ? "kw" : "sym", text, pos: i })
      i++
    } else if ("−\\".includes(c)) {
      tokens.push({ type: "kw", text: "−", pos: i })
      i++
    } else if ("()[],.=<>*-".includes(c)) {
      tokens.push({ type: "sym", text: c === "*" ? "×" : c, pos: i })
      if (c === "*") tokens[tokens.length - 1].type = "kw"
      i++
    } else throw new SyntaxError(`No entiendo el símbolo «${c}» en la posición ${i + 1}.`)
  }
  return tokens
}

// ---------- Parser ----------

class Parser {
  private at = 0
  private tokens: Token[]
  constructor(tokens: Token[]) {
    this.tokens = tokens
  }
  private peek(): Token | undefined {
    return this.tokens[this.at]
  }
  private is(text: string, type?: Token["type"]) {
    const t = this.peek()
    return !!t && t.text === text && (!type || t.type === type)
  }
  private take(): Token {
    const t = this.tokens[this.at++]
    if (!t) throw new SyntaxError("La expresión termina antes de tiempo.")
    return t
  }
  private expect(text: string) {
    if (!this.is(text)) throw new SyntaxError(`Se esperaba «${text}»${this.peek() ? ` y hay «${this.peek()!.text}»` : " y la expresión termina"}.`)
    this.at++
  }
  done() {
    return this.at >= this.tokens.length
  }
  rest() {
    return this.peek()
  }

  expression(): Expr {
    let left = this.intersection()
    while (this.is("∪") || this.is("−")) {
      const op = this.take().text === "∪" ? "union" : "minus"
      left = { kind: op, left, right: this.intersection() }
    }
    return left
  }
  private intersection(): Expr {
    let left = this.product()
    while (this.is("∩")) {
      this.take()
      left = { kind: "intersect", left, right: this.product() }
    }
    return left
  }
  private product(): Expr {
    let left = this.unary()
    while (this.is("×") || this.is("⋈")) {
      if (this.take().text === "×") left = { kind: "product", left, right: this.unary() }
      else {
        let cond: Cond | null = null
        if (this.is("[")) {
          this.take()
          cond = this.condition()
          this.expect("]")
        }
        left = { kind: "join", cond, left, right: this.unary() }
      }
    }
    return left
  }
  private unary(): Expr {
    const t = this.peek()
    if (!t) throw new SyntaxError("La expresión termina antes de tiempo.")
    if (t.type === "kw" && (t.text === "σ" || t.text === "π" || t.text === "ρ")) {
      this.take()
      this.expect("[")
      if (t.text === "σ") {
        const cond = this.condition()
        this.expect("]")
        return { kind: "select", cond, input: this.unary() }
      }
      if (t.text === "π") {
        const attrs: { name: string; rel: string | null }[] = []
        attrs.push(this.attribute())
        while (this.is(",")) {
          this.take()
          attrs.push(this.attribute())
        }
        this.expect("]")
        return { kind: "project", attrs, input: this.unary() }
      }
      const rename = this.renameSpec()
      this.expect("]")
      return { kind: "rename", rename, input: this.unary() }
    }
    if (this.is("(")) {
      this.take()
      const inner = this.expression()
      this.expect(")")
      return inner
    }
    if (t.type === "id") {
      this.take()
      return { kind: "rel", name: t.text }
    }
    throw new SyntaxError(`No esperaba «${t.text}» aquí: falta una relación o un operador (σ, π, ρ).`)
  }
  private attribute(): { name: string; rel: string | null } {
    const first = this.take()
    if (first.type !== "id") throw new SyntaxError(`«${first.text}» no es un atributo.`)
    if (this.is(".")) {
      this.take()
      const second = this.take()
      if (second.type !== "id") throw new SyntaxError(`«${second.text}» no es un atributo.`)
      return { name: second.text, rel: first.text }
    }
    return { name: first.text, rel: null }
  }
  // ρ[S] · ρ[S(a, b, c)] · ρ[a→b, c→d]
  private renameSpec(): Rename {
    const first = this.take()
    if (first.type !== "id") throw new SyntaxError("Después de ρ[ va un nombre o «viejo→nuevo».")
    if (this.is("->") || this.is("<-")) {
      const map: [string, string][] = []
      let old = first.text
      for (;;) {
        this.expect("->")
        const neu = this.take()
        if (neu.type !== "id") throw new SyntaxError("Falta el nombre nuevo del atributo.")
        map.push([old, neu.text])
        if (!this.is(",")) break
        this.take()
        const next = this.take()
        if (next.type !== "id") throw new SyntaxError("Falta el atributo que se renombra.")
        old = next.text
      }
      return { relation: null, attrs: null, map }
    }
    if (this.is("(")) {
      this.take()
      const attrs: string[] = []
      for (;;) {
        const a = this.take()
        if (a.type !== "id") throw new SyntaxError("Los atributos nuevos son nombres.")
        attrs.push(a.text)
        if (!this.is(",")) break
        this.take()
      }
      this.expect(")")
      return { relation: first.text, attrs, map: null }
    }
    return { relation: first.text, attrs: null, map: null }
  }

  condition(): Cond {
    let left = this.conjunction()
    while (this.is("∨")) {
      this.take()
      left = { kind: "or", left, right: this.conjunction() }
    }
    return left
  }
  private conjunction(): Cond {
    let left = this.negation()
    while (this.is("∧")) {
      this.take()
      left = { kind: "and", left, right: this.negation() }
    }
    return left
  }
  private negation(): Cond {
    if (this.is("¬")) {
      this.take()
      return { kind: "not", operand: this.negation() }
    }
    if (this.is("(")) {
      // Paréntesis de condición o de operando: se prueba como condición.
      const save = this.at
      this.take()
      try {
        const inner = this.condition()
        this.expect(")")
        return inner
      } catch {
        this.at = save
      }
    }
    const left = this.operand()
    const op = this.take()
    if (!["=", "<>", "<", "<=", ">", ">="].includes(op.text)) throw new SyntaxError(`Se esperaba una comparación (=, <>, <, <=, >, >=) y hay «${op.text}».`)
    return { kind: "cmp", op: op.text as "=", left, right: this.operand() }
  }
  private operand(): Operand {
    const t = this.peek()
    if (!t) throw new SyntaxError("La condición termina antes de tiempo.")
    if (t.type === "num") {
      this.take()
      return { kind: "num", value: Number(t.text) }
    }
    if (t.type === "str") {
      this.take()
      return { kind: "str", value: t.text }
    }
    if (t.type === "kw" && t.text === "NULL") {
      this.take()
      return { kind: "null" }
    }
    if (t.type === "id") {
      const a = this.attribute()
      return { kind: "attr", name: a.name, rel: a.rel }
    }
    throw new SyntaxError(`No esperaba «${t.text}» en la condición.`)
  }
}

export const MAX_STATEMENTS = 12
export const MAX_EXPR_LENGTH = 600

// Un programa son líneas; «T ← expresión» guarda un resultado con nombre y la última línea es lo que se
// calcula. Las líneas vacías y los comentarios («--» o «#») se ignoran.
export function parseProgram(text: string): Parsed<Statement[]> {
  const statements: Statement[] = []
  const lines = text.split(/\r?\n/)
  for (const [lineNumber, raw] of lines.entries()) {
    const source = raw.replace(/(--|#).*$/, "").trim()
    if (!source) continue
    if (source.length > MAX_EXPR_LENGTH) return { ok: false, error: `Línea ${lineNumber + 1}: demasiado larga.` }
    try {
      const tokens = tokenize(source)
      let name: string | null = null
      if (tokens.length > 2 && tokens[0].type === "id" && tokens[1].text === "<-") {
        name = tokens[0].text
        tokens.splice(0, 2)
      }
      const parser = new Parser(tokens)
      const expr = parser.expression()
      if (!parser.done()) throw new SyntaxError(`Sobra «${parser.rest()!.text}» al final.`)
      statements.push({ name, expr, source })
    } catch (error) {
      if (error instanceof SyntaxError) return { ok: false, error: `Línea ${lineNumber + 1}: ${error.message}` }
      throw error
    }
  }
  if (statements.length === 0) return { ok: false, error: "Escribe una expresión, por ejemplo «π[nombre](σ[salario > 2000](Empleado))»." }
  if (statements.length > MAX_STATEMENTS) return { ok: false, error: `Como mucho ${MAX_STATEMENTS} líneas.` }
  return { ok: true, value: statements }
}

// ---------- Texto de la expresión ----------

const operandText = (o: Operand): string => (o.kind === "attr" ? (o.rel ? `${o.rel}.${o.name}` : o.name) : o.kind === "num" ? String(o.value).replace(".", ",") : o.kind === "str" ? `'${o.value}'` : "NULL")
const OP_TEXT = { "=": "=", "<>": "≠", "<": "<", "<=": "≤", ">": ">", ">=": "≥" } as const
export function condText(c: Cond, parent: "and" | "or" | "not" | null = null): string {
  if (c.kind === "cmp") return `${operandText(c.left)} ${OP_TEXT[c.op]} ${operandText(c.right)}`
  if (c.kind === "not") return `¬${condText(c.operand, "not")}`
  const text = `${condText(c.left, c.kind)} ${c.kind === "and" ? "∧" : "∨"} ${condText(c.right, c.kind)}`
  return parent && (parent === "not" || (parent === "and" && c.kind === "or")) ? `(${text})` : text
}
const attrText = (a: { name: string; rel: string | null }) => (a.rel ? `${a.rel}.${a.name}` : a.name)
export function exprText(e: Expr): string {
  switch (e.kind) {
    case "rel":
      return e.name
    case "select":
      return `σ[${condText(e.cond)}](${exprText(e.input)})`
    case "project":
      return `π[${e.attrs.map(attrText).join(", ")}](${exprText(e.input)})`
    case "rename": {
      const r = e.rename
      const spec = r.map ? r.map.map(([a, b]) => `${a}→${b}`).join(", ") : r.attrs ? `${r.relation}(${r.attrs.join(", ")})` : r.relation
      return `ρ[${spec}](${exprText(e.input)})`
    }
    case "product":
      return `(${exprText(e.left)} × ${exprText(e.right)})`
    case "join":
      return `(${exprText(e.left)} ⋈${e.cond ? `[${condText(e.cond)}]` : ""} ${exprText(e.right)})`
    default:
      return `(${exprText(e.left)} ${{ union: "∪", intersect: "∩", minus: "−" }[e.kind]} ${exprText(e.right)})`
  }
}

// ---------- Evaluación ----------

export class EvalError extends Error {
  constructor(message: string) {
    super(message)
    this.name = "EvalError"
  }
}
export type Step = { label: string; operator: string; table: Table; name?: string }

const rowKey = (row: Cell[]) => JSON.stringify(row)
function dedupe(rows: Cell[][]): Cell[][] {
  const seen = new Set<string>()
  return rows.filter((row) => {
    const key = rowKey(row)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
export const columnLabel = (c: Column) => c.name

function findColumn(columns: Column[], name: string, rel: string | null): number {
  const matches = columns.map((c, i) => (c.name.toLowerCase() === name.toLowerCase() && (rel == null || (c.rel ?? "").toLowerCase() === rel.toLowerCase()) ? i : -1)).filter((i) => i >= 0)
  if (matches.length === 0) throw new EvalError(`No existe el atributo ${rel ? `${rel}.` : ""}${name}. Hay: ${columns.map((c) => (c.rel ? `${c.rel}.${c.name}` : c.name)).join(", ") || "(ninguno)"}.`)
  if (matches.length > 1) throw new EvalError(`El atributo ${name} es ambiguo: está en ${matches.map((i) => columns[i].rel ?? "?").join(" y ")}; escribe Relación.${name}.`)
  return matches[0]
}

function compare(a: Cell, b: Cell, op: string): boolean {
  if (a == null || b == null) return false
  const bothNumbers = typeof a === "number" && typeof b === "number"
  if (!bothNumbers && typeof a !== typeof b) {
    // Número contra texto: se compara como texto, como hace SQLite con afinidad de columna.
    a = String(a)
    b = String(b)
  }
  const less = a < b
  const equal = a === b
  return op === "=" ? equal : op === "<>" ? !equal : op === "<" ? less : op === "<=" ? less || equal : op === ">" ? !less && !equal : !less
}

function evalCond(cond: Cond, columns: Column[], row: Cell[]): boolean {
  if (cond.kind === "and") return evalCond(cond.left, columns, row) && evalCond(cond.right, columns, row)
  if (cond.kind === "or") return evalCond(cond.left, columns, row) || evalCond(cond.right, columns, row)
  if (cond.kind === "not") return !evalCond(cond.operand, columns, row)
  const value = (o: Operand): Cell => (o.kind === "attr" ? row[findColumn(columns, o.name, o.rel)] : o.kind === "null" ? null : o.value)
  return compare(value(cond.left), value(cond.right), cond.op)
}

// Comprueba una condición contra las columnas (para avisar aunque la tabla no tenga filas).
function checkCond(cond: Cond, columns: Column[]) {
  if (cond.kind === "and" || cond.kind === "or") {
    checkCond(cond.left, columns)
    checkCond(cond.right, columns)
  } else if (cond.kind === "not") checkCond(cond.operand, columns)
  else for (const o of [cond.left, cond.right]) if (o.kind === "attr") findColumn(columns, o.name, o.rel)
}

export type Environment = Map<string, Table>
export const tableOf = (relation: Relation): Table => ({ columns: relation.columns.map((name) => ({ name, rel: relation.name })), rows: relation.rows })

export const MAX_ROWS = 5000

export function evaluate(expr: Expr, env: Environment, steps: Step[] = []): Table {
  const lookup = (name: string) => [...env.entries()].find(([key]) => key.toLowerCase() === name.toLowerCase())
  const push = (operator: string, table: Table) => {
    steps.push({ label: exprText(expr), operator, table })
    return table
  }
  switch (expr.kind) {
    case "rel": {
      const found = lookup(expr.name)
      if (!found) throw new EvalError(`No existe la relación «${expr.name}». Hay: ${[...env.keys()].join(", ")}.`)
      return found[1]
    }
    case "select": {
      const input = evaluate(expr.input, env, steps)
      checkCond(expr.cond, input.columns)
      return push("Selección σ", { columns: input.columns, rows: input.rows.filter((row) => evalCond(expr.cond, input.columns, row)) })
    }
    case "project": {
      const input = evaluate(expr.input, env, steps)
      const picks = expr.attrs.map((a) => findColumn(input.columns, a.name, a.rel))
      return push("Proyección π", { columns: picks.map((i) => input.columns[i]), rows: dedupe(input.rows.map((row) => picks.map((i) => row[i]))) })
    }
    case "rename": {
      const input = evaluate(expr.input, env, steps)
      const r = expr.rename
      let columns = input.columns.map((c) => ({ ...c }))
      if (r.map) {
        for (const [from, to] of r.map) columns[findColumn(columns, from, null)].name = to
      } else {
        if (r.attrs) {
          if (r.attrs.length !== columns.length) throw new EvalError(`ρ[${r.relation}(…)] da ${r.attrs.length} nombres y la relación tiene ${columns.length} atributos.`)
          columns = columns.map((c, i) => ({ name: r.attrs![i], rel: r.relation }))
        } else columns = columns.map((c) => ({ ...c, rel: r.relation }))
      }
      return push("Renombrado ρ", { columns, rows: input.rows })
    }
    case "product": {
      const left = evaluate(expr.left, env, steps)
      const right = evaluate(expr.right, env, steps)
      if (left.rows.length * right.rows.length > MAX_ROWS) throw new EvalError(`El producto daría ${left.rows.length * right.rows.length} filas (máximo ${MAX_ROWS}).`)
      return push("Producto cartesiano ×", { columns: [...left.columns, ...right.columns], rows: left.rows.flatMap((l) => right.rows.map((r) => [...l, ...r])) })
    }
    case "join": {
      const left = evaluate(expr.left, env, steps)
      const right = evaluate(expr.right, env, steps)
      if (expr.cond) {
        const columns = [...left.columns, ...right.columns]
        checkCond(expr.cond, columns)
        const rows = left.rows.flatMap((l) => right.rows.map((r) => [...l, ...r])).filter((row) => evalCond(expr.cond!, columns, row))
        return push("Reunión θ ⋈", { columns, rows })
      }
      // Reunión natural: se igualan los atributos que se llaman igual y aparecen una sola vez.
      const shared = left.columns.map((c, i) => ({ i, j: right.columns.findIndex((d) => d.name.toLowerCase() === c.name.toLowerCase()) })).filter((p) => p.j >= 0)
      const rightKept = right.columns.map((_, j) => j).filter((j) => !shared.some((p) => p.j === j))
      const rows: Cell[][] = []
      for (const l of left.rows)
        for (const r of right.rows) if (shared.every((p) => l[p.i] != null && l[p.i] === r[p.j])) rows.push([...l, ...rightKept.map((j) => r[j])])
      return push(shared.length ? "Reunión natural ⋈" : "Reunión natural ⋈ (sin atributos comunes: producto)", { columns: [...left.columns, ...rightKept.map((j) => right.columns[j])], rows: dedupe(rows) })
    }
    default: {
      const left = evaluate(expr.left, env, steps)
      const right = evaluate(expr.right, env, steps)
      if (left.columns.length !== right.columns.length) throw new EvalError(`Las relaciones no son compatibles: tienen ${left.columns.length} y ${right.columns.length} atributos.`)
      const rightKeys = new Set(right.rows.map(rowKey))
      const rows =
        expr.kind === "union" ? dedupe([...left.rows, ...right.rows]) : expr.kind === "intersect" ? dedupe(left.rows.filter((r) => rightKeys.has(rowKey(r)))) : dedupe(left.rows.filter((r) => !rightKeys.has(rowKey(r))))
      return push({ union: "Unión ∪", intersect: "Intersección ∩", minus: "Diferencia −" }[expr.kind], { columns: left.columns.map((c) => ({ ...c })), rows })
    }
  }
}

export type Program = { steps: Step[]; result: Table; env: Environment; error: string | null; failedAt: number | null }

// Evalúa cada línea: las que llevan «T ←» añaden una relación temporal a las siguientes.
export function runProgram(statements: Statement[], relations: Relation[]): Program {
  const env: Environment = new Map(relations.map((r) => [r.name, tableOf(r)]))
  const steps: Step[] = []
  let result: Table = { columns: [], rows: [] }
  for (const [index, statement] of statements.entries()) {
    try {
      const before = steps.length
      result = evaluate(statement.expr, env, steps)
      if (steps.length === before) steps.push({ label: exprText(statement.expr), operator: "Relación", table: result })
      if (statement.name) {
        steps[steps.length - 1].name = statement.name
        env.set(statement.name, { columns: result.columns.map((c) => ({ ...c, rel: statement.name })), rows: result.rows })
        result = env.get(statement.name)!
      }
    } catch (error) {
      if (error instanceof EvalError) return { steps, result, env, error: `Línea ${index + 1}: ${error.message}`, failedAt: index }
      throw error
    }
  }
  return { steps, result, env, error: null, failedAt: null }
}

// ---------- Traducción a SQL ----------

type Query = { select: string; distinct: boolean; from: string; where: string[]; setOp: boolean; base: boolean }
const sqlOperand = (o: Operand): string => (o.kind === "attr" ? (o.rel ? `${o.rel}.${o.name}` : o.name) : o.kind === "num" ? String(o.value) : o.kind === "str" ? `'${o.value.replace(/'/g, "''")}'` : "NULL")
const SQL_OP = { "=": "=", "<>": "<>", "<": "<", "<=": "<=", ">": ">", ">=": ">=" } as const
export function condSql(c: Cond, parent: "and" | "or" | "not" | null = null): string {
  if (c.kind === "cmp") {
    return `${sqlOperand(c.left)} ${SQL_OP[c.op]} ${sqlOperand(c.right)}`
  }
  if (c.kind === "not") return `NOT ${condSql(c.operand, "not")}`
  const text = `${condSql(c.left, c.kind)} ${c.kind === "and" ? "AND" : "OR"} ${condSql(c.right, c.kind)}`
  return parent && (parent === "not" || (parent === "and" && c.kind === "or")) ? `(${text})` : text
}

let counter = 0
const alias = () => `t${++counter}`
function render(q: Query, indent = ""): string {
  const lines = [`SELECT ${q.distinct ? "DISTINCT " : ""}${q.select}`, `FROM ${q.from}`]
  if (q.where.length) lines.push(`WHERE ${q.where.join(" AND ")}`)
  return lines.map((line, i) => (i === 0 ? line : indent + line)).join("\n")
}
// `base` = `from` ya es un elemento de FROM (una relación, con o sin alias, o una subconsulta con alias).
const body = (q: Query) => (q.setOp ? q.select : render(q, "  "))
const fromItem = (q: Query) => (q.base ? q.from : `(${body(q)}) AS ${alias()}`)
const isPlain = (q: Query) => q.select === "*" && !q.distinct && !q.setOp
function wrap(q: Query): Query {
  return q.base && isPlain(q) && q.where.length === 0 ? q : { select: "*", distinct: false, from: fromItem(q), where: [], setOp: false, base: false }
}

export type SqlContext = { isBase: (name: string) => boolean; columnsOf: (expr: Expr) => string[] }
function build(e: Expr, schema: SqlContext): Query {
  switch (e.kind) {
    case "rel":
      return { select: "*", distinct: false, from: e.name, where: [], setOp: false, base: true }
    case "select": {
      const q = build(e.input, schema)
      const target = isPlain(q) ? q : wrap(q)
      return { ...target, where: [...target.where, condSql(e.cond)], base: false }
    }
    case "project": {
      const q = build(e.input, schema)
      const target = isPlain(q) ? q : wrap(q)
      return { ...target, select: e.attrs.map(attrText).join(", "), distinct: true, base: false }
    }
    case "rename": {
      const q = build(e.input, schema)
      const r = e.rename
      if (r.map) {
        const renamed = new Map(r.map.map(([from, to]) => [from.toLowerCase(), to]))
        const select = schema.columnsOf(e.input).map((name) => (renamed.has(name.toLowerCase()) ? `${name} AS ${renamed.get(name.toLowerCase())}` : name))
        return { select: select.join(", "), distinct: false, from: fromItem(q), where: [], setOp: false, base: false }
      }
      if (r.attrs) {
        const select = schema.columnsOf(e.input).map((name, i) => `${name} AS ${r.attrs![i]}`)
        return { select: "*", distinct: false, from: `(SELECT ${select.join(", ")} FROM ${fromItem(q)}) AS ${r.relation}`, where: [], setOp: false, base: true }
      }
      return { select: "*", distinct: false, from: q.base && q.from.indexOf(" ") < 0 ? `${q.from} AS ${r.relation}` : `(${body(q)}) AS ${r.relation}`, where: [], setOp: false, base: true }
    }
    case "product": {
      const l = build(e.left, schema)
      const r = build(e.right, schema)
      return { select: "*", distinct: false, from: `${fromItem(l)} CROSS JOIN ${fromItem(r)}`, where: [], setOp: false, base: false }
    }
    case "join": {
      const l = build(e.left, schema)
      const r = build(e.right, schema)
      const join = e.cond ? `${fromItem(l)} JOIN ${fromItem(r)} ON ${condSql(e.cond)}` : `${fromItem(l)} NATURAL JOIN ${fromItem(r)}`
      // La reunión natural de SQL no quita filas repetidas, pero el álgebra relacional sí.
      return { select: "*", distinct: !e.cond, from: join, where: [], setOp: false, base: false }
    }
    default: {
      const l = build(e.left, schema)
      const r = build(e.right, schema)
      const keyword = { union: "UNION", intersect: "INTERSECT", minus: "EXCEPT" }[e.kind]
      return { select: `${render(l)}\n${keyword}\n${render(r)}`, distinct: false, from: "", where: [], setOp: true, base: false }
    }
  }
}

// Consulta SQL de una expresión. `schema` dice si un nombre es una relación base y cuáles son los atributos de una expresión.
export function toSql(expr: Expr, schema: SqlContext): string {
  counter = 0
  const q = build(expr, schema)
  return q.setOp ? q.select : render(q)
}
