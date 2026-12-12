import { logChoose } from "./special.ts"

// Distribución binomial B(n, p). `n` entero ≥ 0 y 0 ≤ p ≤ 1; los k fuera de [0, n] tienen probabilidad 0.

export const BINOMIAL_MAX_N = 10000

export function binomialPmf(n: number, p: number, k: number): number {
  if (!Number.isInteger(k) || k < 0 || k > n) return 0
  if (p === 0) return k === 0 ? 1 : 0
  if (p === 1) return k === n ? 1 : 0
  return Math.exp(logChoose(n, k) + k * Math.log(p) + (n - k) * Math.log1p(-p))
}

// P(lo ≤ X ≤ hi), sumando directamente los términos del intervalo (sin restar de 1: las colas
// pequeñas conservan sus cifras).
export function binomialRange(n: number, p: number, lo: number, hi: number): number {
  const from = Math.max(0, Math.ceil(lo))
  const to = Math.min(n, Math.floor(hi))
  let sum = 0
  for (let k = from; k <= to; k++) sum += binomialPmf(n, p, k)
  return Math.min(1, sum)
}

export const binomialMean = (n: number, p: number) => n * p
export const binomialVariance = (n: number, p: number) => n * p * (1 - p)

export type DiscreteQuery =
  | { type: "eq"; k: number }
  | { type: "le"; k: number }
  | { type: "lt"; k: number }
  | { type: "ge"; k: number }
  | { type: "gt"; k: number }
  | { type: "between"; a: number; b: number }

// Intervalo [lo, hi] de valores enteros que cumple la condición (hi puede ser Infinity).
export function queryInterval(query: DiscreteQuery): [number, number] {
  switch (query.type) {
    case "eq":
      return [query.k, query.k]
    case "le":
      return [0, query.k]
    case "lt":
      return [0, query.k - 1]
    case "ge":
      return [query.k, Infinity]
    case "gt":
      return [query.k + 1, Infinity]
    case "between":
      return [query.a, query.b]
  }
}

export function binomialQuery(n: number, p: number, query: DiscreteQuery): number {
  const [lo, hi] = queryInterval(query)
  return binomialRange(n, p, lo, hi)
}
