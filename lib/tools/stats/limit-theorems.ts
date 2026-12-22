// Desigualdades de Markov y de Tchebychev y teorema central del límite (apuntes de PyE, temas 0 y 3).
import { standardNormalCdf } from "./special.ts"
import { standardNormalQuantile } from "./normal.ts"

// Markov (X ≥ 0): P(X ≥ a) ≤ E[X]/a.
export const markovBound = (mean: number, a: number) => Math.min(1, mean / a)

// Tchebychev: P(|X − μ| ≥ kσ) ≤ 1/k², o con ε: P(|X − μ| ≥ ε) ≤ σ²/ε².
export const chebyshevBound = (variance: number, epsilon: number) => Math.min(1, variance / (epsilon * epsilon))

// Cota de Tchebychev para la media de n variables independientes de varianza σ²: P(|X̄ − μ| ≥ ε) ≤ σ²/(nε²).
export const meanChebyshevBound = (variance: number, n: number, epsilon: number) => Math.min(1, variance / (n * epsilon * epsilon))

// Tamaño n para el que la cota de Tchebychev de la media baja de δ (ley débil de los grandes números).
export const chebyshevSampleSize = (variance: number, epsilon: number, delta: number) => Math.ceil(variance / (delta * epsilon * epsilon))

export type Family = "normal" | "exponencial" | "uniforme"

// P(|X − μ| ≥ ε) exacta para tres familias, para compararla con la cota.
export function exactDeviation(family: Family, mu: number, sigma: number, epsilon: number): number {
  if (family === "normal") return 2 * (1 - standardNormalCdf(epsilon / sigma))
  if (family === "exponencial") {
    // Exp(λ = 1/μ), μ = σ: P(X ≥ μ + ε) + P(X ≤ μ − ε).
    const rate = 1 / mu
    return Math.exp(-rate * (mu + epsilon)) + (epsilon < mu ? 1 - Math.exp(-rate * (mu - epsilon)) : 0)
  }
  // Uniforme con media μ y desviación σ: semiancho w = σ√3.
  const half = sigma * Math.sqrt(3)
  return epsilon >= half ? 0 : 1 - epsilon / half
}

export type CltResult = { mean: number; sd: number; standardized: number; lower: number; upper: number }

// Suma (o media) de n variables independientes idénticas con media μ y desviación σ ≈ Normal por el TCL.
export function cltSum(n: number, mu: number, sigma: number, x: number): CltResult {
  const mean = n * mu
  const sd = sigma * Math.sqrt(n)
  const z = (x - mean) / sd
  return { mean, sd, standardized: z, lower: standardNormalCdf(z), upper: 1 - standardNormalCdf(z) }
}

export function cltMean(n: number, mu: number, sigma: number, x: number): CltResult {
  const sd = sigma / Math.sqrt(n)
  const z = (x - mu) / sd
  return { mean: mu, sd, standardized: z, lower: standardNormalCdf(z), upper: 1 - standardNormalCdf(z) }
}

// n mínimo para que P(|X̄ − μ| < ε) ≥ 1 − α según el TCL: n ≥ (z_{1−α/2} σ/ε)².
export function cltSampleSize(sigma: number, epsilon: number, alpha: number): number {
  return Math.ceil(((standardNormalQuantile(1 - alpha / 2) * sigma) / epsilon) ** 2)
}

// Corrección por continuidad: P(S ≤ k) para una suma de enteros ≈ Φ((k + ½ − nμ)/(σ√n)).
export function cltContinuity(n: number, mu: number, sigma: number, k: number): number {
  return standardNormalCdf((k + 0.5 - n * mu) / (sigma * Math.sqrt(n)))
}
