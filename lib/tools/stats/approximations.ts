import { binomialMean, binomialPmf, binomialQuery, binomialVariance, queryInterval, type DiscreteQuery } from "./binomial.ts"
import { poissonQuery } from "./poisson.ts"
import { standardNormalCdf } from "./special.ts"

// Aproximaciones de la binomial B(n, p) por la normal N(np, √(npq)), con y sin corrección por
// continuidad, y por la Poisson P(np), comparadas con el valor exacto.

// Extremos reales que corresponden a la consulta: con la corrección, cada entero k ocupa [k−½, k+½].
export function normalLimits(query: DiscreteQuery, corrected: boolean): [number, number] {
  const [lo, hi] = queryInterval(query)
  const open = query.type === "le" || query.type === "lt"
  const lower = open ? -Infinity : corrected ? lo - 0.5 : query.type === "gt" ? query.k : lo
  const upper = !Number.isFinite(hi) ? Infinity : corrected ? hi + 0.5 : query.type === "lt" ? query.k : hi
  return [lower, upper]
}

export type Approximation = {
  value: number
  // Extremos tipificados usados (solo en la normal).
  z: [number, number] | null
  error: number
  relativeError: number | null
}

export function approximations(n: number, p: number, query: DiscreteQuery) {
  const exact = binomialQuery(n, p, query)
  const mean = binomialMean(n, p)
  const sd = Math.sqrt(binomialVariance(n, p))
  const compare = (value: number, z: [number, number] | null): Approximation => ({
    value,
    z,
    error: Math.abs(value - exact),
    relativeError: exact === 0 ? null : Math.abs(value - exact) / exact,
  })
  const normal = (corrected: boolean) => {
    const [lower, upper] = normalLimits(query, corrected)
    const z: [number, number] = [(lower - mean) / sd, (upper - mean) / sd]
    const value = z[0] > 0 ? standardNormalCdf(-z[0]) - standardNormalCdf(-z[1]) : standardNormalCdf(z[1]) - standardNormalCdf(z[0])
    return compare(Math.max(0, value), z)
  }
  return {
    exact,
    mean,
    sd,
    corrected: normal(true),
    uncorrected: normal(false),
    poisson: compare(mean > 0 ? poissonQuery(mean, query) : binomialPmf(n, p, 0), null),
    // Reglas habituales para fiarse de cada una.
    normalOk: n * p >= 5 && n * (1 - p) >= 5,
    poissonOk: n >= 30 && p <= 0.1,
  }
}
