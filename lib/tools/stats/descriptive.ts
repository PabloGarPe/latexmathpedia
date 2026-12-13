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

export type Bin = { from: number; to: number; count: number }

export const MAX_BINS = 50

// Número de clases de la regla de Sturges.
export const sturges = (n: number) => Math.ceil(Math.log2(Math.max(1, n))) + 1

// Clases de igual anchura entre el mínimo y el máximo: [from, to), y la última también incluye el máximo.
export function histogram(data: number[], classes = sturges(data.length)): Bin[] {
  if (data.length === 0) return []
  const min = Math.min(...data)
  const max = Math.max(...data)
  if (min === max) return [{ from: min - 0.5, to: max + 0.5, count: data.length }]
  const k = Math.min(MAX_BINS, Math.max(1, Math.trunc(classes)))
  const width = (max - min) / k
  const edge = (i: number) => (i === k ? max : min + i * width)
  const bins = Array.from({ length: k }, (_, i) => ({ from: edge(i), to: edge(i + 1), count: 0 }))
  for (const value of data) {
    let index = Math.min(k - 1, Math.floor((value - min) / width))
    // El redondeo puede dejar un dato que cae justo en un borde en la clase de al lado.
    if (value < bins[index].from) index--
    else if (index < k - 1 && value >= bins[index].to) index++
    bins[index].count++
  }
  return bins
}

// Diagrama de caja: los bigotes llegan al dato más extremo dentro de 1,5·RIC; lo de fuera son atípicos.
export function boxPlot(data: number[]) {
  const sorted = [...data].sort((a, b) => a - b)
  const q1 = percentile(sorted, 0.25)
  const median = percentile(sorted, 0.5)
  const q3 = percentile(sorted, 0.75)
  const lowerFence = q1 - 1.5 * (q3 - q1)
  const upperFence = q3 + 1.5 * (q3 - q1)
  const inside = sorted.filter((value) => value >= lowerFence && value <= upperFence)
  return {
    q1,
    median,
    q3,
    lowerFence,
    upperFence,
    low: Math.min(q1, inside[0]),
    high: Math.max(q3, inside[inside.length - 1]),
    min: sorted[0],
    max: sorted[sorted.length - 1],
    outliers: sorted.filter((value) => value < lowerFence || value > upperFence),
  }
}
