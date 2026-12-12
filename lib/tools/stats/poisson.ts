import { logFactorial } from "./special.ts"
import { queryInterval, type DiscreteQuery } from "./binomial.ts"

// Distribución de Poisson de media λ > 0, para k = 0, 1, 2…

export const POISSON_MAX_LAMBDA = 1000

export function poissonPmf(lambda: number, k: number): number {
  if (!Number.isInteger(k) || k < 0) return 0
  return Math.exp(k * Math.log(lambda) - lambda - logFactorial(k))
}

// P(lo ≤ X ≤ hi). Con `hi = Infinity` se suma hasta que los términos dejan de importar (pasada la moda).
export function poissonRange(lambda: number, lo: number, hi: number): number {
  const from = Math.max(0, Math.ceil(lo))
  let sum = 0
  for (let k = from; k <= hi && k <= from + 2_000_000; k++) {
    const term = poissonPmf(lambda, k)
    sum += term
    if (k > lambda && term <= sum * 1e-17) break
  }
  return Math.min(1, sum)
}

export function poissonQuery(lambda: number, query: DiscreteQuery): number {
  const [lo, hi] = queryInterval(query)
  return poissonRange(lambda, lo, hi)
}
