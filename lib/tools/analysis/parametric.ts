import { constant, evaluate, tex, type Node } from "../numeric/expression.ts"
import { differentiate } from "../numeric/symbolic.ts"
import { integrate, type Integral } from "./quadrature.ts"

// F(t) = ∫_{a(t)}^{b(t)} f(x, t) dx y su derivada: F′(t) = f(b, t)·b′ − f(a, t)·a′ + ∫ ∂f/∂t dx.
// Un extremo puede ser ±∞, si es fijo.

export type Limit = { infinite: 1 | -1 } | { node: Node }
export type Parametric = { integrand: Node; from: Limit; to: Limit }

const at = (node: Node, x: number, t: number) => evaluate(node, constant(x), constant(t)).v
export const limitAt = (limit: Limit, t: number) => ("infinite" in limit ? limit.infinite * Infinity : at(limit.node, 0, t))
const limitSlope = (limit: Limit, t: number) => ("infinite" in limit ? 0 : at(differentiate(limit.node, "t"), 0, t))

export function parametricIntegral({ integrand, from, to }: Parametric, t: number): Integral {
  return integrate((x) => at(integrand, x, t), limitAt(from, t), limitAt(to, t))
}

export type Derivative = { inside: Integral; upper: number; lower: number; total: number }

export function parametricDerivative({ integrand, from, to }: Parametric, t: number): Derivative {
  const partial = differentiate(integrand, "t")
  const [a, b] = [limitAt(from, t), limitAt(to, t)]
  const inside = integrate((x) => at(partial, x, t), a, b)
  const [slopeA, slopeB] = [limitSlope(from, t), limitSlope(to, t)]
  const upper = slopeB === 0 ? 0 : at(integrand, b, t) * slopeB
  const lower = slopeA === 0 ? 0 : at(integrand, a, t) * slopeA
  return { inside, upper, lower, total: inside.value + upper - lower }
}

// F′(t) por diferencias centradas con extrapolación, para comprobar la fórmula por otra vía.
export function numericDerivative(problem: Parametric, t: number, h = 1e-3): number {
  const F = (s: number) => parametricIntegral(problem, s).value
  const central = (step: number) => (F(t + step) - F(t - step)) / (2 * step)
  return (4 * central(h / 2) - central(h)) / 3
}

export const partialTex = ({ integrand }: Parametric) => tex(differentiate(integrand, "t"))
export const boundSlopeTex = (limit: Limit) => ("infinite" in limit ? "0" : tex(differentiate(limit.node, "t")))

// La menor función que domina a |∂f/∂t| en los t de [t₀, t₁]: φ(x) = sup_t |∂f/∂t(x, t)|, estimada en 25 valores de t.
// Si ∫ φ es finita se cumple la hipótesis del teorema.
export function dominating({ integrand, from, to }: Parametric, t0: number, t1: number): { phi: (x: number) => number; integral: Integral } {
  const partial = differentiate(integrand, "t")
  const ts = Array.from({ length: 25 }, (_, i) => t0 + ((t1 - t0) * i) / 24)
  const phi = (x: number) => {
    let most = 0
    for (const t of ts) {
      if (x < limitAt(from, t) || x > limitAt(to, t)) continue
      const value = Math.abs(at(partial, x, t))
      if (Number.isNaN(value)) return NaN
      most = Math.max(most, value)
    }
    return most
  }
  const ends = ts.map((t) => [limitAt(from, t), limitAt(to, t)])
  return { phi, integral: integrate(phi, Math.min(...ends.map(([a]) => a)), Math.max(...ends.map(([, b]) => b)), [], { maxLevel: 6 }) }
}
