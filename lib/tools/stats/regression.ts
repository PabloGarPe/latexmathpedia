import { studentCdf, studentQuantile } from "./student.ts"

// Regresión lineal simple por mínimos cuadrados: y = a + b·x.

export type Point = { x: number; y: number }

export type Regression = {
  n: number
  meanX: number
  meanY: number
  sxx: number
  syy: number
  sxy: number
  slope: number
  intercept: number
  // Correlación y determinación; `null` si todas las y son iguales.
  r: number | null
  r2: number | null
  residualSumSquares: number
  // Error típico residual y contraste de H₀: b = 0; `null` con menos de 3 puntos.
  standardError: number | null
  slopeTest: { standardError: number; statistic: number; pValue: number; lower: number; upper: number } | null
}

// `null` con menos de 2 puntos o si todas las x son iguales (la recta sería vertical).
export function linearRegression(points: Point[], confidence = 0.95): Regression | null {
  const n = points.length
  if (n < 2) return null
  const meanX = points.reduce((sum, point) => sum + point.x, 0) / n
  const meanY = points.reduce((sum, point) => sum + point.y, 0) / n
  let sxx = 0
  let syy = 0
  let sxy = 0
  for (const { x, y } of points) {
    sxx += (x - meanX) ** 2
    syy += (y - meanY) ** 2
    sxy += (x - meanX) * (y - meanY)
  }
  if (sxx === 0) return null
  const slope = sxy / sxx
  const intercept = meanY - slope * meanX
  const residualSumSquares = points.reduce((sum, { x, y }) => sum + (y - intercept - slope * x) ** 2, 0)
  const r = syy === 0 ? null : Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)))
  const standardError = n > 2 ? Math.sqrt(residualSumSquares / (n - 2)) : null

  let slopeTest: Regression["slopeTest"] = null
  // Con un ajuste exacto (error 0) el estadístico no está definido.
  if (standardError != null && standardError > 1e-12 * Math.max(1, Math.sqrt(syy))) {
    const se = standardError / Math.sqrt(sxx)
    const statistic = slope / se
    const margin = studentQuantile(n - 2, 1 - (1 - confidence) / 2) * se
    slopeTest = { standardError: se, statistic, pValue: Math.min(1, 2 * studentCdf(n - 2, -Math.abs(statistic))), lower: slope - margin, upper: slope + margin }
  }

  return { n, meanX, meanY, sxx, syy, sxy, slope, intercept, r, r2: r == null ? null : r * r, residualSumSquares, standardError, slopeTest }
}
