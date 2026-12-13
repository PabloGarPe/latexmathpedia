import { standardNormalQuantile } from "./normal.ts"
import { standardNormalCdf } from "./special.ts"
import { studentCdf, studentQuantile } from "./student.ts"

// Comparación de las medias de dos muestras independientes a partir de sus datos resumidos:
// intervalo de confianza de μ₁ − μ₂ y contraste de H₀: μ₁ − μ₂ = d₀.
//  · «welch»: varianzas desconocidas y no necesariamente iguales (t con los grados de Welch–Satterthwaite).
//  · «pooled»: varianzas desconocidas pero iguales (t con n₁ + n₂ − 2 grados y varianza combinada).
//  · «z»: las desviaciones típicas de las poblaciones son conocidas (normal).

export type TwoMeansMethod = "welch" | "pooled" | "z"
export type TwoMeansAlternative = "two" | "less" | "greater"

export type Sample = { mean: number; sd: number; n: number }

export type TwoMeans = {
  method: TwoMeansMethod
  kind: "z" | "t"
  difference: number
  standardError: number
  // Desviación típica combinada (solo en «pooled»).
  pooledSd: number | null
  // Grados de libertad (solo con la t; en Welch no suelen ser enteros).
  df: number | null
  // Valor crítico del intervalo (1 − α/2).
  intervalCritical: number
  margin: number
  lower: number
  upper: number
  statistic: number
  pValue: number
  // Valor crítico del contraste: ±c (bilateral), −c (cola izquierda) o c (cola derecha).
  testCritical: number
  rejection: [number, number][]
  reject: boolean
}

export function welchDf(a: Sample, b: Sample): number {
  const va = (a.sd * a.sd) / a.n
  const vb = (b.sd * b.sd) / b.n
  return (va + vb) ** 2 / ((va * va) / (a.n - 1) + (vb * vb) / (b.n - 1))
}

export function twoMeans(input: {
  a: Sample
  b: Sample
  method: TwoMeansMethod
  confidence: number
  hypothesizedDifference: number
  alternative: TwoMeansAlternative
}): TwoMeans {
  const { a, b, method, confidence, hypothesizedDifference, alternative } = input
  const alpha = 1 - confidence
  const kind = method === "z" ? "z" : "t"
  const difference = a.mean - b.mean

  let standardError: number
  let df: number | null = null
  let pooledSd: number | null = null
  if (method === "z") {
    standardError = Math.sqrt((a.sd * a.sd) / a.n + (b.sd * b.sd) / b.n)
  } else if (method === "pooled") {
    df = a.n + b.n - 2
    pooledSd = Math.sqrt(((a.n - 1) * a.sd * a.sd + (b.n - 1) * b.sd * b.sd) / df)
    standardError = pooledSd * Math.sqrt(1 / a.n + 1 / b.n)
  } else {
    df = welchDf(a, b)
    standardError = Math.sqrt((a.sd * a.sd) / a.n + (b.sd * b.sd) / b.n)
  }

  const cdf = (x: number) => (df == null ? standardNormalCdf(x) : studentCdf(df, x))
  const quantile = (p: number) => (df == null ? standardNormalQuantile(p) : studentQuantile(df, p))

  const intervalCritical = quantile(1 - alpha / 2)
  const margin = intervalCritical * standardError

  const statistic = (difference - hypothesizedDifference) / standardError
  const left = cdf(statistic)
  const right = cdf(-statistic)
  const tail = alternative === "less" ? left : alternative === "greater" ? right : 2 * Math.min(left, right)
  const pValue = Math.min(1, tail)

  const critical = alternative === "two" ? intervalCritical : quantile(1 - alpha)
  const rejection: [number, number][] =
    alternative === "two" ? [[-Infinity, -critical], [critical, Infinity]] : alternative === "less" ? [[-Infinity, -critical]] : [[critical, Infinity]]

  return {
    method,
    kind,
    difference,
    standardError,
    pooledSd,
    df,
    intervalCritical,
    margin,
    lower: difference - margin,
    upper: difference + margin,
    statistic,
    pValue,
    testCritical: alternative === "less" ? -critical : critical,
    rejection,
    reject: pValue < alpha,
  }
}
