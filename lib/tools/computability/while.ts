// Programas While: lectura del texto, ejecución paso a paso con límite de pasos y tabla de la función que
// computan. Puro y sin framework. Los números son naturales (la resta es truncada: 3 − 5 = 0).
//
// Sintaxis admitida (las variantes de cada símbolo son equivalentes):
//   V := 0 | n | W | W + n | W + U | W − n | W − U | W * U      (también ←, <- o =)
//   while A ≠ 0 do … od                                          (≠, !=, <>, >, =, <, ≤, ≥ entre dos átomos)
//   if A ≠ 0 then … [else …] fi
// Un átomo es una variable o un número. Se acaba con `od`, `end`, `done` o `endwhile` (while) y con `fi`,
// `end` o `endif` (if). Los comentarios van tras `#` o `//`. El `;` es opcional.

export type Atom = { k: "var"; name: string } | { k: "num"; n: number }
export type Expr = { k: "atom"; a: Atom } | { k: "add" | "sub" | "mul"; a: Atom; b: Atom }
export type CondOp = "ne" | "eq" | "lt" | "le" | "gt" | "ge"
export type Cond = { op: CondOp; a: Atom; b: Atom }
export type Stmt =
  | { t: "assign"; target: string; expr: Expr; line: number }
  | { t: "while"; cond: Cond; body: Stmt[]; line: number }
  | { t: "if"; cond: Cond; then: Stmt[]; else: Stmt[]; line: number }

export type Program = { body: Stmt[]; variables: string[] }
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export const MAX_PROGRAM_SIZE = 600
const MAX_DEPTH = 40
export const MAX_VALUE = Number.MAX_SAFE_INTEGER

const SUBSCRIPTS = "₀₁₂₃₄₅₆₇₈₉"

// `x1`, `X_1`, `X₁` y `x_1` son la misma variable; `y` e `Y` también.
export function canonicalName(raw: string): string {
  let out = ""
  for (const ch of raw) {
    const sub = SUBSCRIPTS.indexOf(ch)
    if (sub >= 0) out += String(sub)
    else if (ch !== "_") out += ch.toUpperCase()
  }
  return out
}

const KEYWORDS = new Set(["while", "do", "od", "end", "done", "endwhile", "if", "then", "else", "fi", "endif"])

type Token = { kind: "id" | "num" | "sym" | "eof"; text: string; line: number; col: number }

function tokenize(source: string): Parsed<Token[]> {
  const tokens: Token[] = []
  let line = 1
  let col = 1
  let i = 0
  const text = source.replace(/\r\n?/g, "\n")
  const advance = (count: number) => {
    for (let k = 0; k < count; k++) {
      if (text[i] === "\n") {
        line++
        col = 1
      } else col++
      i++
    }
  }
  const SYMBOLS = [":=", "<-", "<>", "!=", "==", "<=", ">=", "←", "≠", "≤", "≥", "−", "·", "×", "=", "<", ">", "+", "-", "*", ";"]
  while (i < text.length) {
    const ch = text[i]
    if (/\s/.test(ch)) {
      advance(1)
      continue
    }
    if (ch === "#" || text.startsWith("//", i)) {
      while (i < text.length && text[i] !== "\n") advance(1)
      continue
    }
    const startLine = line
    const startCol = col
    const sub = /^[A-Za-z][A-Za-z0-9_₀-₉]*/.exec(text.slice(i))
    if (sub) {
      tokens.push({ kind: "id", text: sub[0], line: startLine, col: startCol })
      advance(sub[0].length)
      continue
    }
    const num = /^\d+/.exec(text.slice(i))
    if (num) {
      tokens.push({ kind: "num", text: num[0], line: startLine, col: startCol })
      advance(num[0].length)
      continue
    }
    const symbol = SYMBOLS.find((s) => text.startsWith(s, i))
    if (!symbol) return { ok: false, error: `Línea ${line}, columna ${col}: no entiendo el carácter «${ch}».` }
    tokens.push({ kind: "sym", text: symbol, line: startLine, col: startCol })
    advance(symbol.length)
  }
  tokens.push({ kind: "eof", text: "", line, col })
  return { ok: true, value: tokens }
}

class ParseFailure {
  message: string
  constructor(message: string) {
    this.message = message
  }
}

