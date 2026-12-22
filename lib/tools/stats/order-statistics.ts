// Estadígrafos de orden (apuntes de IE): para una muestra de tamaño n de una distribución con cdf F y densidad f,
//   P(X₍ₖ₎ ≤ x) = Σ_{j=k..n} C(n,j) F^j (1−F)^(n−j)   y   f_k(x) = n!/((k−1)!(n−k)!) F^(k−1) (1−F)^(n−k) f(x).
import { normalPdf, normalQuantile } from "./normal.ts"
import { standardNormalCdf, logChoose, logFactorial } from "./special.ts"

export type Base = { cdf: (x: number) => number; pdf: (x: number) => number; quantile: (p: number) => number }

export type OrderFamily = "uniforme" | "exponencial" | "normal"

export function base(family: OrderFamily, a: number, b: number): Base {
  if (family === "uniforme") return { cdf: (x) => Math.min(1, Math.max(0, (x - a) / (b - a))), pdf: (x) => (x < a || x > b ? 0 : 1 / (b - a)), quantile: (p) => a + p * (b - a) }
  if (family === "exponencial") return { cdf: (x) => (x <= 0 ? 0 : -Math.expm1(-a * x)), pdf: (x) => (x < 0 ? 0 : a * Math.exp(-a * x)), quantile: (p) => -Math.log1p(-p) / a }
  return { cdf: (x) => standardNormalCdf((x - a) / b), pdf: (x) => normalPdf(a, b, x), quantile: (p) => normalQuantile(a, b, p) }
}

// P(X₍ₖ₎ ≤ x) = P(al menos k observaciones ≤ x) = cola de una binomial B(n, F(x)).
export function orderCdf(n: number, k: number, F: number): number {
  if (F <= 0) return 0
  if (F >= 1) return 1
  let total = 0
  for (let j = k; j <= n; j++) total += Math.exp(logChoose(n, j) + j * Math.log(F) + (n - j) * Math.log1p(-F))
  return Math.min(1, total)
}

export function orderPdf(n: number, k: number, F: number, f: number): number {
  if (F <= 0 || F >= 1) return 0
  return Math.exp(logFactorial(n) - logFactorial(k - 1) - logFactorial(n - k) + (k - 1) * Math.log(F) + (n - k) * Math.log1p(-F)) * f
}

// Esperanza y varianza de X₍ₖ₎ por la regla de Simpson sobre los cuantiles: E[g(X₍ₖ₎)] = ∫ g(F⁻¹(u)) · Beta(k, n−k+1)(u) du.
export function orderMoments(n: number, k: number, quantile: (p: number) => number): { mean: number; variance: number } {
  const steps = 4000
  const lo = 1e-12
  const hi = 1 - 1e-12
  const h = (hi - lo) / steps
  const logConst = logFactorial(n) - logFactorial(k - 1) - logFactorial(n - k)
  let m1 = 0
  let m2 = 0
  for (let i = 0; i <= steps; i++) {
    const u = lo + i * h
    const w = i === 0 || i === steps ? 1 : i % 2 ? 4 : 2
    const density = Math.exp(logConst + (k - 1) * Math.log(u) + (n - k) * Math.log1p(-u))
    const x = quantile(u)
    m1 += w * density * x
    m2 += w * density * x * x
  }
  m1 *= h / 3
  m2 *= h / 3
  return { mean: m1, variance: m2 - m1 * m1 }
}
