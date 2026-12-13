import { chiSquareQuantile } from "./chi-square.ts"

// Intervalo de confianza de la varianza (y de la desviación típica) de una población normal a partir
// de la cuasivarianza de la muestra: ((n−1)s² / χ²_{n−1; 1−α/2}, (n−1)s² / χ²_{n−1; α/2}).

export type VarianceInterval = {
  df: number
  variance: number
  // χ²_{n−1; α/2} y χ²_{n−1; 1−α/2}: los valores con α/2 y 1 − α/2 a su izquierda.
  chiLower: number
  chiUpper: number
  varianceLower: number
  varianceUpper: number
  sdLower: number
  sdUpper: number
}

export function varianceInterval(input: { variance: number; n: number; confidence: number }): VarianceInterval {
  const { variance, n, confidence } = input
  const df = n - 1
  const alpha = 1 - confidence
  const chiLower = chiSquareQuantile(df, alpha / 2)
  const chiUpper = chiSquareQuantile(df, 1 - alpha / 2)
  const varianceLower = (df * variance) / chiUpper
  const varianceUpper = (df * variance) / chiLower
  return { df, variance, chiLower, chiUpper, varianceLower, varianceUpper, sdLower: Math.sqrt(varianceLower), sdUpper: Math.sqrt(varianceUpper) }
}
