// Cálculos de las animaciones de Inferencia Estadística (#670). El azar va con semilla: el servidor y el navegador
// pintan lo mismo, y al mover un deslizador se sigue viendo la misma muestra.
import { seededRandom } from "../random.ts"
import { normalCdf, normalPdf, normalRange, standardNormalQuantile } from "../tools/stats/normal.ts"

export const normals = (seed: number, count: number) => {
  const random = seededRandom(seed)
  return Array.from({ length: count }, () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random()))
}

// --- Intervalos de confianza de la media, con σ conocida ---
export const POPULATION = { mu: 10, sigma: 2 }
export type Interval = { low: number; high: number; hit: boolean }
// Un intervalo por muestra. `z` es la media tipificada, y es lo único que decide si acierta: ni n ni σ influyen.
export function intervals(zs: number[], n: number, confidence: number): Interval[] {
  const critical = standardNormalQuantile((1 + confidence) / 2)
  const se = POPULATION.sigma / Math.sqrt(n)
  return zs.map((z) => ({ low: POPULATION.mu + (z - critical) * se, high: POPULATION.mu + (z + critical) * se, hit: Math.abs(z) <= critical }))
}

// --- Máxima verosimilitud ---
export type LikelihoodFamily = {
  id: "normal" | "exponencial" | "uniforme"
  text: string
  symbol: string
  data: number[]
  x: [number, number]
  top: number
  theta: [number, number]
  start: number
  mle: number
  pdf: (x: number, theta: number) => number
  // Dónde se agarra la curva: el valor de x que corresponde a θ, y al revés.
  grip: (theta: number) => number
  ungrip: (x: number) => number
}
const same = (value: number) => value
const SAMPLE = [2.1, 3.5, 1.8, 4.2, 2.7]
const TIMES = [0.3, 0.7, 1.1, 1.6, 2.8]
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length
export const FAMILIES: LikelihoodFamily[] = [
  { id: "normal", text: "Normal N(μ, 1)", symbol: "μ", data: SAMPLE, x: [-0.6, 6.6], top: 0.5, theta: [0, 6], start: 0.9, mle: mean(SAMPLE), pdf: (x, mu) => normalPdf(mu, 1, x), grip: same, ungrip: same },
  { id: "exponencial", text: "Exponencial E(θ)", symbol: "θ", data: TIMES, x: [-0.3, 5], top: 2.2, theta: [0.25, 2.5], start: 2.2, mle: 1 / mean(TIMES), pdf: (x, theta) => (x < 0 ? 0 : theta * Math.exp(-theta * x)), grip: (theta) => 1 / theta, ungrip: (x) => 1 / x },
  { id: "uniforme", text: "Uniforme U(0, θ)", symbol: "θ", data: TIMES, x: [-0.3, 6], top: 0.8, theta: [1.4, 5.5], start: 5, mle: Math.max(...TIMES), pdf: (x, theta) => (x >= 0 && x <= theta ? 1 / theta : 0), grip: same, ungrip: same },
]
export const likelihood = ({ data, pdf }: LikelihoodFamily, theta: number) => data.reduce((product, x) => product * pdf(x, theta), 1)
// Entre 0 y 1: qué parte del máximo se alcanza con este θ.
export const relativeLikelihood = (family: LikelihoodFamily, theta: number) => likelihood(family, theta) / likelihood(family, family.mle)

// Moneda trucada con P(cara) = 1/4. Las cinco primeras tiradas son cruz, como en el ejemplo de los apuntes.
export const COIN = 0.25
export const TOSSES = [...Array<boolean>(5).fill(false), ...Array.from({ length: 995 }, ((random) => () => random() < COIN)(seededRandom(8)))]
const xlogy = (x: number, y: number) => (x === 0 ? 0 : x * Math.log(y))
export function coinLikelihood(n: number, heads: number, p: number) {
  const best = heads / n
  return Math.exp(xlogy(heads, p) + xlogy(n - heads, 1 - p) - xlogy(heads, best) - xlogy(n - heads, 1 - best))
}
// Los p que explican lo visto al menos la mitad de bien que el mejor.
export function plausible(n: number, heads: number): [number, number] {
  const best = heads / n
  const edge = (outside: number) => {
    if (coinLikelihood(n, heads, outside) >= 0.5) return outside
    let [far, near] = [outside, best]
    for (let i = 0; i < 50; i++) {
      const middle = (far + near) / 2
      if (coinLikelihood(n, heads, middle) >= 0.5) near = middle
      else far = middle
    }
    return near
  }
  return [edge(0), edge(1)]
}

// --- Contrastes: X̄ con σ = 1, H₀: μ = 0 frente a H₁: μ = μ₁ ---
export const typeOne = (cut: number, n: number) => normalCdf(0, 1, -cut * Math.sqrt(n))
export const typeTwo = (cut: number, n: number, mu: number) => normalCdf(mu, 1 / Math.sqrt(n), cut)
export const cutFor = (alpha: number, n: number) => standardNormalQuantile(1 - alpha) / Math.sqrt(n)