const ASSIGN = new Set([":=", "←", "<-", "="])
const COMPARISONS: Record<string, CondOp> = { "≠": "ne", "!=": "ne", "<>": "ne", "=": "eq", "==": "eq", "<": "lt", "<=": "le", "≤": "le", ">": "gt", ">=": "ge", "≥": "ge" }

export function parseProgram(source: string): Parsed<Program> {
  const lexed = tokenize(source)
  if (!lexed.ok) return lexed
  const tokens = lexed.value
  let pos = 0
  const variables: string[] = []
  let size = 0

  const peek = () => tokens[pos]
  const where = (token: Token) => `Línea ${token.line}, columna ${token.col}`
  const fail = (token: Token, message: string): never => {
    throw new ParseFailure(`${where(token)}: ${message}`)
  }
  const isWord = (token: Token, ...words: string[]) => token.kind === "id" && words.includes(token.text.toLowerCase())
  const describe = (token: Token) => (token.kind === "eof" ? "el final del programa" : `«${token.text}»`)
  const addVariable = (name: string) => {
    if (!variables.includes(name)) variables.push(name)
  }
  const variable = (token: Token): string => {
    if (token.kind !== "id" || KEYWORDS.has(token.text.toLowerCase())) fail(token, `se esperaba una variable y hay ${describe(token)}.`)
    const name = canonicalName(token.text)
    addVariable(name)
    return name
  }
  const atom = (): Atom => {
    const token = peek()
    if (token.kind === "num") {
      pos++
      const n = Number(token.text)
      if (!Number.isSafeInteger(n)) fail(token, "el número es demasiado grande.")
      return { k: "num", n }
    }
    pos++
    return { k: "var", name: variable(token) }
  }
  const condition = (): Cond => {
    const a = atom()
    const token = peek()
    const op = token.kind === "sym" ? COMPARISONS[token.text] : undefined
    if (!op) return fail(token, `se esperaba una comparación (≠, =, <, >, ≤ o ≥) y hay ${describe(token)}.`)
    pos++
    return { op, a, b: atom() }
  }
  const expression = (): Expr => {
    const a = atom()
    const token = peek()
    if (token.kind === "sym" && ["+", "-", "−", "*", "·", "×"].includes(token.text)) {
      pos++
      const b = atom()
      return { k: token.text === "+" ? "add" : token.text === "-" || token.text === "−" ? "sub" : "mul", a, b }
    }
    return { k: "atom", a }
  }
  const closes = (token: Token, words: string[]) => isWord(token, ...words)

  const block = (closers: string[], depth: number): Stmt[] => {
    if (depth > MAX_DEPTH) fail(peek(), `hay demasiados bloques anidados (el máximo es ${MAX_DEPTH}).`)
    const body: Stmt[] = []
    for (;;) {
      const token = peek()
      if (token.kind === "sym" && token.text === ";") {
        pos++
        continue
      }
      if (token.kind === "eof" || closes(token, closers)) return body
      if (++size > MAX_PROGRAM_SIZE) fail(token, `el programa tiene más de ${MAX_PROGRAM_SIZE} comandos.`)
      if (isWord(token, "while")) {
        pos++
        const cond = condition()
        if (!isWord(peek(), "do")) fail(peek(), `falta «do» tras la condición del while y hay ${describe(peek())}.`)
        pos++
        const inner = block(["od", "end", "done", "endwhile"], depth + 1)
        if (peek().kind === "eof") fail(peek(), `el while de la línea ${token.line} no se cierra: falta «od».`)
        pos++
        body.push({ t: "while", cond, body: inner, line: token.line })
      } else if (isWord(token, "if")) {
        pos++
        const cond = condition()
        if (!isWord(peek(), "then")) fail(peek(), `falta «then» tras la condición del if y hay ${describe(peek())}.`)
        pos++
        const then = block(["else", "fi", "end", "endif"], depth + 1)
        let otherwise: Stmt[] = []
        if (isWord(peek(), "else")) {
          pos++
          otherwise = block(["fi", "end", "endif"], depth + 1)
        }
        if (peek().kind === "eof") fail(peek(), `el if de la línea ${token.line} no se cierra: falta «fi».`)
        pos++
        body.push({ t: "if", cond, then, else: otherwise, line: token.line })
      } else if (token.kind === "id" && KEYWORDS.has(token.text.toLowerCase())) {
        fail(token, `«${token.text}» no cierra ningún bloque.`)
      } else {
        const target = variable(token)
        pos++
        const arrow = peek()
        if (!(arrow.kind === "sym" && ASSIGN.has(arrow.text))) fail(arrow, `se esperaba «:=» tras ${target} y hay ${describe(arrow)}.`)
        pos++
        body.push({ t: "assign", target, expr: expression(), line: token.line })
      }
    }
  }

  try {
    const body = block([], 0)
    const stray = peek()
    if (stray.kind !== "eof") fail(stray, `«${stray.text}» no cierra ningún bloque.`)
    return { ok: true, value: { body, variables } }
  } catch (error) {
    if (error instanceof ParseFailure) return { ok: false, error: error.message }
    throw error
  }
}

