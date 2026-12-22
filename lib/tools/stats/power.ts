// Potencia de un contraste de la media de una normal con σ conocida (lema de Neyman-Pearson cuando H₁ es simple) y
// tamaño de muestra para una potencia dada.
import { standardNormalCdf } from "./special.ts"
import { standardNormalQuantile } from "./normal.ts"

export type Alternative = "greater" | "less" | "two"

export type PowerInput = { mu0: number; mu1: number; sigma: number; n: number; alpha: number; alternative: Alternative }

export type PowerResult = {
  standardError: number
  // Región crítica en términos de X̄: rechaza si X̄ > upper o X̄ < lower (los que existan).
  upper: number | null
  lower: number | null
  power: number
  beta: number
  // Tamaño real (probabilidad de rechazar bajo H₀): debe ser α.
  size: number
}

const cdf = standardNormalCdf

// Probabilidad de rechazar cuando la media verdadera es `mu`.
export function rejectionProbability(input: Omit<PowerInput, "mu1">, mu: number): number {
  const se = input.sigma / Math.sqrt(input.n)
  const { upper, lower } = region(input)
  let p = 0
  if (upper != null) p += 1 - cdf((upper - mu) / se)
  if (lower != null) p += cdf((lower - mu) / se)
  return p
}

function region(input: Omit<PowerInput, "mu1">) {
  const se = input.sigma / Math.sqrt(input.n)
  if (input.alternative === "greater") return { upper: input.mu0 + standardNormalQuantile(1 - input.alpha) * se, lower: null }
  if (input.alternative === "less") return { upper: null, lower: input.mu0 - standardNormalQuantile(1 - input.alpha) * se }
  const z = standardNormalQuantile(1 - input.alpha / 2)
  return { upper: input.mu0 + z * se, lower: input.mu0 - z * se }
}

export function power(input: PowerInput): PowerResult {
  const { upper, lower } = region(input)
  const power = rejectionProbability(input, input.mu1)
  return { standardError: input.sigma / Math.sqrt(input.n), upper, lower, power, beta: 1 - power, size: rejectionProbability(input, input.mu0) }
}

// Menor n con potencia ≥ target (búsqueda directa: en el contraste bilateral no hay fórmula cerrada exacta).
export function sampleSizeForPower(input: Omit<PowerInput, "n">, target: number): number | null {
  if (input.mu0 === input.mu1) return null
  const delta = Math.abs(input.mu1 - input.mu0)
  const start = Math.max(1, Math.floor(((standardNormalQuantile(1 - input.alpha) + standardNormalQuantile(target)) * input.sigma / delta) ** 2 * 0.5))
  for (let n = Math.max(1, start); n < 10_000_000; n++) {
    if (power({ ...input, n }).power >= target) return n
  }
  return null
}

export function powerCurve(input: Omit<PowerInput, "mu1">, low: number, high: number, points = 120): { x: number; y: number }[] {
  return Array.from({ length: points + 1 }, (_, i) => {
    const mu = low + ((high - low) * i) / points
    return { x: mu, y: rejectionProbability(input, mu) }
  })
}

// P-valor del contraste con la media observada.
export function pValue(input: Omit<PowerInput, "mu1">, observed: number): number {
  const z = (observed - input.mu0) / (input.sigma / Math.sqrt(input.n))
  if (input.alternative === "greater") return 1 - cdf(z)
  if (input.alternative === "less") return cdf(z)
  return 2 * (1 - cdf(Math.abs(z)))
}
