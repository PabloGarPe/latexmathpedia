// Derivación simbólica sobre el árbol de `expression.ts`, con una simplificación ligera: lo justo para que
// ∂M/∂y o el resultado de un cambio de variable se lean como los escribiría el alumno (`3x+2y`, no
// `0·y+3x·1`). No es un sistema de álgebra: no factoriza ni cancela fracciones.

import { tex, type FunctionName, type Node } from "./expression.ts"

export const num = (value: number): Node => ({ type: "num", value })
export const variable = (name: string): Node => ({ type: "var", name })

const isNum = (node: Node, value?: number) => node.type === "num" && (value == null || node.value === value)

export function neg(arg: Node): Node {
  if (arg.type === "num") return num(-arg.value)
  if (arg.type === "neg") return arg.arg
  return { type: "neg", arg }
}

// Precisión al sumar o multiplicar números decimales: 0,1 + 0,2 = 0,3, no 0,30000000000000004.
const tidy = (value: number) => Number(value.toPrecision(12))

const rawBin = (op: "+" | "-" | "*", left: Node, right: Node): Node =>
  op === "*" ? { type: "bin", op, left, right, implicit: !startsWithNumber(right) } : { type: "bin", op, left, right }

// «2·3^x» necesita el punto: sin él se leería 23^x.
function startsWithNumber(node: Node): boolean {
  if (node.type === "num") return true
  if (node.type === "bin" && (node.op === "^" || node.op === "*")) return startsWithNumber(node.left)
  return false
}

// --- Sumas: términos semejantes ------------------------------------------------------------------

type Term = { coefficient: number; rest: Node | null }

// Separa el número que multiplica a un término: 3x²y → (3, x²y).
function splitTerm(node: Node): Term {
  if (node.type === "num") return { coefficient: node.value, rest: null }
  if (node.type === "bin" && node.op === "*" && node.left.type === "num") return { coefficient: node.left.value, rest: node.right }
  return { coefficient: 1, rest: node }
}

function sumTerms(node: Node, sign: 1 | -1, into: Term[]) {
  if (node.type === "bin" && (node.op === "+" || node.op === "-")) {
    sumTerms(node.left, sign, into)
    sumTerms(node.right, node.op === "-" ? (-sign as 1 | -1) : sign, into)
  } else if (node.type === "neg") sumTerms(node.arg, (-sign as 1 | -1), into)
  else {
    const term = splitTerm(node)
    into.push({ coefficient: sign * term.coefficient, rest: term.rest })
  }
}

// Suma con los términos semejantes juntos (por su LaTeX) y el número suelto al final.
function normalizeSum(terms: Term[]): Node {
  const groups = new Map<string, Term>()
  for (const term of terms) {
    const key = term.rest ? tex(term.rest) : ""
    const group = groups.get(key)
    if (group) group.coefficient = tidy(group.coefficient + term.coefficient)
    else groups.set(key, { ...term })
  }
  const constant = groups.get("")
  groups.delete("")
  const ordered = [...groups.values(), ...(constant ? [constant] : [])].filter((term) => term.coefficient !== 0)
  if (ordered.length === 0) return num(0)
  const magnitude = (term: Term): Node => {
    const size = Math.abs(term.coefficient)
    if (!term.rest) return num(size)
    return size === 1 ? term.rest : rawBin("*", num(size), term.rest)
  }
  let result: Node = ordered[0].coefficient < 0 ? { type: "neg", arg: magnitude(ordered[0]) } : magnitude(ordered[0])
  for (const term of ordered.slice(1)) result = rawBin(term.coefficient < 0 ? "-" : "+", result, magnitude(term))
  return result
}

export function add(left: Node, right: Node): Node {
  const terms: Term[] = []
  sumTerms(left, 1, terms)
  sumTerms(right, 1, terms)
  return normalizeSum(terms)
}

