// Estimación puntual (apuntes de IE): estimadores de los momentos y de máxima verosimilitud con su logverosimilitud y
// el error estándar asintótico 1/√(n·I(θ)), y la comparación de sesgo, varianza y ECM de los estimadores de θ en U(0, θ).

export type Family = "bernoulli" | "poisson" | "exponencial" | "geometrica" | "normal" | "uniforme"

export type Estimate = { name: string; symbol: string; moments: number; mle: number; se: number | null }

export type EstimationResult = {
  n: number
  mean: number
  estimates: Estimate[]
  logLikelihood: number
  // Logverosimilitud del estimador de los momentos cuando es distinto (menor o igual que la del MLE).
  logLikelihoodMoments: number | null
  note: string
}

const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0)

export function logLikelihood(family: Family, data: number[], theta: number[]): number {
  const n = data.length
  switch (family) {
    case "bernoulli": {
      const [p] = theta
      const s = sum(data)
      return (s === 0 ? 0 : s * Math.log(p)) + (n - s === 0 ? 0 : (n - s) * Math.log(1 - p))
    }
    case "poisson": {
      const [lambda] = theta
      return sum(data.map((x) => x * Math.log(lambda) - lambda - logFactorial(x)))
    }
    case "exponencial": {
      const [lambda] = theta
      return n * Math.log(lambda) - lambda * sum(data)
    }
    case "geometrica": {
      const [p] = theta
      return n * Math.log(p) + sum(data.map((x) => x - 1)) * Math.log(1 - p)
    }
    case "normal": {
      const [mu, variance] = theta
      return -(n / 2) * Math.log(2 * Math.PI * variance) - sum(data.map((x) => (x - mu) ** 2)) / (2 * variance)
    }
    case "uniforme": {
      const [t] = theta
      return data.every((x) => x >= 0 && x <= t) ? -n * Math.log(t) : -Infinity
    }
  }
}

function logFactorial(x: number): number {
  let s = 0
  for (let i = 2; i <= x; i++) s += Math.log(i)
  return s
}

export function validate(family: Family, data: number[]): string | null {
  if (data.length < 2) return "Hacen falta al menos 2 datos."
  if (family === "bernoulli" && data.some((x) => x !== 0 && x !== 1)) return "Los datos de una Bernoulli son 0 o 1."
  if (family === "poisson" && data.some((x) => !Number.isInteger(x) || x < 0)) return "Los datos de una Poisson son enteros ≥ 0."
  if (family === "poisson" && sum(data) === 0) return "Con todos los datos 0 el estimador de λ es 0 y la verosimilitud degenera."
  if (family === "exponencial" && data.some((x) => x <= 0)) return "Los datos de una exponencial son positivos."
  if (family === "geometrica" && data.some((x) => !Number.isInteger(x) || x < 1)) return "Los datos de una geométrica (nº de pruebas hasta el primer éxito) son enteros ≥ 1."
  if (family === "uniforme" && data.some((x) => x < 0)) return "En U(0, θ) los datos son ≥ 0."
  if (family === "uniforme" && Math.max(...data) <= 0) return "El máximo tiene que ser positivo."
  if (family === "bernoulli" && (sum(data) === 0 || sum(data) === data.length)) return "Con todos los datos iguales el MLE de p es 0 o 1 y no hay error estándar."
  return null
}

export function estimate(family: Family, data: number[]): EstimationResult {
  const n = data.length
  const mean = sum(data) / n
  const ss = sum(data.map((x) => (x - mean) ** 2))
  switch (family) {
    case "bernoulli":
      return { n, mean, estimates: [{ name: "Probabilidad de éxito", symbol: "p", moments: mean, mle: mean, se: Math.sqrt((mean * (1 - mean)) / n) }], logLikelihood: logLikelihood(family, data, [mean]), logLikelihoodMoments: null, note: "Coinciden: p̂ = X̄. I(p) = 1/(p(1−p))." }
    case "poisson":
      return { n, mean, estimates: [{ name: "Tasa", symbol: "λ", moments: mean, mle: mean, se: Math.sqrt(mean / n) }], logLikelihood: logLikelihood(family, data, [mean]), logLikelihoodMoments: null, note: "Coinciden: λ̂ = X̄. I(λ) = 1/λ." }
    case "exponencial":
      return { n, mean, estimates: [{ name: "Tasa", symbol: "λ", moments: 1 / mean, mle: 1 / mean, se: 1 / mean / Math.sqrt(n) }], logLikelihood: logLikelihood(family, data, [1 / mean]), logLikelihoodMoments: null, note: "Coinciden: λ̂ = 1/X̄. I(λ) = 1/λ². Es sesgado: E[λ̂] = nλ/(n−1)." }
    case "geometrica":
      return { n, mean, estimates: [{ name: "Probabilidad de éxito", symbol: "p", moments: 1 / mean, mle: 1 / mean, se: Math.sqrt(((1 / mean) ** 2 * (1 - 1 / mean)) / n) }], logLikelihood: logLikelihood(family, data, [1 / mean]), logLikelihoodMoments: null, note: "Coinciden: p̂ = 1/X̄. I(p) = 1/(p²(1−p))." }
    case "normal": {
      const variance = ss / n
      return {
        n,
        mean,
        estimates: [
          { name: "Media", symbol: "μ", moments: mean, mle: mean, se: Math.sqrt(variance / n) },
          { name: "Varianza (MLE y momentos: dividen por n)", symbol: "σ²", moments: variance, mle: variance, se: variance * Math.sqrt(2 / n) },
        ],
        logLikelihood: logLikelihood(family, data, [mean, variance]),
        logLikelihoodMoments: null,
        note: `El MLE de σ² es sesgado; el insesgado es S² = ${String(Number((ss / (n - 1)).toPrecision(6))).replace(".", ",")} (divide por n − 1).`,
      }
    }
    case "uniforme": {
      const max = Math.max(...data)
      const moments = 2 * mean
      return {
        n,
        mean,
        estimates: [{ name: "Extremo superior", symbol: "θ", moments, mle: max, se: null }],
        logLikelihood: logLikelihood(family, data, [max]),
        logLikelihoodMoments: logLikelihood(family, data, [moments]),
        note: "El MLE es el máximo de la muestra (sesgado hacia abajo) y el de los momentos es 2X̄ (insesgado). No es un modelo regular: no hay información de Fisher.",
      }
    }
  }
}

// Sesgo, varianza y ECM exactos de los estimadores de θ en U(0, θ) con muestra de tamaño n.
export type UniformComparison = { name: string; bias: number; variance: number; mse: number }

export function uniformEstimators(theta: number, n: number): UniformComparison[] {
  const make = (name: string, bias: number, variance: number) => ({ name, bias, variance, mse: bias * bias + variance })
  return [
    make("Momentos: 2X̄", 0, (theta * theta) / (3 * n)),
    make("MLE: X₍ₙ₎", -theta / (n + 1), (n * theta * theta) / ((n + 1) ** 2 * (n + 2))),
    make("Corregido: (n+1)X₍ₙ₎/n", 0, (theta * theta) / (n * (n + 2))),
  ]
}
