// Programa lineal con variables no negativas: tipos y lectura del texto que escribe el usuario.
// Los coeficientes son fracciones exactas (BigInt), así que ninguna tabla del símplex acumula redondeos.

import { fraction, isZero, parseFraction, sub, ZERO, type Fraction } from "../algebra/fraction.ts"

export type Relation = "<=" | ">=" | "="
export type Sense = "max" | "min"

export type Constraint = { a: Fraction[]; rel: Relation; b: Fraction }
export type LinearProgram = { sense: Sense; c: Fraction[]; constraints: Constraint[] }

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string }

export const MAX_VARIABLES = 8
export const MAX_CONSTRAINTS = 10

type Expression = { coefficients: Map<number, Fraction>; constant: Fraction }

const VARIABLE_ALIASES: Record<string, number> = { x: 1, y: 2, z: 3 }

function variableIndex(name: string): number | null {
  if (name in VARIABLE_ALIASES) return VARIABLE_ALIASES[name]
  const match = /^x_?(\d+)$/.exec(name)
  if (!match) return null
  const index = Number(match[1])
  return index >= 1 && index <= MAX_VARIABLES ? index : null
}

// Una expresión lineal: «3x1 - 2/3 x2 + 4». Devuelve los coeficientes por variable y el término independiente.
export function parseExpression(text: string): ParseResult<Expression> {
  const source = text.replace(/−/g, "-").replace(/\s+/g, "").toLowerCase()
  if (source === "") return { ok: false, error: "Falta la expresión." }
  const coefficients = new Map<number, Fraction>()
  let constant = ZERO
  let position = 0
  while (position < source.length) {
    let sign = 1
    while (source[position] === "+" || source[position] === "-") {
      if (source[position] === "-") sign = -sign
      position++
    }
    const numberStart = position
    while (position < source.length && /[0-9.,/]/.test(source[position])) position++
    const numberText = source.slice(numberStart, position)
    if (source[position] === "*") position++
    const name = /^[a-z][a-z_0-9]*/.exec(source.slice(position))?.[0] ?? ""
    position += name.length

    if (numberText === "" && name === "") return { ok: false, error: `No entiendo «${source.slice(numberStart) || text}».` }
    let value = ONE_FRACTION
    if (numberText !== "") {
      const parsed = parseFraction(numberText)
      if (!parsed) return { ok: false, error: `«${numberText}» no es un número.` }
      value = parsed
    }
    if (sign < 0) value = { n: -value.n, d: value.d }
    if (name === "") {
      constant = add(constant, value)
    } else {
      const index = variableIndex(name)
      if (index === null) return { ok: false, error: `«${name}» no es una variable: usa x1, x2… (hasta x${MAX_VARIABLES}), o x, y, z.` }
      coefficients.set(index, add(coefficients.get(index) ?? ZERO, value))
    }
    if (position < source.length && source[position] !== "+" && source[position] !== "-") {
      return { ok: false, error: `Después de «${source.slice(numberStart, position)}» falta un + o un −.` }
    }
  }
  return { ok: true, value: { coefficients, constant } }
}

const ONE_FRACTION = fraction(1)
const add = (a: Fraction, b: Fraction) => fraction(a.n * b.d + b.n * a.d, a.d * b.d)

const RELATION = /(<=|>=|=<|=>|≤|≥|=)/g
const normalizeRelation = (token: string): Relation => (token === "<=" || token === "=<" || token === "≤" ? "<=" : token === ">=" || token === "=>" || token === "≥" ? ">=" : "=")

// Lee la función objetivo y las restricciones (una por línea). El número de variables es el mayor índice que aparece.
export function parseProgram(sense: Sense, objectiveText: string, constraintsText: string): ParseResult<LinearProgram> {
  const objective = parseExpression(objectiveText)
  if (!objective.ok) return { ok: false, error: `Función objetivo: ${objective.error}` }
  if (!isZero(objective.value.constant)) return { ok: false, error: "Función objetivo: quita el término independiente (no cambia el óptimo, solo suma una constante al valor)." }

  const lines = constraintsText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"))
  if (lines.length === 0) return { ok: false, error: "Escribe al menos una restricción." }
  if (lines.length > MAX_CONSTRAINTS) return { ok: false, error: `Como mucho ${MAX_CONSTRAINTS} restricciones.` }

  const parsed: { coefficients: Map<number, Fraction>; rel: Relation; b: Fraction }[] = []
  for (const [position, line] of lines.entries()) {
    const label = `Restricción ${position + 1}`
    const tokens = [...line.matchAll(RELATION)]
    if (tokens.length !== 1) return { ok: false, error: `${label}: tiene que llevar un único «≤», «≥» o «=».` }
    const at = tokens[0].index
    const left = parseExpression(line.slice(0, at))
    const right = parseExpression(line.slice(at + tokens[0][0].length))
    if (!left.ok) return { ok: false, error: `${label}: ${left.error}` }
    if (!right.ok) return { ok: false, error: `${label}: ${right.error}` }
    // Todo lo que lleva variables, a la izquierda; las constantes, a la derecha.
    const coefficients = new Map(left.value.coefficients)
    for (const [index, value] of right.value.coefficients) coefficients.set(index, sub(coefficients.get(index) ?? ZERO, value))
    parsed.push({ coefficients, rel: normalizeRelation(tokens[0][0]), b: sub(right.value.constant, left.value.constant) })
  }

  let n = 0
  for (const index of objective.value.coefficients.keys()) n = Math.max(n, index)
  for (const row of parsed) for (const index of row.coefficients.keys()) n = Math.max(n, index)
  if (n === 0) return { ok: false, error: "No aparece ninguna variable." }

  const dense = (map: Map<number, Fraction>) => Array.from({ length: n }, (_, j) => map.get(j + 1) ?? ZERO)
  return {
    ok: true,
    value: {
      sense,
      c: dense(objective.value.coefficients),
      constraints: parsed.map((row) => ({ a: dense(row.coefficients), rel: row.rel, b: row.b })),
    },
  }
}
