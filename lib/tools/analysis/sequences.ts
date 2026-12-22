// Sucesiones de números reales (Introducción al Análisis, tema 2): términos, límite estimado, definición ε–N,
// acotación, monotonía, límites superior e inferior y condición de Cauchy. Todo es numérico: un «sí» es «no se ha visto fallar
// en los primeros `HORIZON` términos» y un «no» lleva el término que lo contradice.
import { evaluate, parseExpression, type Node, type Parsed } from "../numeric/expression.ts"

export const HORIZON = 20000

// El usuario escribe la variable como n; el intérprete la llama x.
const nToX = (text: string) => text.replace(/(?<![a-zA-Z])n(?![a-zA-Z])/g, "x")

export function parseSequence(text: string): Parsed<(n: number) => number> {
  const parsed = parseExpression(nToX(text), ["x"], "Escribe el término general, por ejemplo (2n+1)/(n+3).")
  if (!parsed.ok) return parsed
  const node: Node = parsed.value
  return { ok: true, value: (n) => evaluate(node, { v: n, d: 0 }).v }
}

export type Behaviour = { kind: "convergente"; limit: number } | { kind: "diverge a +∞" } | { kind: "diverge a −∞" } | { kind: "oscila" }

const nearlyEqual = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b))

// Estimación del carácter mirando los términos en n = 10³, 10⁴, 10⁵ y 10⁶ y los últimos términos.
export function behaviour(a: (n: number) => number): Behaviour {
  const marks = [1e3, 1e4, 1e5, 1e6].map(a)
  if (marks.some((v) => !Number.isFinite(v))) return { kind: "oscila" }
  const [m3, m4, m5, m6] = marks
  const tail = Array.from({ length: 12 }, (_, k) => a(1e6 + k))
  const spread = Math.max(...tail) - Math.min(...tail)
  const settles = Math.abs(m6 - m5) <= Math.abs(m5 - m4) / 2 + 1e-12 || Math.abs(m6 - m5) < 1e-9
  if (spread < 1e-6 * Math.max(1, Math.abs(m6)) && settles) return { kind: "convergente", limit: m6 }
  if (m6 > m5 && m5 > m4 && m4 > m3 && m6 > 1e3) return { kind: "diverge a +∞" }
  if (m6 < m5 && m5 < m4 && m4 < m3 && m6 < -1e3) return { kind: "diverge a −∞" }
  return { kind: "oscila" }
}

// Mínimo N tal que |aₙ − L| < ε para todo n ≥ N (entre los términos de 1 a `HORIZON`); null si nunca se cumple al final.
export function epsilonN(a: (n: number) => number, limit: number, epsilon: number): { n: number | null; lastFailure: number | null } {
  let lastFailure = 0
  for (let n = 1; n <= HORIZON; n++) {
    const v = a(n)
    if (!(Math.abs(v - limit) < epsilon)) lastFailure = n
  }
  if (lastFailure === HORIZON) return { n: null, lastFailure }
  return { n: lastFailure + 1, lastFailure: lastFailure === 0 ? null : lastFailure }
}

export type MonotonyInfo = { kind: "creciente" | "estrictamente creciente" | "decreciente" | "estrictamente decreciente" | "constante" | "no monótona"; breaks?: [number, number] }

export function monotony(a: (n: number) => number, count = 2000): MonotonyInfo {
  let up = true
  let down = true
  let strictUp = true
  let strictDown = true
  let first: number | null = null
  let prev = a(1)
  for (let n = 2; n <= count; n++) {
    const v = a(n)
    if (v < prev - 1e-12 * Math.abs(prev)) (up = false, strictUp = false)
    if (v > prev + 1e-12 * Math.abs(prev)) (down = false, strictDown = false)
    if (nearlyEqual(v, prev)) (strictUp = false, strictDown = false)
    if (!up && !down && first === null) first = n
    prev = v
  }
  if (up && down) return { kind: "constante" }
  if (up) return { kind: strictUp ? "estrictamente creciente" : "creciente" }
  if (down) return { kind: strictDown ? "estrictamente decreciente" : "decreciente" }
  return { kind: "no monótona", breaks: first ? [first - 1, first] : undefined }
}

export type Bounds = { min: number; argMin: number; max: number; argMax: number }

export function extremes(a: (n: number) => number, count = HORIZON): Bounds {
  let min = Infinity
  let max = -Infinity
  let argMin = 1
  let argMax = 1
  for (let n = 1; n <= count; n++) {
    const v = a(n)
    if (v < min) (min = v, (argMin = n))
    if (v > max) (max = v, (argMax = n))
  }
  return { min, argMin, max, argMax }
}

// Valores de adherencia aproximados: límite superior e inferior como máximo y mínimo de la cola n ∈ [N, HORIZON].
export function limsupLiminf(a: (n: number) => number, from = 5000): { limsup: number; liminf: number } {
  let hi = -Infinity
  let lo = Infinity
  for (let n = from; n <= HORIZON; n++) {
    const v = a(n)
    if (v > hi) hi = v
    if (v < lo) lo = v
  }
  return { limsup: hi, liminf: lo }
}

// Menor N con |aₙ − aₘ| < ε para todo n, m ≥ N (máx − mín de la cola < ε), entre los términos hasta HORIZON.
export function cauchyN(a: (n: number) => number, epsilon: number): number | null {
  const values = Array.from({ length: HORIZON }, (_, i) => a(i + 1))
  const maxFrom = new Array<number>(HORIZON + 1).fill(-Infinity)
  const minFrom = new Array<number>(HORIZON + 1).fill(Infinity)
  for (let i = HORIZON - 1; i >= 0; i--) {
    maxFrom[i] = Math.max(maxFrom[i + 1], values[i])
    minFrom[i] = Math.min(minFrom[i + 1], values[i])
  }
  for (let i = 0; i < HORIZON; i++) {
    if (!Number.isFinite(maxFrom[i]) || !Number.isFinite(minFrom[i])) continue
    if (maxFrom[i] - minFrom[i] < epsilon) return i === HORIZON - 1 ? null : i + 1
  }
  return null
}
