import gammainc from "@stdlib/math-base-special-gammainc"
import fCdf from "@stdlib/stats-base-dists-f-cdf"
import fPdf from "@stdlib/stats-base-dists-f-pdf"
import fQuantile from "@stdlib/stats-base-dists-f-quantile"

// Distribuciones continuas con la misma forma: densidad, P(X ≤ x), P(X ≥ x) (calculada aparte para no
// perder cifras en la cola) y cuantil.

export type Continuous = {
  pdf: (x: number) => number
  cdf: (x: number) => number
  upper: (x: number) => number
  quantile: (p: number) => number
  // `null` si no existe para esos parámetros.
  mean: number | null
  variance: number | null
}

const clamp = (value: number) => Math.min(1, Math.max(0, value))

export function exponential(rate: number): Continuous {
  return {
    pdf: (x) => (x < 0 ? 0 : rate * Math.exp(-rate * x)),
    cdf: (x) => (x <= 0 ? 0 : -Math.expm1(-rate * x)),
    upper: (x) => (x <= 0 ? 1 : Math.exp(-rate * x)),
    quantile: (p) => -Math.log1p(-p) / rate,
    mean: 1 / rate,
    variance: 1 / (rate * rate),
  }
}

export function uniform(a: number, b: number): Continuous {
  const width = b - a
  return {
    pdf: (x) => (x < a || x > b ? 0 : 1 / width),
    cdf: (x) => clamp((x - a) / width),
    upper: (x) => clamp((b - x) / width),
    quantile: (p) => a + p * width,
    mean: (a + b) / 2,
    variance: (width * width) / 12,
  }
}

export const F_MAX_DF = 100000

export function fisher(d1: number, d2: number): Continuous {
  return {
    // Con 1 grado de libertad la densidad se dispara en 0: se evalúa un poco a la derecha.
    pdf: (x) => (x < 0 ? 0 : fPdf(x, d1, d2)),
    cdf: (x) => (x <= 0 ? 0 : fCdf(x, d1, d2)),
    // P(F_{d1,d2} ≥ x) = P(F_{d2,d1} ≤ 1/x).
    upper: (x) => (x <= 0 ? 1 : fCdf(1 / x, d2, d1)),
    quantile: (p) => fQuantile(p, d1, d2),
    mean: d2 > 2 ? d2 / (d2 - 2) : null,
    variance: d2 > 4 ? (2 * d2 * d2 * (d1 + d2 - 2)) / (d1 * (d2 - 2) ** 2 * (d2 - 4)) : null,
  }
}

// P(a ≤ X ≤ b), por la cola derecha si el tramo está a la derecha de la mediana.
export function probabilityBetween(distribution: Continuous, a: number, b: number): number {
  const value = distribution.cdf(a) > 0.5 ? distribution.upper(a) - distribution.upper(b) : distribution.cdf(b) - distribution.cdf(a)
  return Math.max(0, value)
}

// Gamma(α, λ) con forma α y tasa λ (media α/λ, varianza α/λ²): P(X ≤ x) = P(α, λx) con la gamma incompleta
// regularizada. El cuantil se busca por bisección sobre la cdf.
export function gamma(shape: number, rate: number): Continuous {
  const cdf = (x: number) => (x <= 0 ? 0 : gammainc(rate * x, shape, true, false))
  const upper = (x: number) => (x <= 0 ? 1 : gammainc(rate * x, shape, true, true))
  const logGamma = (z: number) => {
    // Lanczos (g = 7): suficiente para la densidad.
    const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]
    if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGammaPositive(1 - z, c)
    return logGammaPositive(z, c)
  }
  return {
    pdf: (x) => (x < 0 ? 0 : x === 0 ? (shape < 1 ? Infinity : shape === 1 ? rate : 0) : Math.exp(shape * Math.log(rate) + (shape - 1) * Math.log(x) - rate * x - logGamma(shape))),
    cdf,
    upper,
    quantile: (p) => {
      if (p <= 0) return 0
      let high = Math.max(1, shape / rate)
      while (cdf(high) < p && high < 1e12) high *= 2
      let low = 0
      for (let i = 0; i < 200; i++) {
        const mid = (low + high) / 2
        if (cdf(mid) < p) low = mid
        else high = mid
      }
      return (low + high) / 2
    },
    mean: shape / rate,
    variance: shape / (rate * rate),
  }
}

function logGammaPositive(z: number, c: number[]): number {
  const x = z - 1
  let sum = c[0]
  for (let i = 1; i < 9; i++) sum += c[i] / (x + i)
  const t = x + 7.5
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(sum)
}
