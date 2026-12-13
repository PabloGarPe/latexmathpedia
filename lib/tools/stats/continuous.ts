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