// Texto de una condición, un átomo o una expresión en la forma canónica.
const atomText = (a: Atom) => (a.k === "var" ? a.name : String(a.n))
const OPERATOR_TEXT: Record<CondOp, string> = { ne: "≠", eq: "=", lt: "<", le: "≤", gt: ">", ge: "≥" }
export const conditionText = (cond: Cond) => `${atomText(cond.a)} ${OPERATOR_TEXT[cond.op]} ${atomText(cond.b)}`
export function exprText(expr: Expr): string {
  if (expr.k === "atom") return atomText(expr.a)
  return `${atomText(expr.a)} ${expr.k === "add" ? "+" : expr.k === "sub" ? "−" : "·"} ${atomText(expr.b)}`
}
export const assignText = (target: string, expr: Expr) => `${target} := ${exprText(expr)}`

// Programa en la forma canónica, con sangría; `indent` son los espacios por nivel.
export function formatProgram(body: Stmt[], indent = 2): string {
  const lines: string[] = []
  const walk = (stmts: Stmt[], level: number) => {
    const pad = " ".repeat(indent * level)
    for (const stmt of stmts) {
      if (stmt.t === "assign") lines.push(`${pad}${assignText(stmt.target, stmt.expr)}`)
      else if (stmt.t === "while") {
        lines.push(`${pad}while ${conditionText(stmt.cond)} do`)
        walk(stmt.body, level + 1)
        lines.push(`${pad}od`)
      } else {
        lines.push(`${pad}if ${conditionText(stmt.cond)} then`)
        walk(stmt.then, level + 1)
        if (stmt.else.length) {
          lines.push(`${pad}else`)
          walk(stmt.else, level + 1)
        }
        lines.push(`${pad}fi`)
      }
    }
  }
  walk(body, 0)
  return lines.join("\n")
}

// ¿Usa solo los cuatro comandos básicos (V := 0, V := V + 1, V := V − 1 y while V ≠ 0)?
export function isCore(body: Stmt[]): boolean {
  return body.every((stmt) => {
    if (stmt.t === "if") return false
    if (stmt.t === "while") return stmt.cond.op === "ne" && stmt.cond.a.k === "var" && stmt.cond.b.k === "num" && stmt.cond.b.n === 0 && isCore(stmt.body)
    const { target, expr } = stmt
    if (expr.k === "atom") return expr.a.k === "num" && expr.a.n === 0
    return (expr.k === "add" || expr.k === "sub") && expr.a.k === "var" && expr.a.name === target && expr.b.k === "num" && expr.b.n === 1
  })
}

export type RunStep = {
  // Número de paso (1 es el primero).
  n: number
  line: number
  kind: "assign" | "test"
  text: string
  // En un test: ¿se cumple la condición?
  holds?: boolean
  // Valores de las variables (en el orden de `RunResult.variables`) después del paso.
  values: number[]
}

export type RunResult = {
  status: "halted" | "limit" | "error"
  error?: string
  steps: number
  // Variables (todas las del programa más las de entrada) y su valor final.
  variables: string[]
  final: number[]
  trace: RunStep[]
  // La traza se cortó al llegar a `maxTrace` pasos.
  traceCut: boolean
}

class StopRun {
  reason: "limit" | "error"
  message: string
  constructor(reason: "limit" | "error", message = "") {
    this.reason = reason
    this.message = message
  }
}

export const MAX_STEPS = 200000
export const MAX_TRACE = 2000

