import { chiSquareCdf, chiSquareQuantile, chiSquareUpper } from "./chi-square.ts"
import type { Alternative } from "./inference.ts"
import { standardNormalQuantile } from "./normal.ts"
import { standardNormalCdf } from "./special.ts"

// Contrastes de proporciones (z), de la varianza, de bondad de ajuste y de independencia (χ²).

export type TestOutcome = {
  statistic: number
  pValue: number
  // Valores críticos (dos en un bilateral).
  critical: number[]
  // Región de rechazo como tramos [desde, hasta] del estadístico.
  rejection: [number, number][]
  reject: boolean
}

export function zTest(statistic: number, alternative: Alternative, alpha: number): TestOutcome {
  const left = standardNormalCdf(statistic)
  const right = standardNormalCdf(-statistic)
  const pValue = Math.min(1, alternative === "less" ? left : alternative === "greater" ? right : 2 * Math.min(left, right))
  const c = standardNormalQuantile(alternative === "two" ? 1 - alpha / 2 : 1 - alpha)
  const rejection: [number, number][] = alternative === "two" ? [[-Infinity, -c], [c, Infinity]] : alternative === "less" ? [[-Infinity, -c]] : [[c, Infinity]]
  const critical = alternative === "two" ? [-c, c] : alternative === "less" ? [-c] : [c]
  return { statistic, pValue, critical, rejection, reject: pValue < alpha }
}

// H₀: p = p₀ con x éxitos en n.
export function proportionTest(input: { successes: number; n: number; p0: number; alternative: Alternative; alpha: number }) {
  const { successes, n, p0, alternative, alpha } = input
  const proportion = successes / n
  const standardError = Math.sqrt((p0 * (1 - p0)) / n)
  return {
    proportion,
    standardError,
    normalApproximationOk: n * p0 >= 5 && n * (1 - p0) >= 5,
    ...zTest((proportion - p0) / standardError, alternative, alpha),
  }
}

// H₀: p₁ = p₂, con la proporción combinada en el error típico.
export function twoProportionsTest(input: { successes1: number; n1: number; successes2: number; n2: number; alternative: Alternative; alpha: number }) {
  const { successes1, n1, successes2, n2, alternative, alpha } = input
  const p1 = successes1 / n1
  const p2 = successes2 / n2
  const pooled = (successes1 + successes2) / (n1 + n2)
  const standardError = Math.sqrt(pooled * (1 - pooled) * (1 / n1 + 1 / n2))
  return {
    p1,
    p2,
    pooled,
    standardError,
    normalApproximationOk: Math.min(n1, n2) * Math.min(pooled, 1 - pooled) >= 5,
    // Sin variabilidad (0 o 100 % en las dos muestras) no hay diferencia que contrastar.
    ...zTest(standardError === 0 ? 0 : (p1 - p2) / standardError, alternative, alpha),
  }
}

// H₀: σ² = σ₀², con la cuasivarianza s² de una muestra normal: χ² = (n−1)s²/σ₀².
export function varianceTest(input: { variance: number; sigma0Squared: number; n: number; alternative: Alternative; alpha: number }) {
  const { variance, sigma0Squared, n, alternative, alpha } = input
  const df = n - 1
  const statistic = (df * variance) / sigma0Squared
  const left = chiSquareCdf(df, statistic)
  const right = chiSquareUpper(df, statistic)
  const pValue = Math.min(1, alternative === "less" ? left : alternative === "greater" ? right : 2 * Math.min(left, right))
  const critical =
    alternative === "two"
      ? [chiSquareQuantile(df, alpha / 2), chiSquareQuantile(df, 1 - alpha / 2)]
      : [chiSquareQuantile(df, alternative === "less" ? alpha : 1 - alpha)]
  const rejection: [number, number][] =
    alternative === "two" ? [[0, critical[0]], [critical[1], Infinity]] : alternative === "less" ? [[0, critical[0]]] : [[critical[0], Infinity]]
  return { df, statistic, pValue, critical, rejection, reject: pValue < alpha }
}

// χ² de Pearson siempre por la cola derecha.
function pearson(statistic: number, df: number, alpha: number): TestOutcome & { df: number } {
  const pValue = chiSquareUpper(df, statistic)
  const critical = chiSquareQuantile(df, 1 - alpha)
  return { df, statistic, pValue, critical: [critical], rejection: [[critical, Infinity]], reject: pValue < alpha }
}

// Bondad de ajuste: `weights` son las proporciones (o frecuencias) teóricas, en cualquier escala;
// `estimated`, los parámetros del modelo estimados con los mismos datos.
export function goodnessOfFit(input: { observed: number[]; weights: number[]; estimated: number; alpha: number }) {
  const { observed, weights, estimated, alpha } = input
  const total = observed.reduce((sum, value) => sum + value, 0)
  const weight = weights.reduce((sum, value) => sum + value, 0)
  const expected = weights.map((value) => (total * value) / weight)
  const contributions = observed.map((value, i) => (value - expected[i]) ** 2 / expected[i])
  const statistic = contributions.reduce((sum, value) => sum + value, 0)
  return { total, expected, contributions, smallExpected: expected.filter((value) => value < 5).length, ...pearson(statistic, observed.length - 1 - estimated, alpha) }
}

// Independencia (u homogeneidad) en una tabla de contingencia de al menos 2×2.
export function independence(table: number[][], alpha: number) {
  const rowTotals = table.map((row) => row.reduce((sum, value) => sum + value, 0))
  const columnTotals = table[0].map((_, j) => table.reduce((sum, row) => sum + row[j], 0))
  const total = rowTotals.reduce((sum, value) => sum + value, 0)
  const expected = rowTotals.map((row) => columnTotals.map((column) => (row * column) / total))
  const contributions = table.map((row, i) => row.map((value, j) => (value - expected[i][j]) ** 2 / expected[i][j]))
  const statistic = contributions.flat().reduce((sum, value) => sum + value, 0)
  const df = (table.length - 1) * (table[0].length - 1)
  return {
    total,
    rowTotals,
    columnTotals,
    expected,
    contributions,
    smallExpected: expected.flat().filter((value) => value < 5).length,
    // V de Cramér: tamaño de la asociación entre 0 y 1.
    cramer: Math.sqrt(statistic / (total * Math.min(table.length - 1, table[0].length - 1))),
    ...pearson(statistic, df, alpha),
  }
}
