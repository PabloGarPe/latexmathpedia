// Métodos multipaso (Adams-Bashforth, Adams-Moulton y predictor-corrector) y regiones de estabilidad
// absoluta.

import { quotient, type Complex } from "../algebra/polynomial.ts"
import { odeStep } from "./ode.ts"

// y_{n+1} = y_n + h · Σ βⱼ f_{n+1−j}. En los explícitos j empieza en 1; en los implícitos, en 0.
const BASHFORTH: Record<number, number[]> = { 1: [1], 2: [3 / 2, -1 / 2], 3: [23 / 12, -16 / 12, 5 / 12], 4: [55 / 24, -59 / 24, 37 / 24, -9 / 24] }
const MOULTON: Record<number, number[]> = { 1: [1], 2: [1 / 2, 1 / 2], 3: [5 / 12, 8 / 12, -1 / 12], 4: [9 / 24, 19 / 24, -5 / 24, 1 / 24] }

export type MultistepFamily = "ab" | "am" | "pc"
export type MultistepMethod = { family: MultistepFamily; order: number }

export const MULTISTEP_METHODS: { id: string; label: string; method: MultistepMethod; tex: string }[] = [
  { id: "ab2", label: "Adams-Bashforth 2", method: { family: "ab", order: 2 }, tex: "y_{n+1}=y_n+\\tfrac h2(3f_n-f_{n-1})" },
  { id: "ab3", label: "Adams-Bashforth 3", method: { family: "ab", order: 3 }, tex: "y_{n+1}=y_n+\\tfrac h{12}(23f_n-16f_{n-1}+5f_{n-2})" },
  { id: "ab4", label: "Adams-Bashforth 4", method: { family: "ab", order: 4 }, tex: "y_{n+1}=y_n+\\tfrac h{24}(55f_n-59f_{n-1}+37f_{n-2}-9f_{n-3})" },
  { id: "am1", label: "Euler implícito", method: { family: "am", order: 1 }, tex: "y_{n+1}=y_n+hf_{n+1}" },
  { id: "am2", label: "Adams-Moulton 2 (trapecio)", method: { family: "am", order: 2 }, tex: "y_{n+1}=y_n+\\tfrac h2(f_{n+1}+f_n)" },
  { id: "am3", label: "Adams-Moulton 3", method: { family: "am", order: 3 }, tex: "y_{n+1}=y_n+\\tfrac h{12}(5f_{n+1}+8f_n-f_{n-1})" },
  { id: "am4", label: "Adams-Moulton 4", method: { family: "am", order: 4 }, tex: "y_{n+1}=y_n+\\tfrac h{24}(9f_{n+1}+19f_n-5f_{n-1}+f_{n-2})" },
  { id: "pc2", label: "Predictor-corrector AB2-AM2", method: { family: "pc", order: 2 }, tex: "y^{*}_{n+1}\\ (\\text{AB2}),\\qquad y_{n+1}=y_n+\\tfrac h2\\big(f(x_{n+1},y^{*}_{n+1})+f_n\\big)" },
  { id: "pc4", label: "Predictor-corrector AB4-AM4", method: { family: "pc", order: 4 }, tex: "y^{*}_{n+1}\\ (\\text{AB4}),\\qquad y_{n+1}=y_n+\\tfrac h{24}\\big(9f(x_{n+1},y^{*}_{n+1})+19f_n-5f_{n-1}+f_{n-2}\\big)" },
]

export const multistepMethod = (id: string) => MULTISTEP_METHODS.find((item) => item.id === id)

// Valores anteriores que necesita para dar un paso.
export function stepsNeeded({ family, order }: MultistepMethod): number {
  if (family === "ab" || family === "pc") return order
  return Math.max(1, order - 1)
}

type Field = { value: (x: number, y: number) => number; partials: (x: number, y: number) => { value: number; dy: number } }