// Ejecuta el programa con las variables de `inputs` ya cargadas (el resto vale 0). Para tras `maxSteps` pasos:
// cada asignación y cada evaluación de una condición cuentan como uno.
export function runProgram(program: Program, inputs: Record<string, number>, maxSteps: number, options: { trace?: boolean; maxTrace?: number } = {}): RunResult {
  const variables = [...program.variables]
  for (const name of Object.keys(inputs)) if (!variables.includes(name)) variables.push(name)
  const index = new Map(variables.map((name, i) => [name, i]))
  const values = variables.map((name) => inputs[name] ?? 0)
  const trace: RunStep[] = []
  const wantTrace = options.trace ?? false
  const maxTrace = options.maxTrace ?? MAX_TRACE
  let steps = 0
  let traceCut = false

  const read = (a: Atom) => (a.k === "num" ? a.n : values[index.get(a.name)!])
  const tick = (line: number, kind: RunStep["kind"], text: string, holds?: boolean) => {
    steps++
    if (wantTrace) {
      if (trace.length < maxTrace) trace.push({ n: steps, line, kind, text, holds, values: [...values] })
      else traceCut = true
    }
  }
  const evaluate = (expr: Expr): number => {
    if (expr.k === "atom") return read(expr.a)
    const a = read(expr.a)
    const b = read(expr.b)
    const result = expr.k === "add" ? a + b : expr.k === "sub" ? Math.max(0, a - b) : a * b
    if (result > MAX_VALUE) throw new StopRun("error", `Un valor supera ${MAX_VALUE.toLocaleString("es-ES")}: el intérprete trabaja con enteros de hasta 2⁵³.`)
    return result
  }
  const holds = (cond: Cond) => {
    const a = read(cond.a)
    const b = read(cond.b)
    return cond.op === "ne" ? a !== b : cond.op === "eq" ? a === b : cond.op === "lt" ? a < b : cond.op === "le" ? a <= b : cond.op === "gt" ? a > b : a >= b
  }
  const run = (body: Stmt[]) => {
    for (const stmt of body) {
      if (stmt.t === "assign") {
        if (steps >= maxSteps) throw new StopRun("limit")
        values[index.get(stmt.target)!] = evaluate(stmt.expr)
        tick(stmt.line, "assign", assignText(stmt.target, stmt.expr))
      } else if (stmt.t === "while") {
        for (;;) {
          if (steps >= maxSteps) throw new StopRun("limit")
          const result = holds(stmt.cond)
          tick(stmt.line, "test", `while ${conditionText(stmt.cond)}`, result)
          if (!result) break
          run(stmt.body)
        }
      } else {
        if (steps >= maxSteps) throw new StopRun("limit")
        const result = holds(stmt.cond)
        tick(stmt.line, "test", `if ${conditionText(stmt.cond)}`, result)
        run(result ? stmt.then : stmt.else)
      }
    }
  }

  let status: RunResult["status"] = "halted"
  let error: string | undefined
  try {
    run(program.body)
  } catch (failure) {
    if (!(failure instanceof StopRun)) throw failure
    status = failure.reason
    error = failure.reason === "error" ? failure.message : undefined
  }
  return { status, error, steps, variables, final: values, trace, traceCut }
}

export type FunctionRow = { inputs: number[]; status: RunResult["status"]; output: number | null; steps: number }

// Tabla de la función que computa el programa: `inputNames` son las variables de entrada en orden y
// `output` la de salida. Recorre las tuplas de `0..range` de cada entrada, hasta `maxRows` filas.
export function functionTable(program: Program, inputNames: string[], output: string, range: number, maxSteps: number, maxRows = 64): FunctionRow[] {
  const rows: FunctionRow[] = []
  const tuple = new Array<number>(inputNames.length).fill(0)
  const outputName = canonicalName(output)
  for (;;) {
    const inputs: Record<string, number> = {}
    inputNames.forEach((name, i) => (inputs[name] = tuple[i]))
    const result = runProgram(program, inputs, maxSteps)
    const at = result.variables.indexOf(outputName)
    rows.push({ inputs: [...tuple], status: result.status, output: result.status === "halted" ? (at >= 0 ? result.final[at] : 0) : null, steps: result.steps })
    if (rows.length >= maxRows) return rows
    // El último dígito es el que más rápido cambia.
    let k = tuple.length - 1
    while (k >= 0 && tuple[k] === range) tuple[k--] = 0
    if (k < 0) return rows
    tuple[k]++
  }
}
