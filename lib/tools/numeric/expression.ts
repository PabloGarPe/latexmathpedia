// Intérprete de expresiones de `x` (o de `x` e `y`, para las EDOs) para las herramientas de métodos numéricos.
// Se escribe a mano porque lo que hace falta es pequeño y concreto: evaluar f(x) y f′(x) *exactas*
// (derivación automática con números duales, no diferencias finitas) y dar el LaTeX de la función. Las
// librerías de expresiones que lo resolverían (mathjs) pesan cientos de KB; `expr-eval` no deriva y está
// sin mantenimiento. No usa `eval` ni `Function`: analiza el texto a un árbol y lo recorre.
//
// Sintaxis: + − * / ^ (potencia, asocia a la derecha), paréntesis, multiplicación implícita (`2x`,
// `3(x+1)`, `x sin(x)`), decimales con coma o punto, constantes `pi` y `e`, y las funciones sin, cos, tan,
// asin, acos, atan, sinh, cosh, tanh, exp, ln (también `log`), log10, log2, sqrt, cbrt y abs.

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export type Node =
  | { type: "num"; value: number }
  // `x` e `y` (o `y1`, `y2`… en `ode-systems.ts`, que las sustituye antes de evaluar); la derivación simbólica (`symbolic.ts`) puede poner otro nombre (`u`, `z`) para el LaTeX.
  | { type: "var"; name: string }
  | { type: "const"; name: "pi" | "e" }
  | { type: "neg"; arg: Node }
  | { type: "bin"; op: "+" | "-" | "*" | "/" | "^"; left: Node; right: Node; implicit?: boolean }
  | { type: "call"; name: FunctionName; arg: Node }

export const FUNCTIONS = ["sin", "cos", "tan", "asin", "acos", "atan", "sinh", "cosh", "tanh", "exp", "ln", "log10", "log2", "sqrt", "cbrt", "abs"] as const
export type FunctionName = (typeof FUNCTIONS)[number]
const ALIASES: Record<string, FunctionName> = { log: "ln", arcsin: "asin", arccos: "acos", arctan: "atan", raiz: "sqrt" }

type Token = { kind: "num"; value: number } | { kind: "id"; name: string } | { kind: "op"; op: string }

function tokenize(text: string): Parsed<Token[]> {
  const tokens: Token[] = []
  let i = 0
  while (i < text.length) {
    const char = text[i]
    if (/\s/.test(char)) {
      i++
    } else if (/[0-9.,]/.test(char)) {
      const match = /^(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)?/.exec(text.slice(i))
      if (!match) return { ok: false, error: `Número mal escrito cerca de «${text.slice(i, i + 6)}».` }
      // «2e» (el número e) no es notación científica: el exponente solo vale si le siguen cifras.
      tokens.push({ kind: "num", value: Number(match[0].replace(",", ".")) })
      i += match[0].length
    } else if (/[a-zA-Zπ]/.test(char)) {
      const match = /^[a-zA-Zπ][a-zA-Z0-9π]*/.exec(text.slice(i))!
      tokens.push({ kind: "id", name: match[0].toLowerCase() })
      i += match[0].length
    } else if ("+-*/^()".includes(char) || char === "−" || char === "·" || char === "×" || char === "÷") {
      tokens.push({ kind: "op", op: char === "−" ? "-" : char === "·" || char === "×" ? "*" : char === "÷" ? "/" : char })
      i++
    } else {
      return { ok: false, error: `No entiendo el carácter «${char}».` }
    }
  }
  return { ok: true, value: tokens }
}

class Parser {
  private position = 0
  private readonly tokens: Token[]
  private readonly variables: readonly string[]
  constructor(tokens: Token[], variables: readonly string[]) {
    this.tokens = tokens
    this.variables = variables
  }

  parse(): Node {
    const node = this.expression()
    if (this.position < this.tokens.length) throw new SyntaxError(`Sobra «${describe(this.tokens[this.position])}» en la expresión.`)
    return node
  }

  private peek(): Token | undefined {
    return this.tokens[this.position]
  }

  private isOp(op: string) {
    const token = this.peek()
    return token?.kind === "op" && token.op === op
  }

  // suma → producto (('+'|'-') producto)*
  private expression(): Node {
    let left = this.term()
    while (this.isOp("+") || this.isOp("-")) {
      const op = (this.tokens[this.position++] as { op: "+" | "-" }).op
      left = { type: "bin", op, left, right: this.term() }
    }
    return left
  }

