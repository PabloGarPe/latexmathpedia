import betainc from "@stdlib/math-base-special-betainc"
import { logChoose } from "./special.ts"

// Geométrica, binomial negativa e hipergeométrica. En las dos primeras la variable puede contar los
// fracasos (desde 0) o los ensayos totales (desde r), según el libro: `support` es su primer valor.

export type Counting = "fracasos" | "ensayos"

export const DISCRETE_MAX_R = 10000
export const HYPERGEOMETRIC_MAX_N = 100000

// Primer valor que puede tomar la variable.
export const negativeBinomialSupport = (r: number, counting: Counting) => (counting === "ensayos" ? r : 0)

// P(X = x) con r éxitos buscados y probabilidad p (0 < p ≤ 1). La geométrica es r = 1.
export function negativeBinomialPmf(r: number, p: number, x: number, counting: Counting): number {
  const failures = x - negativeBinomialSupport(r, counting)
  if (!Number.isInteger(failures) || failures < 0) return 0
  if (p === 1) return failures === 0 ? 1 : 0
  return Math.exp(logChoose(failures + r - 1, failures) + r * Math.log(p) + failures * Math.log1p(-p))
}

// P(X ≥ x): la cola es la beta incompleta I_q(k, r), sin restar de 1.
function negativeBinomialUpper(r: number, p: number, x: number, counting: Counting): number {
  const failures = Math.ceil(x) - negativeBinomialSupport(r, counting)
  if (failures <= 0) return 1
  if (p === 1) return 0
  return betainc(1 - p, failures, r, true, false)
}

export function negativeBinomialRange(r: number, p: number, lo: number, hi: number, counting: Counting): number {
  const from = Math.max(negativeBinomialSupport(r, counting), Math.ceil(lo))
  const to = Math.floor(hi)
  if (to < from) return 0
  if (!Number.isFinite(to)) return negativeBinomialUpper(r, p, from, counting)
  if (to - from > 2000) return Math.max(0, negativeBinomialUpper(r, p, from, counting) - negativeBinomialUpper(r, p, to + 1, counting))
  let sum = 0
  for (let x = from; x <= to; x++) sum += negativeBinomialPmf(r, p, x, counting)
  return Math.min(1, sum)
}

export const negativeBinomialMean = (r: number, p: number, counting: Counting) => (r * (1 - p)) / p + negativeBinomialSupport(r, counting)
export const negativeBinomialVariance = (r: number, p: number) => (r * (1 - p)) / (p * p)

// Hipergeométrica: población de N con K éxitos, muestra de n sin reemplazamiento.
export const hypergeometricSupport = (N: number, K: number, n: number): [number, number] => [Math.max(0, n - (N - K)), Math.min(n, K)]

export function hypergeometricPmf(N: number, K: number, n: number, k: number): number {
  const [min, max] = hypergeometricSupport(N, K, n)
  if (!Number.isInteger(k) || k < min || k > max) return 0
  return Math.exp(logChoose(K, k) + logChoose(N - K, n - k) - logChoose(N, n))
}

export function hypergeometricRange(N: number, K: number, n: number, lo: number, hi: number): number {
  const [min, max] = hypergeometricSupport(N, K, n)
  let sum = 0
  for (let k = Math.max(min, Math.ceil(lo)); k <= Math.min(max, Math.floor(hi)); k++) sum += hypergeometricPmf(N, K, n, k)
  return Math.min(1, sum)
}

export const hypergeometricMean = (N: number, K: number, n: number) => (n * K) / N
export const hypergeometricVariance = (N: number, K: number, n: number) => (N === 1 ? 0 : ((n * K) / N) * (1 - K / N) * ((N - n) / (N - 1)))
