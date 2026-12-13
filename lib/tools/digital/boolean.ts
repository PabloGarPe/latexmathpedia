// Expresiones booleanas (y proposicionales): análisis, tabla de verdad y minimización por
// Quine-McCluskey. No usa `eval`.

export type Expression =
  | { type: "const"; value: boolean }
  | { type: "var"; name: string }
  | { type: "not"; arg: Expression }
  | { type: "and" | "or" | "xor" | "implies" | "iff"; left: Expression; right: Expression }

export const MAX_VARIABLES = 6

type Token = { kind: "var"; name: string } | { kind: "const"; value: boolean } | { kind: "op"; op: "not" | "and" | "or" | "xor" | "implies" | "iff" | "(" | ")" | "'" }

const OPERATORS: [string, Extract<Token, { kind: "op" }>["op"]][] = [
  ["<->", "iff"], ["<=>", "iff"], ["↔", "iff"], ["⇔", "iff"], ["->", "implies"], ["=>", "implies"], ["→", "implies"], ["⇒", "implies"],
  ["&&", "and"], ["&", "and"], ["*", "and"], ["·", "and"], ["∧", "and"], [".", "and"],
  ["||", "or"], ["|", "or"], ["+", "or"], ["∨", "or"], ["⊕", "xor"], ["^", "xor"],
  ["!", "not"], ["~", "not"], ["¬", "not"], ["'", "'"], ["’", "'"], ["(", "("], [")", ")"],
]

function tokenize(text: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  outer: while (i < text.length) {
    if (/\s/.test(text[i])) {
      i++
      continue
    }
    for (const [symbol, op] of OPERATORS) {
      if (text.startsWith(symbol, i)) {
        tokens.push({ kind: "op", op })
        i += symbol.length
        continue outer
      }
    }
    const word = /^(and|or|not|xor)\b/i.exec(text.slice(i))
    if (word) {
      tokens.push({ kind: "op", op: word[1].toLowerCase() as "and" | "or" | "not" | "xor" })
      i += word[1].length
    } else if (/[01]/.test(text[i])) {
      tokens.push({ kind: "const", value: text[i] === "1" })
      i++
    } else if (/[a-zA-Z]/.test(text[i])) {
      // Una letra (con subíndice opcional) es una variable: «AB» es A·B.
      const match = /^[a-zA-Z][0-9]*/.exec(text.slice(i))!
      tokens.push({ kind: "var", name: match[0] })
      i += match[0].length
    } else {
      throw new SyntaxError(`No entiendo el carácter «${text[i]}».`)
    }
  }
  return tokens
}

// Precedencia: negación > y > xor > o > implicación (asocia a la derecha) > equivalencia.
function parse(tokens: Token[]): Expression {
  let position = 0
  let depth = 0
  const peekOp = () => {
    const token = tokens[position]
    return token?.kind === "op" ? token.op : null
  }
  const iff = (): Expression => {
    let left = implies()
    while (peekOp() === "iff") {
      position++
      left = { type: "iff", left, right: implies() }
    }
    return left
  }
  const implies = (): Expression => {
    const left = or()
    if (peekOp() !== "implies") return left
    position++
    return { type: "implies", left, right: implies() }
  }
  const binary = (op: "or" | "xor", next: () => Expression) => (): Expression => {
    let left = next()
    while (peekOp() === op) {
      position++
      left = { type: op, left, right: next() }
    }
    return left
  }
  const and = (): Expression => {
    let left = unary()
    for (;;) {
      const token = tokens[position]
      if (peekOp() === "and") position++
      else if (!(token && (token.kind !== "op" || token.op === "(" || token.op === "not"))) return left
      left = { type: "and", left, right: unary() }
    }
  }
  const unary = (): Expression => {
    if (++depth > 200) throw new SyntaxError("La expresión está demasiado anidada.")
    let node: Expression
    const token = tokens[position++]
    if (!token) throw new SyntaxError("La expresión termina antes de tiempo.")
    if (token.kind === "var") node = { type: "var", name: token.name }
    else if (token.kind === "const") node = { type: "const", value: token.value }
    else if (token.op === "not") node = { type: "not", arg: unary() }
    else if (token.op === "(") {
      node = iff()
      if (peekOp() !== ")") throw new SyntaxError("Falta cerrar un paréntesis.")
      position++
    } else throw new SyntaxError("Falta una variable antes de un operador.")
    while (peekOp() === "'") {
      position++
      node = { type: "not", arg: node }
    }
    depth--
    return node
  }
  const xor = binary("xor", and)
  const or = binary("or", xor)
  const result = iff()
  if (position < tokens.length) throw new SyntaxError("Sobra algo al final de la expresión (¿un paréntesis?).")
  return result
}