  // producto → unario (('*'|'/'|implícito) unario)*
  private term(): Node {
    let left = this.unary()
    for (;;) {
      if (this.isOp("*") || this.isOp("/")) {
        const op = (this.tokens[this.position++] as { op: "*" | "/" }).op
        left = { type: "bin", op, left, right: this.unary() }
      } else if (this.startsOperand()) {
        left = { type: "bin", op: "*", left, right: this.unary(), implicit: true }
      } else {
        return left
      }
    }
  }

  // ¿Empieza aquí un operando sin operador delante? (`2x`, `)(`, `x sin(x)`)
  private startsOperand() {
    const token = this.peek()
    return token != null && (token.kind === "num" || token.kind === "id" || (token.kind === "op" && token.op === "("))
  }

  // unario → ('-'|'+') unario | potencia. El menos pesa menos que la potencia: −x^2 = −(x^2).
  private unary(): Node {
    if (this.isOp("-")) {
      this.position++
      return { type: "neg", arg: this.unary() }
    }
    if (this.isOp("+")) {
      this.position++
      return this.unary()
    }
    return this.power()
  }

  // potencia → atom ('^' unario)?  (asocia a la derecha y admite 2^-1)
  private power(): Node {
    const base = this.atom()
    if (this.isOp("^")) {
      this.position++
      return { type: "bin", op: "^", left: base, right: this.unary() }
    }
    return base
  }

  private atom(): Node {
    const token = this.peek()
    if (!token) throw new SyntaxError("La expresión termina antes de tiempo: falta un valor.")
    this.position++
    if (token.kind === "num") return { type: "num", value: token.value }
    if (token.kind === "op") {
      if (token.op !== "(") throw new SyntaxError(`No esperaba «${token.op}» aquí.`)
      const inner = this.expression()
      if (!this.isOp(")")) throw new SyntaxError("Falta cerrar un paréntesis.")
      this.position++
      return inner
    }
    const name: string = Object.hasOwn(ALIASES, token.name) ? ALIASES[token.name] : token.name
    if (this.variables.includes(name)) return { type: "var", name }
    if (name === "pi" || name === "π") return { type: "const", name: "pi" }
    if (name === "e") return { type: "const", name: "e" }
    if ((FUNCTIONS as readonly string[]).includes(name)) {
      if (!this.isOp("(")) throw new SyntaxError(`«${token.name}» es una función: escríbela con paréntesis, por ejemplo ${token.name}(x).`)
      this.position++
      const arg = this.expression()
      if (!this.isOp(")")) throw new SyntaxError("Falta cerrar un paréntesis.")
      this.position++
      return { type: "call", name: name as FunctionName, arg }
    }
    const variables = this.variables.length > 1 ? `Las variables son ${this.variables.join(this.variables.length > 2 ? ", " : " e ")}` : "La variable es x"
    throw new SyntaxError(`No conozco «${token.name}». ${variables}; las constantes, pi y e.`)
  }
}

function describe(token: Token) {
  return token.kind === "num" ? String(token.value) : token.kind === "id" ? token.name : token.op
}

// Número dual: valor y derivada.
export type Dual = { v: number; d: number }

export const constant = (v: number): Dual => ({ v, d: 0 })

function applyFunction(name: FunctionName, a: Dual): Dual {
  const { v, d } = a
  switch (name) {
    case "sin": return { v: Math.sin(v), d: Math.cos(v) * d }
    case "cos": return { v: Math.cos(v), d: -Math.sin(v) * d }
    case "tan": return { v: Math.tan(v), d: (d / Math.cos(v) ** 2) }
    case "asin": return { v: Math.asin(v), d: d / Math.sqrt(1 - v * v) }
    case "acos": return { v: Math.acos(v), d: -d / Math.sqrt(1 - v * v) }
    case "atan": return { v: Math.atan(v), d: d / (1 + v * v) }
    case "sinh": return { v: Math.sinh(v), d: Math.cosh(v) * d }
    case "cosh": return { v: Math.cosh(v), d: Math.sinh(v) * d }
    case "tanh": return { v: Math.tanh(v), d: d * (1 - Math.tanh(v) ** 2) }
    case "exp": return { v: Math.exp(v), d: Math.exp(v) * d }
    case "ln": return { v: Math.log(v), d: d / v }
    case "log10": return { v: Math.log10(v), d: d / (v * Math.LN10) }
    case "log2": return { v: Math.log2(v), d: d / (v * Math.LN2) }
    case "sqrt": return { v: Math.sqrt(v), d: d / (2 * Math.sqrt(v)) }
    case "cbrt": return { v: Math.cbrt(v), d: d / (3 * Math.cbrt(v) ** 2) }
    case "abs": return { v: Math.abs(v), d: Math.sign(v) * d }
  }
}

