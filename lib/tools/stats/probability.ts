// Probabilidad elemental de los apuntes de PyE (tema inicial): fórmula de la probabilidad total y de Bayes sobre un
// sistema completo de sucesos, y probabilidades de un vector aleatorio discreto dado por su tabla conjunta (tema 1).

export type Partition = { labels: string[]; priors: number[]; likelihoods: number[] }

export type BayesReport = {
  total: number
  joint: number[]
  posteriors: number[]
  priorSum: number
  complete: boolean
  // P(Aᵢ | no B) con la probabilidad de no B = 1 − P(B).
  posteriorsNot: number[] | null
}

export function bayes({ priors, likelihoods }: Partition): BayesReport {
  const joint = priors.map((p, i) => p * likelihoods[i])
  const total = joint.reduce((s, x) => s + x, 0)
  const priorSum = priors.reduce((s, x) => s + x, 0)
  const notB = priors.map((p, i) => p * (1 - likelihoods[i]))
  const totalNot = notB.reduce((s, x) => s + x, 0)
  return {
    total,
    joint,
    posteriors: total > 0 ? joint.map((x) => x / total) : joint.map(() => NaN),
    priorSum,
    complete: Math.abs(priorSum - 1) < 1e-9,
    posteriorsNot: totalNot > 0 ? notB.map((x) => x / totalNot) : null,
  }
}

// --- Vector aleatorio discreto (X, Y) -------------------------------------------------------------------------------

export type Joint = { xs: number[]; ys: number[]; p: number[][] }

export type JointReport = {
  total: number
  marginalX: number[]
  marginalY: number[]
  meanX: number
  meanY: number
  varX: number
  varY: number
  covariance: number
  correlation: number | null
  independent: boolean
  // Mayor |P(x, y) − P(x)P(y)|: cuánto se aleja de la independencia.
  maxGap: number
  // P(Y = y | X = x) por filas (null si P(X = x) = 0).
  conditionalYgivenX: (number[] | null)[]
  conditionalXgivenY: (number[] | null)[]
  // Esperanzas condicionadas.
  regressionYonX: (number | null)[]
}

export function jointReport({ xs, ys, p }: Joint): JointReport {
  const marginalX = p.map((row) => row.reduce((s, v) => s + v, 0))
  const marginalY = ys.map((_, j) => p.reduce((s, row) => s + row[j], 0))
  const total = marginalX.reduce((s, v) => s + v, 0)
  const meanX = xs.reduce((s, x, i) => s + x * marginalX[i], 0)
  const meanY = ys.reduce((s, y, j) => s + y * marginalY[j], 0)
  const varX = xs.reduce((s, x, i) => s + (x - meanX) ** 2 * marginalX[i], 0)
  const varY = ys.reduce((s, y, j) => s + (y - meanY) ** 2 * marginalY[j], 0)
  let covariance = 0
  let maxGap = 0
  xs.forEach((x, i) =>
    ys.forEach((y, j) => {
      covariance += (x - meanX) * (y - meanY) * p[i][j]
      maxGap = Math.max(maxGap, Math.abs(p[i][j] - marginalX[i] * marginalY[j]))
    }),
  )
  const conditionalYgivenX = p.map((row, i) => (marginalX[i] > 0 ? row.map((v) => v / marginalX[i]) : null))
  const conditionalXgivenY = ys.map((_, j) => (marginalY[j] > 0 ? p.map((row) => row[j] / marginalY[j]) : null))
  return {
    total,
    marginalX,
    marginalY,
    meanX,
    meanY,
    varX,
    varY,
    covariance,
    correlation: varX > 1e-15 && varY > 1e-15 ? covariance / Math.sqrt(varX * varY) : null,
    independent: maxGap < 1e-9,
    maxGap,
    conditionalYgivenX,
    conditionalXgivenY,
    regressionYonX: conditionalYgivenX.map((row) => (row ? row.reduce((s, v, j) => s + v * ys[j], 0) : null)),
  }
}

