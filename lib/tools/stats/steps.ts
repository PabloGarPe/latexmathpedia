import { texNumber } from "../format.ts"
import type { DiscreteQuery } from "./binomial.ts"
import { queryRange, queryTex } from "./discrete-form.ts"

// Desarrollo del cálculo de una probabilidad discreta, como líneas de LaTeX para el «Ver los pasos».

const MAX_LISTED_TERMS = 6

export function discreteSteps(options: {
  query: DiscreteQuery
  probability: number
  // Primer valor posible (0 salvo al contar ensayos).
  min?: number
  // Mayor valor posible (n en la binomial, Infinity en la Poisson).
  max: number
  // P(X = k) y P(lo ≤ X ≤ hi).
  pmf: (k: number) => number
  rangeProbability: (lo: number, hi: number) => number
  // Fórmula general en k, y con los datos sustituidos para un k concreto.
  general: string
  substituted: (k: number) => string
}): string[] {
  const { query, probability, min = 0, max, pmf, rangeProbability, general, substituted } = options
  const label = queryTex(query)
  const [first, hi] = queryRange(query, max)
  const lo = Math.max(min, first)
  const value = texNumber(probability)

  if (hi < lo) return [`${label}=0`]
  if (query.type === "eq") return [`${label}=${general}`, `=${substituted(query.k)}`, `=${value}`]

  const upper = Number.isFinite(hi) ? String(hi) : "\\infty"
  const lines = [`${label}=\\sum_{k=${lo}}^{${upper}}${general}`]
  const count = hi - lo + 1
  if (Number.isFinite(hi) && count <= MAX_LISTED_TERMS) {
    const terms = Array.from({ length: count }, (_, index) => texNumber(pmf(lo + index)))
    lines.push(`=${terms.join("+")}=${value}`)
  } else {
    lines.push(`=${value}${Number.isFinite(hi) ? `\\quad\\text{(suma de ${count} términos)}` : ""}`)
  }
  // «Mayor que» se resuelve a mano con la complementaria: es lo que se hace con las tablas.
  if ((query.type === "ge" || query.type === "gt") && lo > min) {
    const complement = rangeProbability(min, lo - 1)
    lines.push(`${label}=1-P(X\\le ${lo - 1})=1-${texNumber(complement)}=${value}`)
  }
  return lines
}