export function variablesOf(node: Expression, found = new Set<string>()): string[] {
  if (node.type === "var") found.add(node.name)
  else if (node.type === "not") variablesOf(node.arg, found)
  else if (node.type !== "const") {
    variablesOf(node.left, found)
    variablesOf(node.right, found)
  }
  return [...found].sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
}

export function compileExpression(text: string): { ok: true; node: Expression; variables: string[] } | { ok: false; error: string } {
  if (text.trim() === "") return { ok: false, error: "Escribe una expresión, por ejemplo AB + A'C." }
  if (text.length > 300) return { ok: false, error: "La expresión es demasiado larga." }
  try {
    const node = parse(tokenize(text))
    const variables = variablesOf(node)
    if (variables.length > MAX_VARIABLES) return { ok: false, error: `Como mucho ${MAX_VARIABLES} variables.` }
    return { ok: true, node, variables }
  } catch (error) {
    return { ok: false, error: error instanceof SyntaxError ? error.message : "No se pudo interpretar la expresión." }
  }
}

export function evaluateExpression(node: Expression, values: Record<string, boolean>): boolean {
  switch (node.type) {
    case "const": return node.value
    case "var": return values[node.name]
    case "not": return !evaluateExpression(node.arg, values)
    default: {
      const a = evaluateExpression(node.left, values)
      const b = evaluateExpression(node.right, values)
      return node.type === "and" ? a && b : node.type === "or" ? a || b : node.type === "xor" ? a !== b : node.type === "implies" ? !a || b : a === b
    }
  }
}

// Valores de las variables en la fila `row` (la primera variable es el bit más significativo).
export const rowValues = (variables: string[], row: number) =>
  Object.fromEntries(variables.map((name, i) => [name, Boolean((row >> (variables.length - 1 - i)) & 1)]))

export const truthTable = (node: Expression, variables: string[]) =>
  Array.from({ length: 2 ** variables.length }, (_, row) => evaluateExpression(node, rowValues(variables, row)))

// «Σm(1, 3, 5) + d(0)»: minterminos (o maxiterminos con ΠM) y términos indiferentes.
export function parseIndexList(text: string, variables: number): { ok: true; value: number[] } | { ok: false; error: string } {
  const size = 2 ** variables
  const value = new Set<number>()
  for (const token of text.split(/[\s,;]+/)) {
    if (token === "") continue
    const number = Number(token)
    if (!/^\d+$/.test(token) || number >= size) return { ok: false, error: `«${token}» no es un índice entre 0 y ${size - 1}.` }
    value.add(number)
  }
  return { ok: true, value: [...value].sort((a, b) => a - b) }
}

// Implicante: las variables con bit 1 en `mask` no aparecen; el resto valen lo que diga `value`.
export type Implicant = { value: number; mask: number }

export const covers = (implicant: Implicant, row: number) => (row & ~implicant.mask) === implicant.value

const ones = (n: number) => n.toString(2).split("1").length - 1

