// Sucesiones y series de matrices (tema 4): potencias Aᵏ y las condiciones equivalentes de Aᵏ → 0, sucesiones
// con entradas dadas en función de k, la serie de Neumann y f(A) = Σ aₖAᵏ.

import { sub } from "../algebra/fraction.ts"
import { identity, inverse, type Matrix } from "../algebra/matrix.ts"
import { multiplyReal, norms, type Real } from "./decompositions.ts"
import { compileFunction } from "./expression.ts"
import { spectralRadius } from "./iterative.ts"
import { toReal } from "./vector-norms.ts"

export const MAX_SIDE = 6

export type NormName = "one" | "two" | "infinity" | "frobenius"
export const NORM_LABELS: Record<NormName, string> = { one: "‖·‖₁", two: "‖·‖₂", infinity: "‖·‖∞", frobenius: "‖·‖_F" }

const identityReal = (n: number): Real => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
const addReal = (x: Real, y: Real): Real => x.map((row, i) => row.map((value, j) => value + y[i][j]))
const scaleReal = (x: Real, c: number): Real => x.map((row) => row.map((value) => value * c))
const subtractReal = (x: Real, y: Real): Real => x.map((row, i) => row.map((value, j) => value - y[i][j]))

export type PowerRow = { k: number; one: number; two: number; infinity: number; frobenius: number; radiusPower: number }

// ‖Aᵏ‖ en cada norma y ρ(A)ᵏ para los k pedidos (una potencia cada vez, sin recalcular desde cero).
export function powerTable(a: Matrix, ks: number[]): { rows: PowerRow[]; radius: number } {
  const real = toReal(a)
  const radius = spectralRadius(a)
  let current = identityReal(real.length)
  let done = 0
  const rows: PowerRow[] = []
  for (const k of ks) {
    for (; done < k; done++) current = multiplyReal(current, real)
    rows.push({ k, ...norms(current), radiusPower: radius ** k })
  }
  return { rows, radius }
}

export type ConvergenceReport = {
  radius: number
  radiusBelowOne: boolean
  // Qué normas dan ‖A‖ < 1 (las inducidas 1, 2 y ∞ valen; la de Frobenius es solo una cota de ‖A‖₂).
  below: Record<NormName, boolean>
  values: Record<NormName, number>
  anyInducedBelowOne: boolean
  // Primer k con ‖Aᵏ‖₂ < 1 (hasta `limit`) y ‖A^limit‖₂.
  firstBelowOne: number | null
  atLimit: number
  limit: number
}

// Aᵏ → 0 ⇔ ρ(A) < 1 ⇔ existe una norma inducida con ‖A‖ < 1 ⇔ Aᵏv → 0 para todo v.
export function convergenceConditions(a: Matrix, limit = 400): ConvergenceReport {
  const real = toReal(a)
  const radius = spectralRadius(a)
  const values = norms(real)
  let firstBelowOne: number | null = null
  let current = identityReal(real.length)
  let atLimit = 1
  for (let k = 1; k <= limit; k++) {
    current = multiplyReal(current, real)
    const two = norms(current).two
    if (firstBelowOne == null && two < 1) firstBelowOne = k
    if (k === limit) atLimit = two
  }
  return {
    radius,
    radiusBelowOne: radius < 1 - 1e-9,
    below: { one: values.one < 1, two: values.two < 1, infinity: values.infinity < 1, frobenius: values.frobenius < 1 },
    values,
    anyInducedBelowOne: values.one < 1 || values.two < 1 || values.infinity < 1,
    firstBelowOne,
    atLimit,
    limit,
  }
}

// «a b; c d» por líneas: cada entrada es una expresión de k (se escribe `k` y se lee como la variable de la función).
export function parseSequence(text: string): { ok: true; entries: ((k: number) => number)[][] } | { ok: false; error: string } {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean)
  if (lines.length === 0) return { ok: false, error: "Escribe la matriz: una fila por línea, entradas separadas por «;»." }
  if (lines.length > 4) return { ok: false, error: "Como mucho 4 filas." }
  const entries: ((k: number) => number)[][] = []
  for (const [index, line] of lines.entries()) {
    const row: ((k: number) => number)[] = []
    for (const part of line.split(";")) {
      const source = part.trim().replace(/[a-zA-Z]+/g, (word) => (word.toLowerCase() === "k" ? "x" : word))
      const compiled = compileFunction(source)
      if (!compiled.ok) return { ok: false, error: `Fila ${index + 1}, «${part.trim().slice(0, 24)}»: ${compiled.error}` }
      row.push(compiled.value.value)
    }
    if (entries.length > 0 && row.length !== entries[0].length) return { ok: false, error: `Fila ${index + 1}: todas las filas necesitan el mismo número de entradas.` }
    if (row.length > 4) return { ok: false, error: "Como mucho 4 columnas." }
    entries.push(row)
  }
  return { ok: true, entries }
}

