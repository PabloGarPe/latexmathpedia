// ANOVA de un factor (apuntes de IE, tema de contrastes): tabla de la descomposición SST = SSB + SSW, contraste
// F = MSB/MSW con la cola derecha de la F de Snedecor y comparaciones a posteriori por Bonferroni.
import { fisher } from "./continuous.ts"
import { studentQuantile } from "./student.ts"

export type AnovaGroup = { n: number; mean: number; variance: number; sum: number }

export type AnovaResult = {
  groups: AnovaGroup[]
  k: number
  total: number
  grandMean: number
  ssBetween: number
  ssWithin: number
  ssTotal: number
  dfBetween: number
  dfWithin: number
  msBetween: number
  msWithin: number
  f: number
  pValue: number
  rejects: boolean
  fCritical: number
  // R² = SSB/SST: proporción de la variabilidad explicada por el factor.
  eta2: number
  pooledSd: number
}

export function summarize(values: number[]): AnovaGroup {
  const n = values.length
  const sum = values.reduce((s, x) => s + x, 0)
  const mean = sum / n
  const variance = n > 1 ? values.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1) : 0
  return { n, mean, variance, sum }
}

export function oneWayAnova(data: number[][], alpha: number): AnovaResult | { error: string } {
  const k = data.length
  if (k < 2) return { error: "Hacen falta al menos dos grupos." }
  if (data.some((g) => g.length < 1)) return { error: "Cada grupo necesita al menos un dato." }
  const groups = data.map(summarize)
  const total = groups.reduce((s, g) => s + g.n, 0)
  if (total <= k) return { error: "Hace falta algún grupo con más de un dato para estimar la variabilidad dentro de los grupos." }
  const grandMean = groups.reduce((s, g) => s + g.sum, 0) / total
  const ssBetween = groups.reduce((s, g) => s + g.n * (g.mean - grandMean) ** 2, 0)
  const ssWithin = groups.reduce((s, g) => s + (g.n - 1) * g.variance, 0)
  const dfBetween = k - 1
  const dfWithin = total - k
  const msBetween = ssBetween / dfBetween
  const msWithin = ssWithin / dfWithin
  const f = msWithin > 0 ? msBetween / msWithin : ssBetween > 0 ? Infinity : 0
  const distribution = fisher(dfBetween, dfWithin)
  const pValue = Number.isFinite(f) ? distribution.upper(f) : 0
  return {
    groups,
    k,
    total,
    grandMean,
    ssBetween,
    ssWithin,
    ssTotal: ssBetween + ssWithin,
    dfBetween,
    dfWithin,
    msBetween,
    msWithin,
    f,
    pValue,
    rejects: pValue < alpha,
    fCritical: distribution.quantile(1 - alpha),
    eta2: ssBetween / (ssBetween + ssWithin),
    pooledSd: Math.sqrt(msWithin),
  }
}

export type Comparison = { i: number; j: number; difference: number; margin: number; low: number; high: number; significant: boolean }

// Intervalos de Bonferroni para las C(k, 2) diferencias de medias: nivel α/C para cada una, con la varianza combinada.
export function bonferroni(result: AnovaResult, alpha: number): Comparison[] {
  const pairs = (result.k * (result.k - 1)) / 2
  const t = studentQuantile(result.dfWithin, 1 - alpha / (2 * pairs))
  const out: Comparison[] = []
  for (let i = 0; i < result.k; i++) {
    for (let j = i + 1; j < result.k; j++) {
      const gi = result.groups[i]
      const gj = result.groups[j]
      const difference = gi.mean - gj.mean
      const margin = t * Math.sqrt(result.msWithin * (1 / gi.n + 1 / gj.n))
      out.push({ i, j, difference, margin, low: difference - margin, high: difference + margin, significant: Math.abs(difference) > margin })
    }
  }
  return out
}
