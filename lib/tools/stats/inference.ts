import { standardNormalQuantile } from "./normal.ts"
import { standardNormalCdf } from "./special.ts"
import { studentCdf, studentQuantile } from "./student.ts"

// Inferencia sobre una media y una proporción a partir de los datos resumidos de la muestra.
// «z» cuando la desviación típica de la población es conocida (o la muestra es grande y se usa la
// de la muestra como si lo fuera) y «t» de Student con n − 1 grados de libertad cuando no.

export type Statistic = "z" | "t"

// Valor crítico con `p` de probabilidad a su izquierda (p = 1 − α/2 para un intervalo bilateral).
export function criticalValue(kind: Statistic, p: number, n: number): number {
  return kind === "z" ? standardNormalQuantile(p) : studentQuantile(n - 1, p)
}

// Función de distribución del estadístico (la normal o la t con n − 1 grados).
const cdf = (kind: Statistic, n: number, x: number) => (kind === "z" ? standardNormalCdf(x) : studentCdf(n - 1, x))

export type MeanInterval = {
  kind: Statistic
  // Grados de libertad (solo con la t).
  df: number | null
  standardError: number
  critical: number
  margin: number
  lower: number
  upper: number
}

// IC de la media: x̄ ± c·s/√n, con c = z_{1−α/2} o t_{n−1; 1−α/2}.
export function meanInterval(input: { mean: number; sd: number; n: number; confidence: number; sigmaKnown: boolean }): MeanInterval {
  const { mean, sd, n, confidence, sigmaKnown } = input
  const kind: Statistic = sigmaKnown ? "z" : "t"
  const standardError = sd / Math.sqrt(n)
  const critical = criticalValue(kind, 1 - (1 - confidence) / 2, n)
  const margin = critical * standardError
  return { kind, df: kind === "t" ? n - 1 : null, standardError, critical, margin, lower: mean - margin, upper: mean + margin }
}

export type ProportionInterval = {
  proportion: number
  z: number
  // Aproximación normal (Wald): p̂ ± z·√(p̂(1−p̂)/n).
  wald: { standardError: number; margin: number; lower: number; upper: number; clipped: boolean }
  // Wilson: no se sale de [0, 1] y aguanta mejor las muestras pequeñas y las proporciones extremas.
  wilson: { center: number; margin: number; lower: number; upper: number }
  // La aproximación normal se considera aceptable con n·p̂ ≥ 5 y n·(1 − p̂) ≥ 5.
  normalApproximationOk: boolean
}

export function proportionInterval(input: { successes: number; n: number; confidence: number }): ProportionInterval {
  const { successes, n, confidence } = input
  const z = standardNormalQuantile(1 - (1 - confidence) / 2)
  const proportion = successes / n

  const standardError = Math.sqrt((proportion * (1 - proportion)) / n)
  const waldMargin = z * standardError
  const waldLower = proportion - waldMargin
  const waldUpper = proportion + waldMargin

  const z2 = z * z
  const denominator = 1 + z2 / n
  const center = (proportion + z2 / (2 * n)) / denominator
  const wilsonMargin = (z / denominator) * Math.sqrt((proportion * (1 - proportion)) / n + z2 / (4 * n * n))

  return {
    proportion,
    z,
    wald: {
      standardError,
      margin: waldMargin,
      lower: Math.max(0, waldLower),
      upper: Math.min(1, waldUpper),
      clipped: waldLower < 0 || waldUpper > 1,
    },
    wilson: { center, margin: wilsonMargin, lower: Math.max(0, center - wilsonMargin), upper: Math.min(1, center + wilsonMargin) },
    normalApproximationOk: n * proportion >= 5 && n * (1 - proportion) >= 5,
  }
}

export type Alternative = "two" | "less" | "greater"

export type MeanTest = {
  kind: Statistic
  df: number | null
  standardError: number
  statistic: number
  pValue: number
  // Valor crítico: ±c (bilateral), −c (cola izquierda) o c (cola derecha).
  critical: number
  // Región de rechazo como tramos [desde, hasta] del estadístico.
  rejection: [number, number][]
  reject: boolean
}

// Contraste de H₀: μ = μ₀ frente a μ ≠ μ₀, μ < μ₀ o μ > μ₀, con nivel de significación α.
export function meanTest(input: {
  mean: number
  mu0: number
  sd: number
  n: number
  sigmaKnown: boolean
  alternative: Alternative
  alpha: number
}): MeanTest {
  const { mean, mu0, sd, n, sigmaKnown, alternative, alpha } = input
  const kind: Statistic = sigmaKnown ? "z" : "t"
  const standardError = sd / Math.sqrt(n)
  const statistic = (mean - mu0) / standardError

  // Las colas se calculan con la cola contraria por simetría (F(−x)) para conservar las cifras.
  const left = cdf(kind, n, statistic)
  const right = cdf(kind, n, -statistic)
  const tail = alternative === "less" ? left : alternative === "greater" ? right : 2 * Math.min(left, right)
  const pValue = Math.min(1, tail)

  const critical = criticalValue(kind, alternative === "two" ? 1 - alpha / 2 : 1 - alpha, n)
  const rejection: [number, number][] =
    alternative === "two" ? [[-Infinity, -critical], [critical, Infinity]] : alternative === "less" ? [[-Infinity, -critical]] : [[critical, Infinity]]

  return {
    kind,
    df: kind === "t" ? n - 1 : null,
    standardError,
    statistic,
    pValue,
    critical: alternative === "less" ? -critical : critical,
    rejection,
    reject: pValue < alpha,
  }
}
