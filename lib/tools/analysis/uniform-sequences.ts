// Sucesiones de funciones fₙ(x) sobre un intervalo (Análisis II, tema 4): límite puntual, norma del supremo ‖fₙ − f‖∞ para varios n y
// veredicto de convergencia uniforme; y polinomios de Bernstein (teorema de aproximación de Weierstrass). Numérico, en una malla.
import { evaluate, parseExpression, type Node, type Parsed } from "../numeric/expression.ts"

export type FamilyFn = (x: number, n: number) => number

// f_n(x) escrita con x y n; el intérprete llama y a la segunda variable.
export function parseFamily(text: string): Parsed<FamilyFn> {
  const parsed = parseExpression(text.replace(/(?<![a-zA-Z])n(?![a-zA-Z])/g, "y"), ["x", "y"], "Escribe fₙ(x), por ejemplo x^n.")
  if (!parsed.ok) return parsed
  const node: Node = parsed.value
  return { ok: true, value: (x, n) => evaluate(node, { v: x, d: 0 }, { v: n, d: 0 }).v }
}

export function parseLimit(text: string): Parsed<(x: number) => number> {
  const parsed = parseExpression(text, ["x"], "Escribe f(x).")
  if (!parsed.ok) return parsed
  return { ok: true, value: (x) => evaluate(parsed.value, { v: x, d: 0 }).v }
}

const GRID = 2000
export const NS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 10000, 100000]

export type Sup = { n: number; sup: number; at: number }

export function supNorm(g: (x: number) => number, a: number, b: number, extra: number[] = []): { sup: number; at: number } {
  let sup = 0
  let at = a
  // Además de la malla, puntos que se acercan a cada extremo geométricamente (el máximo de xⁿ o de n·x·e⁻ⁿˣ se esconde ahí).
  const near = Array.from({ length: 50 }, (_, k) => (b - a) * 2 ** -(k + 1)).flatMap((d) => [a + d, b - d])
  const points = [...Array.from({ length: GRID + 1 }, (_, i) => a + ((b - a) * i) / GRID), ...near, ...extra]
  for (const x of points) {
    const v = Math.abs(g(x))
    if (Number.isNaN(v)) return { sup: NaN, at: x }
    if (v > sup) (sup = v, (at = x))
  }
  // Refina alrededor del máximo.
  const h = (b - a) / GRID
  for (let k = -20; k <= 20; k++) {
    const x = Math.min(b, Math.max(a, at + (k * h) / 20))
    const v = Math.abs(g(x))
    if (v > sup) (sup = v, (at = x))
  }
  return { sup, at }
}

// Límite puntual estimado: fₙ(x) con n = 10⁶, comprobando que n = 10⁵ da lo mismo.
export function pointwiseLimit(f: FamilyFn, x: number): number | null {
  const [v5, v6] = [f(x, 1e5), f(x, 1e6)]
  return Number.isFinite(v6) && Math.abs(v6 - v5) <= 1e-3 * Math.max(1, Math.abs(v6)) ? v6 : null
}

export type UniformReport = {
  limitKnown: boolean
  samples: { x: number; limit: number | null }[]
  norms: Sup[]
  verdict: "uniforme" | "puntual, no uniforme" | "no converge puntualmente"
  explanation: string
  limitJump: boolean
}

export function analyzeFamily(f: FamilyFn, a: number, b: number, limit?: (x: number) => number): UniformReport {
  const xs = Array.from({ length: 9 }, (_, i) => a + ((b - a) * i) / 8)
  const lim = limit ?? ((x: number) => pointwiseLimit(f, x) ?? NaN)
  const samples = xs.map((x) => ({ x, limit: Number.isFinite(lim(x)) ? lim(x) : null }))
  const gridX = Array.from({ length: 401 }, (_, i) => a + ((b - a) * i) / 400)
  const nonConv = gridX.some((x) => !Number.isFinite(lim(x)))
  const norms: Sup[] = nonConv ? [] : NS.map((n) => ({ n, ...supNorm((x) => f(x, n) - lim(x), a, b) }))
  // Salto del límite en la malla fina.
  let jump = 0
  if (!nonConv) for (let i = 1; i < gridX.length; i++) jump = Math.max(jump, Math.abs(lim(gridX[i]) - lim(gridX[i - 1])))
  const limitJump = jump > 0.2 * Math.max(1e-9, ...gridX.map((x) => Math.abs(lim(x))), 0.5)
  if (nonConv) return { limitKnown: !!limit, samples, norms, verdict: "no converge puntualmente", explanation: "En algún punto del intervalo fₙ(x) no se estabiliza al crecer n.", limitJump: false }
  const last = norms[norms.length - 1].sup
  const first = norms[0].sup
  const uniform = last < 1e-2 * Math.max(first, 1e-12) || last < 1e-4
  return {
    limitKnown: !!limit,
    samples,
    norms,
    verdict: uniform ? "uniforme" : "puntual, no uniforme",
    explanation: uniform ? "‖fₙ − f‖∞ tiende a 0: la convergencia es uniforme." : `‖fₙ − f‖∞ no tiende a 0 (vale ${Number(last.toPrecision(4))} para n = ${NS[NS.length - 1]})${limitJump ? "; además el límite parece discontinuo y las fₙ continuas, lo que prueba que no es uniforme" : ""}.`,
    limitJump,
  }
}

// Polinomio de Bernstein Bₙ(f)(x) = Σ f(k/n)·C(n,k)·xᵏ(1−x)ⁿ⁻ᵏ en [0, 1], con los coeficientes binomiales por logaritmos.
export function bernstein(f: (x: number) => number, n: number, x: number): number {
  if (x <= 0) return f(0)
  if (x >= 1) return f(1)
  let logC = 0
  let sum = 0
  for (let k = 0; k <= n; k++) {
    if (k > 0) logC += Math.log((n - k + 1) / k)
    sum += f(k / n) * Math.exp(logC + k * Math.log(x) + (n - k) * Math.log(1 - x))
  }
  return sum
}

export const BERNSTEIN_NS = [1, 2, 5, 10, 20, 50, 100, 200, 500]

export function bernsteinErrors(f: (x: number) => number): Sup[] {
  return BERNSTEIN_NS.map((n) => ({ n, ...supNorm((x) => bernstein(f, n, x) - f(x), 0, 1) }))
}