// Distribución de la suma X + Y: valores distintos con su probabilidad.
export function sumDistribution({ xs, ys, p }: Joint): { value: number; probability: number }[] {
  const map = new Map<number, number>()
  xs.forEach((x, i) =>
    ys.forEach((y, j) => {
      const key = Math.round((x + y) * 1e9) / 1e9
      map.set(key, (map.get(key) ?? 0) + p[i][j])
    }),
  )
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([value, probability]) => ({ value, probability }))
}

// Lee la tabla: la primera fila son los valores de Y, la primera columna los de X y el resto las probabilidades.
// Las entradas pueden ser decimales con coma o punto, fracciones o porcentajes no (siempre en [0, 1]).
export function parseJoint(text: string, parse: (cell: string) => number | null): { ok: true; value: Joint } | { ok: false; error: string } {
  const rows = text.split(/\n/).map((r) => r.trim()).filter(Boolean).map((r) => r.split(/\s+/))
  if (rows.length < 2) return { ok: false, error: "Hacen falta al menos una fila de valores de Y y una fila de datos." }
  const width = rows[0].length + 1
  if (rows.length > 12 || width > 13) return { ok: false, error: "Como máximo 12 × 12 valores." }
  const ys: number[] = []
  for (const cell of rows[0]) {
    const v = parse(cell)
    if (v == null) return { ok: false, error: `«${cell}» no es un valor de Y.` }
    ys.push(v)
  }
  const xs: number[] = []
  const p: number[][] = []
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].length !== width) return { ok: false, error: `La fila ${i + 1} tiene que tener ${width} números: el valor de X y ${width - 1} probabilidades.` }
    const x = parse(rows[i][0])
    if (x == null) return { ok: false, error: `«${rows[i][0]}» no es un valor de X.` }
    xs.push(x)
    const row: number[] = []
    for (const cell of rows[i].slice(1)) {
      const v = parse(cell)
      if (v == null || v < 0 || v > 1) return { ok: false, error: `«${cell}» no es una probabilidad entre 0 y 1.` }
      row.push(v)
    }
    p.push(row)
  }
  if (new Set(xs).size !== xs.length || new Set(ys).size !== ys.length) return { ok: false, error: "Los valores de X (y los de Y) no pueden repetirse." }
  return { ok: true, value: { xs, ys, p } }
}

// --- Multinomial ----------------------------------------------------------------------------------------------------

export type MultinomialReport = {
  n: number
  probabilities: number[]
  pmf: number
  logPmf: number
  // Cada componente es Binomial(n, pᵢ).
  means: number[]
  variances: number[]
  // Cov(Xᵢ, Xⱼ) = −n pᵢ pⱼ.
  covariance: number[][]
  correlation: number[][]
}

const logFactorial = (n: number) => {
  let sum = 0
  for (let i = 2; i <= n; i++) sum += Math.log(i)
  return sum
}

export function multinomial(counts: number[], probabilities: number[]): MultinomialReport {
  const n = counts.reduce((s, c) => s + c, 0)
  const logPmf = logFactorial(n) - counts.reduce((s, c) => s + logFactorial(c), 0) + counts.reduce((s, c, i) => s + (c === 0 ? 0 : c * Math.log(probabilities[i])), 0)
  const covariance = probabilities.map((pi, i) => probabilities.map((pj, j) => (i === j ? n * pi * (1 - pi) : -n * pi * pj)))
  return {
    n,
    probabilities,
    pmf: Math.exp(logPmf),
    logPmf,
    means: probabilities.map((p) => n * p),
    variances: probabilities.map((p) => n * p * (1 - p)),
    covariance,
    correlation: covariance.map((row, i) => row.map((c, j) => (i === j ? 1 : c / Math.sqrt(covariance[i][i] * covariance[j][j])))),
  }
}

// P(vector) para todos los vectores con el mismo n (útil para comprobar que suman 1): enumeración de composiciones.
export function allCompositions(n: number, parts: number): number[][] {
  if (parts === 1) return [[n]]
  const out: number[][] = []
  for (let first = 0; first <= n; first++) for (const rest of allCompositions(n - first, parts - 1)) out.push([first, ...rest])
  return out
}
