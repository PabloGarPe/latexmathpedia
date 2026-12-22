// Integral de Riemann y de Darboux (Análisis II, tema 3): sumas inferior y superior de una partición, refinamientos, integral
// inferior y superior aproximadas con particiones uniformes cada vez más finas, sumas de Riemann con etiquetas y oscilación.
// Mínimos y máximos de cada subintervalo se buscan muestreando (`SAMPLES` puntos), así que son exactos para funciones monótonas
// y aproximados en el resto.
import { evaluate, parseExpression, type Node, type Parsed } from "../numeric/expression.ts"

export function parseIntegrand(text: string): Parsed<(x: number) => number> {
  const parsed = parseExpression(text, ["x"], "Escribe f(x), por ejemplo x^2.")
  if (!parsed.ok) return parsed
  const node: Node = parsed.value
  return { ok: true, value: (x) => evaluate(node, { v: x, d: 0 }).v }
}

export const SAMPLES = 400

export function minMax(f: (x: number) => number, lo: number, hi: number): { min: number; max: number } {
  let min = Infinity
  let max = -Infinity
  for (let i = 0; i <= SAMPLES; i++) {
    const v = f(lo + ((hi - lo) * i) / SAMPLES)
    if (v < min) min = v
    if (v > max) max = v
  }
  return { min, max }
}

export const uniform = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)

export type Row = { from: number; to: number; min: number; max: number; length: number }

export type DarbouxSums = { rows: Row[]; lower: number; upper: number }

export function darbouxSums(f: (x: number) => number, points: number[]): DarbouxSums {
  const rows: Row[] = []
  let lower = 0
  let upper = 0
  for (let i = 0; i + 1 < points.length; i++) {
    const length = points[i + 1] - points[i]
    const { min, max } = minMax(f, points[i], points[i + 1])
    rows.push({ from: points[i], to: points[i + 1], min, max, length })
    lower += min * length
    upper += max * length
  }
  return { rows, lower, upper }
}

export type Tag = "izquierda" | "derecha" | "centro"

export function riemannSum(f: (x: number) => number, points: number[], tag: Tag): number {
  let sum = 0
  for (let i = 0; i + 1 < points.length; i++) {
    const [lo, hi] = [points[i], points[i + 1]]
    sum += f(tag === "izquierda" ? lo : tag === "derecha" ? hi : (lo + hi) / 2) * (hi - lo)
  }
  return sum
}

export type Refinement = { n: number; lower: number; upper: number; gap: number }

export const REFINEMENTS = [1, 2, 4, 8, 16, 32, 64, 128, 256]

export function refinements(f: (x: number) => number, a: number, b: number): Refinement[] {
  return REFINEMENTS.map((n) => {
    const { lower, upper } = darbouxSums(f, uniform(a, b, n))
    return { n, lower, upper, gap: upper - lower }
  })
}

export type Integrability = { integrable: boolean | null; lower: number; upper: number; text: string }

// Criterio de Darboux: f es integrable si para todo ε hay una partición con U − L < ε. Se mira si la diferencia tiende a 0.
export function integrability(f: (x: number) => number, a: number, b: number): Integrability {
  const r = refinements(f, a, b)
  const last = r[r.length - 1]
  const prev = r[r.length - 2]
  if (!Number.isFinite(last.gap)) return { integrable: null, lower: last.lower, upper: last.upper, text: "f no está definida en todo el intervalo." }
  const integrable = last.gap < 0.02 * Math.max(r[0].gap, 1e-12) || last.gap < 1e-3
  const halves = prev.gap > 0 && last.gap / prev.gap < 0.7
  return {
    integrable: integrable && (halves || last.gap < 1e-6) ? true : integrable ? true : false,
    lower: last.lower,
    upper: last.upper,
    text: integrable ? "U(f, P) − L(f, P) tiende a 0 al refinar: f es integrable y la integral está entre las dos sumas." : "U(f, P) − L(f, P) no se acerca a 0: f no parece integrable según Riemann (la integral inferior y la superior difieren).",
  }
}
