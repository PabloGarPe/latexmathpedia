// Teoremas de Rolle, del valor medio (Lagrange) y de Cauchy (tema 6 de Introducción al Análisis): comprueba las hipótesis
// numéricamente (continuidad en [a, b], derivabilidad en (a, b)) y busca todos los puntos c que da la tesis. También el
// teorema de la función inversa: (f⁻¹)′(f(x₀)) = 1/f′(x₀). Derivadas simbólicas; un «sí» es «no se ha visto fallar».
import { evaluate, parseExpression, type Node, type Parsed } from "../numeric/expression.ts"
import { differentiate, simplify } from "../numeric/symbolic.ts"

export type Fn = { node: Node; derivative: Node }

export function parseFn(text: string): Parsed<Fn> {
  const parsed = parseExpression(text, ["x"], "Escribe una función de x, por ejemplo x^3 - x.")
  if (!parsed.ok) return parsed
  return { ok: true, value: { node: parsed.value, derivative: simplify(differentiate(parsed.value, "x")) } }
}

export const value = (node: Node, x: number) => evaluate(node, { v: x, d: 0 }).v

const GRID = 2000

export type Hypotheses = { continuous: boolean; continuousDetail: string; differentiable: boolean; differentiableDetail: string }

// Continuidad: saltos entre muestras vecinas mucho mayores que lo esperable; derivabilidad: f′ finita en el interior.
export function hypotheses(fn: Fn, a: number, b: number): Hypotheses {
  const h = (b - a) / GRID
  let continuous = true
  let continuousDetail = "f está definida y sin saltos en la malla de [a, b]."
  let previous = value(fn.node, a)
  let scale = 0
  for (let i = 0; i <= GRID; i++) scale = Math.max(scale, Math.abs(value(fn.node, a + i * h)) || 0)
  if (!Number.isFinite(previous)) (continuous = false, (continuousDetail = `f no está definida en x = ${a}.`))
  for (let i = 1; i <= GRID && continuous; i++) {
    const x = a + i * h
    const v = value(fn.node, x)
    if (!Number.isFinite(v)) (continuous = false, (continuousDetail = `f no está definida en x = ${Number(x.toPrecision(6))}.`))
    else if (Math.abs(v - previous) > 0.05 * Math.max(scale, 1) && Math.abs(v - previous) > 50 * Math.abs(value(fn.node, a + h) - value(fn.node, a)) + 1e-6) {
      continuous = false
      continuousDetail = `f salta cerca de x = ${Number(x.toPrecision(6))}.`
    }
    previous = v
  }
  let differentiable = true
  let differentiableDetail = "f′ está definida en todos los puntos de la malla de (a, b)."
  for (let i = 1; i < GRID; i++) {
    const x = a + i * h
    if (!Number.isFinite(value(fn.derivative, x))) {
      differentiable = false
      differentiableDetail = `f′ no existe cerca de x = ${Number(x.toPrecision(6))}.`
      break
    }
  }
  return { continuous, continuousDetail, differentiable, differentiableDetail }
}

// Ceros de g en (a, b): cambios de signo en la malla refinados por bisección, y ceros que tocan el eje (mínimos de |g|).
export function zerosOf(g: (x: number) => number, a: number, b: number): number[] {
  const roots: number[] = []
  const h = (b - a) / GRID
  const add = (x: number) => {
    if (x > a + 1e-9 && x < b - 1e-9 && !roots.some((r) => Math.abs(r - x) < 1e-6 * Math.max(1, b - a))) roots.push(x)
  }
  let x0 = a
  let g0 = g(x0)
  for (let i = 1; i <= GRID; i++) {
    const x1 = a + i * h
    const g1 = g(x1)
    if (Number.isFinite(g0) && Number.isFinite(g1)) {
      if (g0 === 0) add(x0)
      else if (g0 * g1 < 0) {
        let lo = x0
        let hi = x1
        for (let k = 0; k < 80; k++) {
          const mid = (lo + hi) / 2
          if (g(lo) * g(mid) <= 0) hi = mid
          else lo = mid
        }
        add((lo + hi) / 2)
      }
    }
    x0 = x1
    g0 = g1
  }
  return roots.sort((p, q) => p - q)
}

export type MeanValueResult = {
  hypotheses: Hypotheses
  // Rolle: f(a) = f(b).
  rolle: boolean
  slope: number
  points: number[]
}

export function lagrange(fn: Fn, a: number, b: number): MeanValueResult {
  const fa = value(fn.node, a)
  const fb = value(fn.node, b)
  const slope = (fb - fa) / (b - a)
  const points = zerosOf((x) => value(fn.derivative, x) - slope, a, b)
  return { hypotheses: hypotheses(fn, a, b), rolle: Math.abs(fb - fa) <= 1e-12 * Math.max(1, Math.abs(fa)), slope, points }
}

// Cauchy: (f(b) − f(a))·g′(c) = (g(b) − g(a))·f′(c).
export function cauchy(f: Fn, g: Fn, a: number, b: number): { points: number[]; df: number; dg: number; gDerivativeZero: boolean } {
  const df = value(f.node, b) - value(f.node, a)
  const dg = value(g.node, b) - value(g.node, a)
  const points = zerosOf((x) => df * value(g.derivative, x) - dg * value(f.derivative, x), a, b)
  const gDerivativeZero = zerosOf((x) => value(g.derivative, x), a, b).length > 0
  return { points, df, dg, gDerivativeZero }
}

// Teorema de la función inversa en x₀: si f′(x₀) ≠ 0, f es invertible cerca de x₀ y (f⁻¹)′(f(x₀)) = 1/f′(x₀).
export function inverseDerivative(fn: Fn, x0: number): { y0: number; slope: number; inverseSlope: number | null; invertible: boolean } {
  const slope = value(fn.derivative, x0)
  const y0 = value(fn.node, x0)
  const invertible = Number.isFinite(slope) && Math.abs(slope) > 1e-12
  return { y0, slope, inverseSlope: invertible ? 1 / slope : null, invertible }
}