export function primeImplicants(terms: number[], variables: number): Implicant[] {
  let current = new Map(terms.map((value) => [`${value}:0`, { value, mask: 0 }]))
  const primes: Implicant[] = []
  while (current.size) {
    const next = new Map<string, Implicant>()
    const used = new Set<string>()
    for (const [key, implicant] of current) {
      for (let bit = 0; bit < variables; bit++) {
        const flag = 1 << bit
        if (implicant.mask & flag || implicant.value & flag) continue
        const other = `${implicant.value | flag}:${implicant.mask}`
        if (!current.has(other)) continue
        used.add(key)
        used.add(other)
        next.set(`${implicant.value}:${implicant.mask | flag}`, { value: implicant.value, mask: implicant.mask | flag })
      }
    }
    for (const [key, implicant] of current) if (!used.has(key)) primes.push(implicant)
    current = next
  }
  return primes.sort((a, b) => ones(b.mask) - ones(a.mask) || a.value - b.value)
}

// Recubrimiento mínimo de `required` (menos términos y, a igualdad, menos literales): los esenciales y
// una búsqueda con poda para el resto.
export function minimize(required: number[], dontCares: number[], variables: number) {
  const primes = primeImplicants([...new Set([...required, ...dontCares])], variables)
  const literals = (implicant: Implicant) => variables - ones(implicant.mask)
  const options = new Map(required.map((row) => [row, primes.filter((prime) => covers(prime, row))]))
  const essential = [...new Set(required.filter((row) => options.get(row)!.length === 1).map((row) => options.get(row)![0]))]
  const pending = required.filter((row) => !essential.some((prime) => covers(prime, row)))

  let best: Implicant[] | null = null
  let bestCost = Infinity
  const cost = (chosen: Implicant[]) => chosen.length * 1000 + chosen.reduce((sum, prime) => sum + literals(prime), 0)

  // Solución voraz de partida, para podar desde el principio.
  const greedy: Implicant[] = []
  let left = pending
  while (left.length) {
    const prime = primes.reduce((a, b) => (left.filter((row) => covers(b, row)).length > left.filter((row) => covers(a, row)).length ? b : a))
    greedy.push(prime)
    left = left.filter((row) => !covers(prime, row))
  }
  best = greedy
  bestCost = cost(greedy)

  let visits = 0
  const search = (remaining: number[], chosen: Implicant[]) => {
    if (++visits > 200000) return
    if (remaining.length === 0) {
      if (cost(chosen) < bestCost) {
        best = [...chosen]
        bestCost = cost(chosen)
      }
      return
    }
    if (cost(chosen) + 1000 >= bestCost) return
    // Se ramifica por la fila con menos candidatos.
    const row = remaining.reduce((a, b) => (options.get(b)!.length < options.get(a)!.length ? b : a))
    for (const prime of options.get(row)!) search(remaining.filter((other) => !covers(prime, other)), [...chosen, prime])
  }
  search(pending, [])

  // En el orden de las variables: «A + B», no «B + A».
  const key = (implicant: Implicant) =>
    Array.from({ length: variables }, (_, i) => {
      const flag = 1 << (variables - 1 - i)
      return implicant.mask & flag ? "2" : implicant.value & flag ? "0" : "1"
    }).join("")
  return { primes, essential, terms: [...essential, ...best!].sort((a, b) => key(a).localeCompare(key(b))) }
}

// Literales de un implicante: nombre y si va negado.
export function literalsOf(implicant: Implicant, variables: string[]) {
  return variables.flatMap((name, i) => {
    const flag = 1 << (variables.length - 1 - i)
    return implicant.mask & flag ? [] : [{ name, negated: !(implicant.value & flag) }]
  })
}

// Suma de productos, o producto de sumas a partir de los implicantes de los CEROS (De Morgan).
export function formulaText(terms: Implicant[], variables: string[], form: "sop" | "pos"): string {
  if (terms.length === 0) return form === "sop" ? "0" : "1"
  const parts = terms.map((term) => {
    const literals = literalsOf(term, variables).map(({ name, negated }) => `${name}${(form === "sop" ? negated : !negated) ? "'" : ""}`)
    if (literals.length === 0) return form === "sop" ? "1" : "0"
    return form === "sop" ? literals.join("·") : literals.length > 1 ? `(${literals.join(" + ")})` : literals[0]
  })
  return parts.join(form === "sop" ? " + " : "·")
}

export const grayCode = (bits: number) => Array.from({ length: 2 ** bits }, (_, i) => i ^ (i >> 1))