export const sequenceAt = (entries: ((k: number) => number)[][], k: number): Real => entries.map((row) => row.map((entry) => entry(k)))

// El límite se estima con k = 10⁶; se da por bueno si la sucesión se estabiliza (la distancia entre k = 10⁵ y 10⁶
// es mucho menor que entre k = 10⁴ y 10⁵ o ya es mínima).
export function estimateLimit(entries: ((k: number) => number)[][]): { limit: Real | null; converges: boolean } {
  const [a4, a5, a6, next] = [1e4, 1e5, 1e6, 1e6 + 1].map((k) => sequenceAt(entries, k))
  if ([a4, a5, a6, next].some((m) => m.flat().some((value) => !Number.isFinite(value)))) return { limit: null, converges: false }
  const distance = (x: Real, y: Real) => Math.max(...x.flat().map((value, i) => Math.abs(value - y.flat()[i])))
  const [d1, d2] = [distance(a4, a5), distance(a5, a6)]
  const scale = Math.max(1, ...a6.flat().map(Math.abs))
  // Los consecutivos también: una sucesión que alterna ((−1)ᵏ) coincide en los k pares.
  const converges = d2 <= 1e-4 * scale && distance(a6, next) <= 1e-4 * scale && (d2 <= d1 * 0.5 || d2 <= 1e-9 * scale)
  return { limit: converges ? a6 : null, converges }
}

export type NeumannRow = { p: number; error: number; bound: number | null }

// Σ_{k=0}^{p} Aᵏ frente a (I − A)⁻¹ exacta, con la cota ‖A‖^{p+1}/(1 − ‖A‖) si ‖A‖ < 1.
export function neumannTable(a: Matrix, norm: NormName, ps: number[]): { rows: NeumannRow[]; exact: Real | null; normA: number; radius: number } {
  const real = toReal(a)
  const n = real.length
  const normA = norms(real)[norm]
  const radius = spectralRadius(a)
  const exactInverse = inverse(identity(n).map((row, i) => row.map((value, j) => sub(value, a[i][j])))).inverse
  const exact = exactInverse ? toReal(exactInverse) : null
  const rows: NeumannRow[] = []
  let sum = identityReal(n)
  let power = identityReal(n)
  let done = 0
  for (const p of ps) {
    for (; done < p; done++) {
      power = multiplyReal(power, real)
      sum = addReal(sum, power)
    }
    rows.push({
      p,
      error: exact ? norms(subtractReal(exact, sum))[norm] : NaN,
      bound: normA < 1 ? normA ** (p + 1) / (1 - normA) : null,
    })
  }
  return { rows, exact, normA, radius }
}

// Menor p con ‖A‖^{p+1}/(1 − ‖A‖) < ε.
export function termsForTolerance(normA: number, epsilon: number): number | null {
  if (!(normA < 1) || normA <= 0 || !(epsilon > 0)) return normA === 0 ? 0 : null
  const exponent = Math.log(epsilon * (1 - normA)) / Math.log(normA)
  return Math.max(0, Math.floor(exponent - 1) + 1)
}

export const FUNCTIONS = ["exp", "sin", "cos", "geometrica", "ln"] as const
export type SeriesFunction = (typeof FUNCTIONS)[number]

export const SERIES: Record<SeriesFunction, { label: string; tex: string; seriesTex: string; radius: number; radiusTex: string }> = {
  exp: { label: "eᶻ", tex: "e^{z}", seriesTex: "\\sum_{k\\ge0}\\frac{z^k}{k!}", radius: Infinity, radiusTex: "\\infty" },
  sin: { label: "sen z", tex: "\\sin z", seriesTex: "\\sum_{m\\ge0}\\frac{(-1)^m z^{2m+1}}{(2m+1)!}", radius: Infinity, radiusTex: "\\infty" },
  cos: { label: "cos z", tex: "\\cos z", seriesTex: "\\sum_{m\\ge0}\\frac{(-1)^m z^{2m}}{(2m)!}", radius: Infinity, radiusTex: "\\infty" },
  geometrica: { label: "1/(1 − z)", tex: "\\frac{1}{1-z}", seriesTex: "\\sum_{k\\ge0}z^k", radius: 1, radiusTex: "1" },
  ln: { label: "ln(1 + z)", tex: "\\ln(1+z)", seriesTex: "\\sum_{k\\ge1}\\frac{(-1)^{k+1}z^k}{k}", radius: 1, radiusTex: "1" },
}