// Resuelve y = base + h·β·f(x, y) con Newton.
function solveImplicit(f: Field, x: number, base: number, factor: number, start: number): number | null {
  let y = start
  for (let i = 0; i < 50; i++) {
    const { value, dy } = f.partials(x, y)
    const delta = (y - base - factor * value) / (1 - factor * dy)
    y -= delta
    if (!Number.isFinite(y)) return null
    if (Math.abs(delta) <= 1e-13 * Math.max(1, Math.abs(y))) return y
  }
  return null
}

// De x₀ a xEnd en n pasos. Los primeros valores que faltan salen de Runge-Kutta 4.
export function solveMultistep(method: MultistepMethod, f: Field, x0: number, y0: number, xEnd: number, n: number) {
  const h = (xEnd - x0) / n
  const points = [{ x: x0, y: y0 }]
  const slopes = [f.value(x0, y0)]
  const starting = stepsNeeded(method) - 1
  let problem: string | null = null
  for (let i = 0; i < n; i++) {
    const x = x0 + i * h
    const next = i === n - 1 ? xEnd : x0 + (i + 1) * h
    const y = points[i].y
    let value: number | null
    if (i < starting) value = odeStep("rk4", f.value, x, y, h).next
    else if (method.family === "am") {
      const beta = MOULTON[method.order]
      const known = beta.slice(1).reduce((sum, b, j) => sum + b * slopes[i - j], 0)
      value = solveImplicit(f, next, y + h * known, h * beta[0], y)
      if (value == null) problem = "Newton no consigue resolver la ecuación implícita de un paso: prueba con un paso más pequeño."
    } else {
      const predicted = y + h * BASHFORTH[method.order].reduce((sum, b, j) => sum + b * slopes[i - j], 0)
      if (method.family === "ab") value = predicted
      else {
        const beta = MOULTON[method.order]
        value = y + h * (beta[0] * f.value(next, predicted) + beta.slice(1).reduce((sum, b, j) => sum + b * slopes[i - j], 0))
      }
    }
    if (value == null || !Number.isFinite(value) || Math.abs(value) > 1e150) return { h, points, starting, end: null, problem: problem ?? "La solución aproximada se dispara." }
    points.push({ x: next, y: value })
    slopes.push(f.value(next, value))
  }
  return { h, points, starting, end: points[n].y, problem }
}

// --- Estabilidad absoluta: y′ = λy, z = hλ -------------------------------------------------------

export type StabilityId = "euler" | "heun" | "rk4" | string

