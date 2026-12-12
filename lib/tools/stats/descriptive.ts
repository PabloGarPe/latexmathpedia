// Estadística descriptiva de una muestra de datos.

export type Descriptive = {
  n: number
  sum: number
  mean: number
  median: number
  // Valores que más se repiten (vacío si todos aparecen una vez).
  modes: number[]
  min: number
  max: number
  range: number
  q1: number
  q3: number
  iqr: number
  // Varianza y desviación típica: poblacional (÷n) y muestral (÷(n−1); `null` con un solo dato).
  populationVariance: number
  populationSd: number
  sampleVariance: number | null
  sampleSd: number | null
  // Coeficiente de variación (σ/|media|, poblacional); `null` si la media es 0.
  coefficientOfVariation: number | null
}

// Percentil por interpolación lineal entre datos ordenados (método 7 de R, el de Excel `INC`).
export function percentile(sorted: number[], fraction: number): number {
  const position = (sorted.length - 1) * fraction
  const below = Math.floor(position)
  const above = Math.ceil(position)
  return sorted[below] + (sorted[above] - sorted[below]) * (position - below)
}

export function describe(data: number[]): Descriptive | null {
  const n = data.length
  if (n === 0) return null
  const sorted = [...data].sort((a, b) => a - b)
  const sum = sorted.reduce((total, value) => total + value, 0)
  const mean = sum / n
  const squares = sorted.reduce((total, value) => total + (value - mean) ** 2, 0)

  const counts = new Map<number, number>()
  for (const value of sorted) counts.set(value, (counts.get(value) ?? 0) + 1)
  const top = Math.max(...counts.values())
  const modes = top > 1 ? [...counts].filter(([, count]) => count === top).map(([value]) => value) : []

  const q1 = percentile(sorted, 0.25)
  const q3 = percentile(sorted, 0.75)
  const populationVariance = squares / n
  const populationSd = Math.sqrt(populationVariance)
  const sampleVariance = n > 1 ? squares / (n - 1) : null
  return {
    n,
    sum,
    mean,
    median: percentile(sorted, 0.5),
    modes,
    min: sorted[0],
    max: sorted[n - 1],
    range: sorted[n - 1] - sorted[0],
    q1,
    q3,
    iqr: q3 - q1,
    populationVariance,
    populationSd,
    sampleVariance,
    sampleSd: sampleVariance == null ? null : Math.sqrt(sampleVariance),
    coefficientOfVariation: mean === 0 ? null : populationSd / Math.abs(mean),
  }
}