export function sub(left: Node, right: Node): Node {
  const terms: Term[] = []
  sumTerms(left, 1, terms)
  sumTerms(right, -1, terms)
  return normalizeSum(terms)
}

// --- Productos: número delante y potencias de x e y juntas --------------------------------------

function productFactors(node: Node, into: Node[]) {
  if (node.type === "bin" && node.op === "*") {
    productFactors(node.left, into)
    productFactors(node.right, into)
  } else into.push(node)
}

export function mul(left: Node, right: Node): Node {
  if (left.type === "neg") return neg(mul(left.arg, right))
  if (right.type === "neg") return neg(mul(left, right.arg))
  const list: Node[] = []
  productFactors(left, list)
  productFactors(right, list)
  let coefficient = 1
  const powers = new Map<string, number>()
  const others: Node[] = []
  for (const factor of list) {
    if (factor.type === "num") coefficient = tidy(coefficient * factor.value)
    else if (factor.type === "var") powers.set(factor.name, (powers.get(factor.name) ?? 0) + 1)
    else if (factor.type === "bin" && factor.op === "^" && factor.left.type === "var" && factor.right.type === "num" && Number.isInteger(factor.right.value))
      powers.set(factor.left.name, (powers.get(factor.left.name) ?? 0) + factor.right.value)
    else others.push(factor)
  }
  if (coefficient === 0) return num(0)
  const ordered: Node[] = [...powers.entries()]
    .filter(([, exponent]) => exponent !== 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, exponent]) => (exponent === 1 ? variable(name) : { type: "bin", op: "^", left: variable(name), right: num(exponent) }))
  ordered.push(...others)
  const magnitude = Math.abs(coefficient)
  if (magnitude !== 1 || ordered.length === 0) ordered.unshift(num(magnitude))
  const result = ordered.slice(1).reduce((total, factor) => rawBin("*", total, factor), ordered[0])
  return coefficient < 0 ? { type: "neg", arg: result } : result
}

export function div(left: Node, right: Node): Node {
  if (isNum(left, 0)) return num(0)
  if (isNum(right, 1)) return left
  if (isNum(right, -1)) return neg(left)
  if (left.type === "neg") return neg(div(left.arg, right))
  return { type: "bin", op: "/", left, right }
}

export function pow(left: Node, right: Node): Node {
  if (isNum(right, 0)) return num(1)
  if (isNum(right, 1)) return left
  if (isNum(left, 1)) return num(1)
  return { type: "bin", op: "^", left, right }
}

export const call = (name: FunctionName, arg: Node): Node => ({ type: "call", name, arg })

// ¿Aparece la variable?
export function dependsOn(node: Node, name: string): boolean {
  switch (node.type) {
    case "num":
    case "const":
      return false
    case "var":
      return node.name === name
    case "neg":
    case "call":
      return dependsOn(node.arg, name)
    case "bin":
      return dependsOn(node.left, name) || dependsOn(node.right, name)
  }
}

// f′(u) de cada función, como árbol en u.
function outer(name: FunctionName, u: Node): Node {
  switch (name) {
    case "sin": return call("cos", u)
    case "cos": return neg(call("sin", u))
    case "tan": return div(num(1), pow(call("cos", u), num(2)))
    case "asin": return div(num(1), call("sqrt", sub(num(1), pow(u, num(2)))))
    case "acos": return neg(div(num(1), call("sqrt", sub(num(1), pow(u, num(2))))))
    case "atan": return div(num(1), add(num(1), pow(u, num(2))))
    case "sinh": return call("cosh", u)
    case "cosh": return call("sinh", u)
    case "tanh": return sub(num(1), pow(call("tanh", u), num(2)))
    case "exp": return call("exp", u)
    case "ln": return div(num(1), u)
    case "log10": return div(num(1), mul(u, call("ln", num(10))))
    case "log2": return div(num(1), mul(u, call("ln", num(2))))
    case "sqrt": return div(num(1), mul(num(2), call("sqrt", u)))
    case "cbrt": return div(num(1), mul(num(3), pow(call("cbrt", u), num(2))))
    case "abs": return div(u, call("abs", u))
  }
}