export function evaluate(node: Node, x: Dual, y: Dual = constant(0)): Dual {
  switch (node.type) {
    case "num": return constant(node.value)
    case "var": return node.name === "x" ? x : y
    case "const": return constant(node.name === "pi" ? Math.PI : Math.E)
    case "neg": {
      const a = evaluate(node.arg, x, y)
      return { v: -a.v, d: -a.d }
    }
    case "call": return applyFunction(node.name, evaluate(node.arg, x, y))
    case "bin": {
      const a = evaluate(node.left, x, y)
      const b = evaluate(node.right, x, y)
      switch (node.op) {
        case "+": return { v: a.v + b.v, d: a.d + b.d }
        case "-": return { v: a.v - b.v, d: a.d - b.d }
        case "*": return { v: a.v * b.v, d: a.d * b.v + a.v * b.d }
        case "/": return { v: a.v / b.v, d: (a.d * b.v - a.v * b.d) / (b.v * b.v) }
        case "^": {
          const v = Math.pow(a.v, b.v)
          // Exponente constante: b·a^(b−1)·a′; si no, a^b·(b′·ln a + b·a′/a).
          const d = b.d === 0 ? (a.d === 0 ? 0 : b.v * Math.pow(a.v, b.v - 1) * a.d) : v * (b.d * Math.log(a.v) + (b.v * a.d) / a.v)
          return { v, d }
        }
      }
    }
  }
}

// --- LaTeX ---------------------------------------------------------------------------------------

const PRECEDENCE = { "+": 1, "-": 1, "*": 2, "/": 2, neg: 3, "^": 4 } as const

function precedence(node: Node): number {
  if (node.type === "bin") return PRECEDENCE[node.op]
  if (node.type === "neg") return PRECEDENCE.neg
  return 5
}

const TEX_FUNCTIONS: Partial<Record<FunctionName, string>> = {
  sin: "\\sin", cos: "\\cos", tan: "\\tan", asin: "\\arcsin", acos: "\\arccos", atan: "\\arctan", sinh: "\\sinh", cosh: "\\cosh", tanh: "\\tanh", ln: "\\ln", log10: "\\log_{10}", log2: "\\log_{2}",
}

const texNumberLiteral = (value: number) => String(value).replace(".", "{,}")

export function tex(node: Node): string {
  const wrap = (child: Node, minimum: number) => (precedence(child) < minimum ? `\\left(${tex(child)}\\right)` : tex(child))
  switch (node.type) {
    case "num": return texNumberLiteral(node.value)
    case "var": return node.name
    case "const": return node.name === "pi" ? "\\pi" : "e"
    // −2x no necesita paréntesis (el menos afecta a todo el producto); −(x+1) sí.
    case "neg": return `-${wrap(node.arg, PRECEDENCE["*"])}`
    case "call":
      if (node.name === "sqrt") return `\\sqrt{${tex(node.arg)}}`
      if (node.name === "cbrt") return `\\sqrt[3]{${tex(node.arg)}}`
      if (node.name === "abs") return `\\left|${tex(node.arg)}\\right|`
      if (node.name === "exp") return `e^{${tex(node.arg)}}`
      return `${TEX_FUNCTIONS[node.name]}\\left(${tex(node.arg)}\\right)`
    case "bin": {
      const p = PRECEDENCE[node.op]
      switch (node.op) {
        case "+": return `${tex(node.left)}+${wrap(node.right, p)}`
        case "-": return `${tex(node.left)}-${wrap(node.right, p + 1)}`
        case "*": {
          const left = wrap(node.left, p)
          // El producto es asociativo: x·(2y) no necesita paréntesis.
          const right = wrap(node.right, p)
          // «2x» y «3(x+1)» se ven mejor sin punto; entre números sí hace falta.
          return node.implicit && node.right.type !== "num" ? `${left}${right}` : `${left}\\cdot ${right}`
        }
        case "/": return `\\frac{${tex(node.left)}}{${tex(node.right)}}`
        case "^": return `${wrap(node.left, 5)}^{${tex(node.right)}}`
      }
    }
  }
}

