// Continuidad y derivabilidad en un punto de una función definida a trozos (tema 6 de Introducción al Análisis):
// límites laterales, valor, derivadas laterales (cociente incremental y derivada simbólica) y la conclusión: f es derivable
// en x₀ si y solo si las dos derivadas laterales existen y coinciden (y entonces es continua).
import { evaluate, parseExpression, type Node, type Parsed } from "../numeric/expression.ts"
import { differentiate, simplify } from "../numeric/symbolic.ts"

export type Piece = { node: Node; derivative: Node }

export function parsePiece(text: string): Parsed<Piece> {
  const parsed = parseExpression(text, ["x"], "Escribe una función de x.")
  if (!parsed.ok) return parsed
  return { ok: true, value: { node: parsed.value, derivative: simplify(differentiate(parsed.value, "x")) } }
}

const at = (node: Node, x: number) => evaluate(node, { v: x, d: 0 }).v

export type Side = {
  // Límite lateral de f (extremo de la sucesión de valores f(x₀ ± h)).
  limit: number | null
  // Derivada lateral: límite del cociente incremental; Infinity/−Infinity si diverge, null si no existe.
  derivative: number | "+∞" | "−∞" | null
  quotients: { h: number; value: number }[]
}

export type Analysis = {
  value: number
  left: Side
  right: Side
  continuous: boolean
  differentiable: boolean
  reason: string
}

const HS = [1e-1, 1e-2, 1e-3, 1e-4, 1e-5, 1e-6]

function limitOf(values: number[]): number | null {
  const last = values[values.length - 1]
  const prev = values[values.length - 2]
  if (!Number.isFinite(last) || !Number.isFinite(prev)) return null
  return Math.abs(last - prev) <= 1e-4 * Math.max(1, Math.abs(last)) ? last : null
}

function derivativeOf(quotients: number[]): Side["derivative"] {
  const last = quotients[quotients.length - 1]
  const prev = quotients[quotients.length - 2]
  if (!Number.isFinite(last) || !Number.isFinite(prev)) return null
  if (Math.abs(last) > 1e3 && Math.abs(last) > 2 * Math.abs(prev)) return last > 0 ? "+∞" : "−∞"
  return Math.abs(last - prev) <= 1e-3 * Math.max(1, Math.abs(last)) ? last : null
}

// f = left(x) si x < x₀ y right(x) si x ≥ x₀. Si no hay trozo izquierdo, solo se estudia por la derecha.
export function analyze(left: Piece, right: Piece, x0: number): Analysis {
  const fx0 = at(right.node, x0)
  const leftValues = HS.map((h) => at(left.node, x0 - h))
  const rightValues = HS.map((h) => at(right.node, x0 + h))
  const leftQuotients = HS.map((h, i) => (leftValues[i] - fx0) / -h)
  const rightQuotients = HS.map((h, i) => (rightValues[i] - fx0) / h)
  const leftSide: Side = { limit: limitOf(leftValues), derivative: derivativeOf(leftQuotients), quotients: HS.map((h, i) => ({ h, value: leftQuotients[i] })) }
  const rightSide: Side = { limit: limitOf(rightValues), derivative: derivativeOf(rightQuotients), quotients: HS.map((h, i) => ({ h, value: rightQuotients[i] })) }
  const close = (a: number | null, b: number) => a !== null && Math.abs(a - b) <= 1e-4 * Math.max(1, Math.abs(b))
  const continuous = Number.isFinite(fx0) && close(leftSide.limit, fx0) && close(rightSide.limit, fx0)
  const dl = leftSide.derivative
  const dr = rightSide.derivative
  const same = typeof dl === "number" && typeof dr === "number" && Math.abs(dl - dr) <= 1e-3 * Math.max(1, Math.abs(dr))
  let reason: string
  if (!Number.isFinite(fx0)) reason = "f no está definida en x₀."
  else if (!continuous) reason = "No es continua en x₀ (los límites laterales no coinciden con f(x₀)), así que tampoco es derivable."
  else if (dl === null || dr === null) reason = "Alguna derivada lateral no existe (el cociente incremental no se estabiliza)."
  else if (typeof dl !== "number" || typeof dr !== "number") reason = "Alguna derivada lateral es infinita: la tangente es vertical y no hay derivada finita."
  else if (!same) reason = "Es continua, pero las derivadas laterales son distintas: hay un punto anguloso."
  else reason = "Las derivadas laterales existen y coinciden: es derivable en x₀."
  return { value: fx0, left: leftSide, right: rightSide, continuous, differentiable: continuous && same, reason }
}