// Coeficiente a_k de cada serie de potencias.
export function coefficient(f: SeriesFunction, k: number): number {
  switch (f) {
    case "exp":
      return 1 / factorial(k)
    case "sin":
      return k % 2 === 0 ? 0 : ((k - 1) / 2) % 2 === 0 ? 1 / factorial(k) : -1 / factorial(k)
    case "cos":
      return k % 2 === 1 ? 0 : (k / 2) % 2 === 0 ? 1 / factorial(k) : -1 / factorial(k)
    case "geometrica":
      return 1
    case "ln":
      return k === 0 ? 0 : (k % 2 === 1 ? 1 : -1) / k
  }
}

function factorial(k: number): number {
  let result = 1
  for (let i = 2; i <= k; i++) result *= i
  return result
}

export type SeriesResult = {
  value: Real
  terms: number
  lastTerm: number
  // ρ(A) < r (o r = ∞).
  converges: boolean
  partials: { terms: number; change: number }[]
}

// f(A) = Σ a_k Aᵏ sumando hasta que el término es despreciable (o `maxTerms`).
export function matrixSeries(a: Real, f: SeriesFunction, rho: number, maxTerms = 600): SeriesResult {
  const n = a.length
  const converges = rho < SERIES[f].radius * (1 - 1e-9)
  let power = identityReal(n)
  let sum: Real = scaleReal(power, coefficient(f, 0))
  let terms = 1
  let lastTerm = Infinity
  let previous = Infinity
  const partials: SeriesResult["partials"] = []
  const scale = Math.max(1e-300, ...sum.flat().map(Math.abs), 1)
  for (let k = 1; k <= maxTerms; k++) {
    power = multiplyReal(power, a)
    const term = scaleReal(power, coefficient(f, k))
    previous = lastTerm
    lastTerm = Math.max(...term.flat().map(Math.abs))
    sum = addReal(sum, term)
    terms = k + 1
    if (k <= 12 || k % 10 === 0) partials.push({ terms, change: lastTerm })
    if (!Number.isFinite(lastTerm)) break
    // Dos términos seguidos (los de índice par de sen o impar de cos son nulos).
    if (converges && Math.max(lastTerm, previous) < 1e-16 * Math.max(scale, ...sum.flat().map(Math.abs)) && k > 3) break
  }
  return { value: sum, terms, lastTerm, converges, partials }
}

export type SeriesChecks = { label: string; tex: string; error: number }[]

// Identidades que cumple cada f(A): det e^A = e^{tr A}, sen² + cos² = I, (I − A)·f(A) = I, exp(ln(I + A)) = I + A.
export function seriesChecks(a: Real, f: SeriesFunction, value: Real): SeriesChecks {
  const n = a.length
  const unit = identityReal(n)
  const error = (x: Real, y: Real) => Math.max(...x.flat().map((entry, i) => Math.abs(entry - y.flat()[i])))
  if (f === "geometrica") return [{ label: "(I − A)·f(A) = I", tex: "(I-A)\\,f(A)=I", error: error(multiplyReal(subtractReal(unit, a), value), unit) }]
  if (f === "exp") {
    const trace = a.reduce((sum, row, i) => sum + row[i], 0)
    return [{ label: "det e^A = e^{tr A}", tex: "\\det e^{A}=e^{\\operatorname{tr}A}", error: Math.abs(detReal(value) - Math.exp(trace)) / Math.max(1, Math.exp(trace)) }]
  }
  if (f === "sin" || f === "cos") {
    const other = matrixSeries(a, f === "sin" ? "cos" : "sin", 0).value
    const [s, c] = f === "sin" ? [value, other] : [other, value]
    return [{ label: "sen²A + cos²A = I", tex: "\\sin^2A+\\cos^2A=I", error: error(addReal(multiplyReal(s, s), multiplyReal(c, c)), unit) }]
  }
  // ln(I + A): exp(f(A)) = I + A cuando la serie converge.
  const exponential = matrixSeries(value, "exp", 0, 200).value
  return [{ label: "exp(ln(I + A)) = I + A", tex: "e^{\\ln(I+A)}=I+A", error: error(exponential, addReal(unit, a)) }]
}

function detReal(a: Real): number {
  const m = a.map((row) => [...row])
  const n = m.length
  let det = 1
  for (let k = 0; k < n; k++) {
    let p = k
    for (let i = k + 1; i < n; i++) if (Math.abs(m[i][k]) > Math.abs(m[p][k])) p = i
    if (m[p][k] === 0) return 0
    if (p !== k) {
      ;[m[k], m[p]] = [m[p], m[k]]
      det = -det
    }
    det *= m[k][k]
    for (let i = k + 1; i < n; i++) {
      const factor = m[i][k] / m[k][k]
      for (let j = k; j < n; j++) m[i][j] -= factor * m[k][j]
    }
  }
  return det
}