// ∂node/∂name, ya simplificada.
export function differentiate(node: Node, name: string): Node {
  switch (node.type) {
    case "num":
    case "const":
      return num(0)
    case "var":
      return num(node.name === name ? 1 : 0)
    case "neg":
      return neg(differentiate(node.arg, name))
    case "call":
      return dependsOn(node.arg, name) ? mul(outer(node.name, simplify(node.arg)), differentiate(node.arg, name)) : num(0)
    case "bin": {
      const { left, right } = node
      const dl = differentiate(left, name)
      const dr = differentiate(right, name)
      const l = simplify(left)
      const r = simplify(right)
      switch (node.op) {
        case "+": return add(dl, dr)
        case "-": return sub(dl, dr)
        case "*": return add(mul(dl, r), mul(l, dr))
        case "/": return isNum(dr, 0) ? div(dl, r) : div(sub(mul(dl, r), mul(l, dr)), pow(r, num(2)))
        case "^": {
          if (!dependsOn(right, name)) {
            if (isNum(dl, 0)) return num(0)
            const exponent = r.type === "num" ? num(r.value - 1) : sub(r, num(1))
            return mul(mul(r, pow(l, exponent)), dl)
          }
          if (!dependsOn(left, name)) return mul(mul(pow(l, r), call("ln", l)), dr)
          return mul(pow(l, r), add(mul(dr, call("ln", l)), div(mul(r, dl), l)))
        }
      }
    }
  }
}

// Recorre el árbol aplicando las reglas de los constructores de arriba.
export function simplify(node: Node): Node {
  switch (node.type) {
    case "num":
    case "const":
    case "var":
      return node
    case "neg":
      return neg(simplify(node.arg))
    case "call":
      return call(node.name, simplify(node.arg))
    case "bin": {
      const left = simplify(node.left)
      const right = simplify(node.right)
      switch (node.op) {
        case "+": return add(left, right)
        case "-": return sub(left, right)
        case "*": return mul(left, right)
        case "/": return div(left, right)
        case "^": return pow(left, right)
      }
    }
  }
}

// Cambia cada variable por un árbol (x → 1, y → u…).
export function substitute(node: Node, replacements: Record<string, Node>): Node {
  switch (node.type) {
    case "num":
    case "const":
      return node
    case "var":
      return Object.hasOwn(replacements, node.name) ? replacements[node.name] : node
    case "neg":
      return { type: "neg", arg: substitute(node.arg, replacements) }
    case "call":
      return { type: "call", name: node.name, arg: substitute(node.arg, replacements) }
    case "bin":
      return { ...node, left: substitute(node.left, replacements), right: substitute(node.right, replacements) }
  }
}

// Los factores de un producto o cociente (con el signo aparte): para separar variables.
export function factors(node: Node): { numerator: Node[]; denominator: Node[]; negative: boolean } {
  if (node.type === "neg") {
    const inner = factors(node.arg)
    return { ...inner, negative: !inner.negative }
  }
  if (node.type === "bin" && node.op === "*") {
    const a = factors(node.left)
    const b = factors(node.right)
    return { numerator: [...a.numerator, ...b.numerator], denominator: [...a.denominator, ...b.denominator], negative: a.negative !== b.negative }
  }
  if (node.type === "bin" && node.op === "/") {
    const a = factors(node.left)
    const b = factors(node.right)
    return { numerator: [...a.numerator, ...b.denominator], denominator: [...a.denominator, ...b.numerator], negative: a.negative !== b.negative }
  }
  return { numerator: [node], denominator: [], negative: false }
}

export function product(nodes: Node[]): Node {
  return nodes.reduce<Node>((result, factor) => mul(result, factor), num(1))
}