// La recta en trozos para Neyman-Pearson. Los cortes caen en 1,645, así que los cuatro últimos trozos cuestan 0,05.
const EDGES = [-Infinity, ...Array.from({ length: 11 }, (_, i) => standardNormalQuantile(0.95) + 0.5 * (i - 7)), Infinity]
export type Cell = { from: number; to: number; cost: number; gain: number }
export const CELLS: Cell[] = EDGES.slice(1).map((to, i) => ({ from: EDGES[i], to, cost: normalRange(0, 1, EDGES[i], to), gain: normalRange(1, 1, EDGES[i], to) }))
export const spend = (picked: number[]) => picked.reduce((sum, i) => ({ cost: sum.cost + CELLS[i].cost, gain: sum.gain + CELLS[i].gain }), { cost: 0, gain: 0 })
// Se compran por cociente, de mejor a peor, mientras quepan en el presupuesto.
export function byRatio(budget: number): number[] {
  const picked: number[] = []
  let left = budget + 1e-9
  for (const i of CELLS.map((_, i) => i).sort((a, b) => CELLS[b].gain / CELLS[b].cost - CELLS[a].gain / CELLS[a].cost)) {
    if (CELLS[i].cost > left) break
    left -= CELLS[i].cost
    picked.push(i)
  }
  return picked.sort((a, b) => a - b)
}

// --- Ojiva empírica ---
// Distancia máxima entre la escalera y F, y dónde está.
export function maxDistance(values: number[], F: (x: number) => number) {
  const sorted = [...values].sort((a, b) => a - b)
  let best = { distance: 0, x: sorted[0], step: 0 }
  sorted.forEach((x, i) => {
    for (const step of [i / sorted.length, (i + 1) / sorted.length]) {
      const distance = Math.abs(step - F(x))
      if (distance > best.distance) best = { distance, x, step }
    }
  })
  return best
}

// --- Método de la transformación: x = F⁻¹(u) ---
export type Target = { id: string; text: string; x: [number, number]; F: (x: number) => number; inverse: (u: number) => number; pdf: ((x: number) => number) | null; values: number[]; bin: number; top: number }
const DICE = [0.2, 0.5, 0.3]
export const TARGETS: Target[] = [
  { id: "exponencial", text: "Exponencial", x: [0, 5], F: (x) => 1 - Math.exp(-Math.max(x, 0)), inverse: (u) => -Math.log(1 - u), pdf: (x) => Math.exp(-x), values: [], bin: 0.25, top: 1.15 },
  { id: "normal", text: "Normal", x: [0, 5], F: (x) => normalCdf(2.5, 0.7, x), inverse: (u) => 2.5 + 0.7 * standardNormalQuantile(u), pdf: (x) => normalPdf(2.5, 0.7, x), values: [], bin: 0.25, top: 0.75 },
  { id: "discreta", text: "Discreta", x: [0, 5], F: (x) => DICE.reduce((sum, p, i) => sum + (x >= i + 1 ? p : 0), 0), inverse: (u) => (u < DICE[0] ? 1 : u < DICE[0] + DICE[1] ? 2 : 3), pdf: null, values: DICE, bin: 1, top: 0.65 },
]

// --- ANOVA con tres grupos de cinco datos ---
// Lo que se aparta cada dato de la media de su grupo; en cada grupo suman 0.
export const RESIDUALS = [
  [-1.2, 0.7, -0.4, 1.3, -0.4],
  [0.9, -1.4, 0.3, -0.5, 0.7],
  [-0.8, 0.2, 1.5, -1.1, 0.2],
]
export const groupsOf = (means: number[], spread: number) => means.map((value, i) => RESIDUALS[i].map((residual) => value + spread * residual))
export function meanSquares(groups: number[][]) {
  const all = groups.flat()
  const total = mean(all)
  const factor = groups.reduce((sum, group) => sum + group.length * (mean(group) - total) ** 2, 0) / (groups.length - 1)
  const error = groups.reduce((sum, group) => sum + group.reduce((part, x) => part + (x - mean(group)) ** 2, 0), 0) / (all.length - groups.length)
  return { total, factor, error, f: factor / error }
}
// La F con 2 y 12 grados de libertad tiene fórmula cerrada.
export const fTail = (f: number) => (1 + f / 6) ** -6
export const fDensity = (f: number) => (1 + f / 6) ** -7
export const F_CRITICAL = 6 * (0.05 ** (-1 / 6) - 1)
export function fExperiments(seed: number, count: number, means: number[]): number[] {
  const noise = normals(seed, count * 15)
  return Array.from({ length: count }, (_, i) => meanSquares(means.map((value, g) => noise.slice(i * 15 + g * 5, i * 15 + g * 5 + 5).map((z) => value + z))).f)
}