const complex = (re: number, im = 0): Complex => ({ re, im })
const plus = (a: Complex, b: Complex) => complex(a.re + b.re, a.im + b.im)
const minus = (a: Complex, b: Complex) => complex(a.re - b.re, a.im - b.im)
const times = (a: Complex, b: Complex) => complex(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
const scaled = (a: Complex, k: number) => complex(a.re * k, a.im * k)

// Coeficientes en ξ, de mayor a menor grado, del polinomio característico del método en z.
function characteristic({ family, order }: MultistepMethod, z: Complex): Complex[] {
  if (family === "ab") {
    const beta = BASHFORTH[order]
    return [complex(1), ...beta.map((b, j) => minus(complex(j === 0 ? -1 : 0), scaled(z, b)))]
  }
  if (family === "am") {
    const beta = MOULTON[order]
    const degree = Math.max(1, order - 1)
    return Array.from({ length: degree + 1 }, (_, j) => {
      const own = scaled(z, -(beta[j] ?? 0))
      return plus(complex(j === 0 ? 1 : j === 1 ? -1 : 0), own)
    })
  }
  // PECE: ξˢ = ξˢ⁻¹ + z·(β₀*·ξ_pred + Σ βⱼ* ξˢ⁻ʲ), con ξ_pred = ξˢ⁻¹ + z·Σ αⱼ ξˢ⁻ʲ.
  const alpha = BASHFORTH[order]
  const beta = MOULTON[order]
  const coefficients = [complex(1)]
  for (let j = 1; j <= order; j++) {
    const predictor = plus(complex(j === 1 ? 1 : 0), scaled(z, alpha[j - 1]))
    const corrector = plus(times(scaled(z, beta[0]), predictor), scaled(z, beta[j] ?? 0))
    coefficients.push(minus(complex(j === 1 ? -1 : 0), corrector))
  }
  return coefficients
}

// Todas las raíces de un polinomio de coeficientes complejos (Durand-Kerner).
export function complexRoots(coefficients: Complex[]): Complex[] {
  const monic = coefficients.map((c) => quotient(c, coefficients[0]))
  const degree = monic.length - 1
  if (degree === 1) return [scaled(monic[1], -1)]
  const value = (z: Complex) => monic.reduce((sum, c) => plus(times(sum, z), c), complex(0))
  let roots = Array.from({ length: degree }, (_, k) => complex(0.9 * Math.cos((2 * Math.PI * k) / degree + 0.4), 0.9 * Math.sin((2 * Math.PI * k) / degree + 0.4)))
  for (let iteration = 0; iteration < 200; iteration++) {
    let change = 0
    roots = roots.map((z, i) => {
      const denominator = roots.reduce((product, other, j) => (i === j ? product : times(product, minus(z, other))), complex(1))
      if (denominator.re === 0 && denominator.im === 0) return plus(z, complex(1e-8, 1e-8))
      const step = quotient(value(z), denominator)
      change = Math.max(change, Math.hypot(step.re, step.im))
      return minus(z, step)
    })
    if (change < 1e-12) break
  }
  return roots
}

// Mayor módulo de las raíces (o |R(z)| en los Runge-Kutta): el método es estable en z si es ≤ 1.
export function amplification(id: StabilityId, z: Complex): number {
  if (id === "euler" || id === "heun" || id === "rk4") {
    const degree = id === "euler" ? 1 : id === "heun" ? 2 : 4
    let term = complex(1)
    let sum = complex(1)
    for (let k = 1; k <= degree; k++) {
      term = scaled(times(term, z), 1 / k)
      sum = plus(sum, term)
    }
    return Math.hypot(sum.re, sum.im)
  }
  const item = multistepMethod(id)
  if (!item) return NaN
  const coefficients = characteristic(item.method, z)
  if (Math.hypot(coefficients[0].re, coefficients[0].im) < 1e-12) return Infinity
  return Math.max(...complexRoots(coefficients).map((root) => Math.hypot(root.re, root.im)))
}

export const isStable = (id: StabilityId, z: Complex) => amplification(id, z) <= 1 + 1e-9

// La región como rectángulos: en cada fila de la malla, los tramos seguidos de celdas estables.
export function regionRects(inside: (z: Complex) => boolean, window: { x: [number, number]; y: [number, number] }, columns = 140, rows = 100) {
  const [left, right] = window.x
  const [bottom, top] = window.y
  const dx = (right - left) / columns
  const dy = (top - bottom) / rows
  const rects: { x0: number; x1: number; y0: number; y1: number }[] = []
  for (let j = 0; j < rows; j++) {
    const im = bottom + (j + 0.5) * dy
    let start: number | null = null
    for (let i = 0; i <= columns; i++) {
      const stable = i < columns && inside(complex(left + (i + 0.5) * dx, im))
      if (stable && start == null) start = i
      if (!stable && start != null) {
        rects.push({ x0: left + start * dx, x1: left + i * dx, y0: bottom + j * dy, y1: bottom + (j + 1) * dy })
        start = null
      }
    }
  }
  return rects
}

export const stabilityRegion = (id: StabilityId, window: { x: [number, number]; y: [number, number] }, columns = 140, rows = 100) =>
  regionRects((z) => isStable(id, z), window, columns, rows)

// Extremo izquierdo del intervalo de estabilidad sobre el eje real negativo; null si es todo ℝ⁻.
export function realLimit(inside: (z: Complex) => boolean): number | null {
  let last = 0
  for (let x = -0.01; x >= -50; x -= 0.01) {
    if (inside(complex(x))) {
      last = x
      continue
    }
    let [stable, unstable] = [last, x]
    for (let i = 0; i < 60; i++) {
      const middle = (stable + unstable) / 2
      if (inside(complex(middle))) stable = middle
      else unstable = middle
    }
    return stable
  }
  return null
}

export const realStabilityLimit = (id: StabilityId) => realLimit((z) => isStable(id, z))