// --- API -------------------------------------------------------------------------------------------

export type CompiledFunction = {
  // f(x)
  value: (x: number) => number
  // f(x) y f′(x) a la vez.
  withDerivative: (x: number) => { value: number; derivative: number }
  tex: string
}

export function parseExpression(text: string, variables: readonly string[], empty: string): Parsed<Node> {
  if (text.trim() === "") return { ok: false, error: empty }
  if (text.length > 300) return { ok: false, error: "La expresión es demasiado larga." }
  const tokens = tokenize(text)
  if (!tokens.ok) return tokens
  try {
    return { ok: true, value: new Parser(tokens.value, variables).parse() }
  } catch (error) {
    return { ok: false, error: error instanceof SyntaxError ? error.message : "No se pudo interpretar la expresión." }
  }
}

export function compileFunction(text: string): Parsed<CompiledFunction> {
  const parsed = parseExpression(text, ["x"], "Escribe una función de x, por ejemplo x^2 - 2.")
  if (!parsed.ok) return parsed
  const node = parsed.value
  return {
    ok: true,
    value: {
      value: (x) => evaluate(node, { v: x, d: 1 }).v,
      withDerivative: (x) => {
        const result = evaluate(node, { v: x, d: 1 })
        return { value: result.v, derivative: result.d }
      },
      tex: tex(node),
    },
  }
}

export type CompiledField = {
  value: (x: number, y: number) => number
  // f, ∂f/∂x y ∂f/∂y exactas (dos pasadas con números duales).
  partials: (x: number, y: number) => { value: number; dx: number; dy: number }
  tex: string
  node: Node
}

export function fieldFromNode(node: Node): CompiledField {
  return {
    value: (x, y) => evaluate(node, constant(x), constant(y)).v,
    partials: (x, y) => {
      const alongX = evaluate(node, { v: x, d: 1 }, constant(y))
      return { value: alongX.v, dx: alongX.d, dy: evaluate(node, constant(x), { v: y, d: 1 }).d }
    },
    tex: tex(node),
    node,
  }
}

// f(x, y), para la ecuación y′ = f(x, y).
export function compileField(text: string, empty = "Escribe f(x, y), por ejemplo x - y."): Parsed<CompiledField> {
  const parsed = parseExpression(text, ["x", "y"], empty)
  return parsed.ok ? { ok: true, value: fieldFromNode(parsed.value) } : parsed
}

// Una función solo de x, con el mismo tipo que un campo (no depende de y).
export function compileOfX(text: string, empty = "Escribe una función de x."): Parsed<CompiledField> {
  const parsed = parseExpression(text, ["x"], empty)
  return parsed.ok ? { ok: true, value: fieldFromNode(parsed.value) } : parsed
}

// El árbol con cada variable sustituida por lo que diga `replace`.
export function replaceVariables(node: Node, replace: (name: string) => Node): Node {
  switch (node.type) {
    case "var": return replace(node.name)
    case "neg": return { ...node, arg: replaceVariables(node.arg, replace) }
    case "call": return { ...node, arg: replaceVariables(node.arg, replace) }
    case "bin": return { ...node, left: replaceVariables(node.left, replace), right: replaceVariables(node.right, replace) }
    default: return node
  }
}

// En las EDOs la variable independiente se llama t: se lee como x sin tocar «tan», «sqrt» o «atan».
export const timeToX = (text: string) => text.replace(/(?<![a-z])t(?![a-z])/gi, "x")

// f(t, y): como `compileField`, pero escribiendo t.
export function compileTimeField(text: string, empty = "Escribe f(t, y), por ejemplo t - y."): Parsed<CompiledField> {
  const field = compileField(timeToX(text), empty)
  if (!field.ok) return field
  const renamed = replaceVariables(field.value.node, (name) => ({ type: "var", name: name === "x" ? "t" : name }))
  return { ok: true, value: { ...field.value, tex: tex(renamed) } }
}
