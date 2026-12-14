// De una fórmula de cuadratura a un método numérico: y(t₁) = y(t₀) + ∫ f(s, y(s)) ds, y cada forma de
// aproximar la integral da un método.

import type { CompiledField } from "./expression.ts"
import { odeStep, solveOde } from "./ode.ts"

export type StepRule = "izquierda" | "derecha" | "punto-medio" | "trapecio"

export const STEP_RULES: { id: StepRule; label: string; method: string; order: number; implicit: boolean; quadrature: string; tex: string }[] = [
  { id: "izquierda", label: "Rectángulo a la izquierda", method: "Euler explícito", order: 1, implicit: false, quadrature: "h\\,f(t_n,y_n)", tex: "y_{n+1}=y_n+h\\,f(t_n,y_n)" },
  { id: "derecha", label: "Rectángulo a la derecha", method: "Euler implícito", order: 1, implicit: true, quadrature: "h\\,f(t_{n+1},y_{n+1})", tex: "y_{n+1}=y_n+h\\,f(t_{n+1},y_{n+1})" },
  {
    id: "punto-medio",
    label: "Punto medio",
    method: "Punto medio implícito",
    order: 2,
    implicit: true,
    quadrature: "h\\,f\\big(t_n+\\tfrac h2,\\ \\tfrac{y_n+y_{n+1}}2\\big)",
    tex: "y_{n+1}=y_n+h\\,f\\big(t_n+\\tfrac h2,\\tfrac{y_n+y_{n+1}}2\\big)",
  },
  { id: "trapecio", label: "Trapecio", method: "Método del trapecio", order: 2, implicit: true, quadrature: "\\tfrac h2\\big(f(t_n,y_n)+f(t_{n+1},y_{n+1})\\big)", tex: "y_{n+1}=y_n+\\tfrac h2\\big(f(t_n,y_n)+f(t_{n+1},y_{n+1})\\big)" },
]

// Un paso; en los implícitos, Newton sobre z = y + h·Φ(z). Null si no converge.
export function quadratureStep(rule: StepRule, f: CompiledField, t: number, y: number, h: number): number | null {
  if (rule === "izquierda") return odeStep("euler", f.value, t, y, h).next
  const equation = (z: number): { value: number; slope: number } => {
    if (rule === "derecha") {
      const p = f.partials(t + h, z)
      return { value: z - y - h * p.value, slope: 1 - h * p.dy }
    }
    if (rule === "punto-medio") {
      const p = f.partials(t + h / 2, (y + z) / 2)
      return { value: z - y - h * p.value, slope: 1 - (h * p.dy) / 2 }
    }
    const p = f.partials(t + h, z)
    return { value: z - y - (h / 2) * (f.value(t, y) + p.value), slope: 1 - (h / 2) * p.dy }
  }
  let z = odeStep("euler", f.value, t, y, h).next
  for (let i = 0; i < 50; i++) {
    const { value, slope } = equation(z)
    const delta = value / slope
    z -= delta
    if (!Number.isFinite(z)) return null
    if (Math.abs(delta) <= 1e-13 * Math.max(1, Math.abs(z))) return z
  }
  return null
}

// La función constante o lineal que integra la regla en [t, t+h], usando los valores del método.
export function stepApproximant(rule: StepRule, f: CompiledField, t: number, y: number, next: number, h: number): (s: number) => number {
  if (rule === "trapecio") {
    const [left, right] = [f.value(t, y), f.value(t + h, next)]
    return (s) => left + ((right - left) * (s - t)) / h
  }
  const value = rule === "izquierda" ? f.value(t, y) : rule === "derecha" ? f.value(t + h, next) : f.value(t + h / 2, (y + next) / 2)
  return () => value
}

// Error en el extremo con n pasos.
export function solveWithRule(rule: StepRule, f: CompiledField, t0: number, y0: number, end: number, n: number): number | null {
  const h = (end - t0) / n
  let y = y0
  for (let i = 0; i < n; i++) {
    const next = quadratureStep(rule, f, t0 + i * h, y, h)
    if (next == null || !Number.isFinite(next)) return null
    y = next
  }
  return y
}

export const referenceValue = (f: CompiledField, t0: number, y0: number, end: number) => solveOde("rk4", f.value, t0, y0, end, 4000).end
