import { standardNormalCdf } from "./special.ts"

// Distribución normal N(μ, σ) con σ > 0.

export const normalPdf = (mu: number, sigma: number, x: number) =>
  Math.exp(-0.5 * ((x - mu) / sigma) ** 2) / (sigma * Math.sqrt(2 * Math.PI))

export const zScore = (mu: number, sigma: number, x: number) => (x - mu) / sigma

export const normalCdf = (mu: number, sigma: number, x: number) => standardNormalCdf(zScore(mu, sigma, x))

// P(a ≤ X ≤ b). En la cola derecha se resta por simetría (Φ(−za) − Φ(−zb)) para no perder cifras.
export function normalRange(mu: number, sigma: number, a: number, b: number): number {
  const za = zScore(mu, sigma, a)
  const zb = zScore(mu, sigma, b)
  const value = za > 0 ? standardNormalCdf(-za) - standardNormalCdf(-zb) : standardNormalCdf(zb) - standardNormalCdf(za)
  return Math.max(0, value)
}

export type NormalQuery =
  | { type: "le"; x: number }
  | { type: "ge"; x: number }
  | { type: "between"; a: number; b: number }

export function normalQuery(mu: number, sigma: number, query: NormalQuery): number {
  switch (query.type) {
    case "le":
      return normalRange(mu, sigma, -Infinity, query.x)
    case "ge":
      return normalRange(mu, sigma, query.x, Infinity)
    case "between":
      return normalRange(mu, sigma, query.a, query.b)
  }
}

// Cuantil de la normal estándar: el z con Φ(z) = p, para 0 < p < 1. Bisección sobre Φ (monótona y
// exacta en las colas): 200 pasos agotan la precisión de un doble.
export function standardNormalQuantile(p: number): number {
  if (!(p > 0 && p < 1)) return p === 0 ? -Infinity : p === 1 ? Infinity : NaN
  if (p === 0.5) return 0
  let lo = -40
  let hi = 40
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2
    if (mid === lo || mid === hi) break
    if (standardNormalCdf(mid) < p) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

export const normalQuantile = (mu: number, sigma: number, p: number) => mu + sigma * standardNormalQuantile(p)
