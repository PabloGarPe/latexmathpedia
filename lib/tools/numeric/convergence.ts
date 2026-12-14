// Aceleración de la convergencia (Δ² de Aitken y Steffensen) y orden de convergencia observado.

import type { RootOptions, RootResult } from "./roots.ts"

type F = (x: number) => number

const AITKEN_COLUMNS = ["n", "xₙ", "xₙ₊₁", "xₙ₊₂", "x̂ₙ (Aitken)", "Error"]
const STEFFENSEN_COLUMNS = ["n", "xₙ", "g(xₙ)", "g(g(xₙ))", "xₙ₊₁", "Error"]

// x̂ = x − (Δx)² / Δ²x. Si Δ²x se anula, la sucesión ya no se puede acelerar.
export function aitkenTerm(x0: number, x1: number, x2: number): number {
  const second = x2 - 2 * x1 + x0
  return second === 0 ? x2 : x0 - (x1 - x0) ** 2 / second
}

function finish(method: "aitken" | "steffensen", g: F, columns: string[], rows: number[][], iterates: number[], converged: boolean, problem: string | null): RootResult {
  const root = problem || iterates.length === 0 ? null : iterates[iterates.length - 1]
  return {
    method,
    columns,
    rows,
    iterates,
    root,
    residual: root == null ? null : Math.abs(g(root) - root),
    converged,
    problem: problem ?? (converged ? null : "No se alcanzó la tolerancia en las iteraciones permitidas: sube el máximo o cambia g."),
  }
}

const escaped = "Las aproximaciones se salen del dominio de g o se escapan a infinito. Cambia el punto inicial o la función g."

// Aitken: se itera x = g(x) y, aparte, se acelera la sucesión con cada tres términos.
export function aitken(g: F, x0: number, { tolerance, maxIterations }: RootOptions): RootResult {
  const rows: number[][] = []
  const iterates: number[] = []
  let x = x0
  let previous = NaN
  for (let n = 0; n < maxIterations; n++) {
    const x1 = g(x)
    const x2 = g(x1)
    const accelerated = aitkenTerm(x, x1, x2)
    if (!Number.isFinite(accelerated) || Math.abs(accelerated) > 1e12) return finish("aitken", g, AITKEN_COLUMNS, rows, iterates, false, escaped)
    const error = Number.isNaN(previous) ? Math.abs(accelerated - x) : Math.abs(accelerated - previous)
    rows.push([n, x, x1, x2, accelerated, error])
    iterates.push(accelerated)
    if (error < tolerance) return finish("aitken", g, AITKEN_COLUMNS, rows, iterates, true, null)
    previous = accelerated
    x = x1
  }
  return finish("aitken", g, AITKEN_COLUMNS, rows, iterates, false, null)
}

// Steffensen: como Aitken, pero se vuelve a iterar desde el término acelerado (orden 2 sin derivadas).
export function steffensen(g: F, x0: number, { tolerance, maxIterations }: RootOptions): RootResult {
  const rows: number[][] = []
  const iterates: number[] = [x0]
  let x = x0
  for (let n = 1; n <= maxIterations; n++) {
    const x1 = g(x)
    const x2 = g(x1)
    const next = aitkenTerm(x, x1, x2)
    if (!Number.isFinite(next) || Math.abs(next) > 1e12) return finish("steffensen", g, STEFFENSEN_COLUMNS, rows, iterates, false, escaped)
    const error = Math.abs(next - x)
    rows.push([n, x, x1, x2, next, error])
    iterates.push(next)
    x = next
    if (error < tolerance) return finish("steffensen", g, STEFFENSEN_COLUMNS, rows, iterates, true, null)
  }
  return finish("steffensen", g, STEFFENSEN_COLUMNS, rows, iterates, false, null)
}

// Afina una aproximación a la raíz de h para medir errores contra ella (secante, hasta el redondeo).
export function refineRoot(h: F, x: number): number {
  let previous = x + 1e-6 * Math.max(1, Math.abs(x))
  let current = x
  let fPrevious = h(previous)
  for (let i = 0; i < 100; i++) {
    const fCurrent = h(current)
    if (fCurrent === 0 || fCurrent === fPrevious) return current
    const next = current - (fCurrent * (current - previous)) / (fCurrent - fPrevious)
    if (!Number.isFinite(next)) return current
    previous = current
    fPrevious = fCurrent
    current = next
    if (Math.abs(current - previous) <= 2 * Number.EPSILON * Math.max(1, Math.abs(current))) return current
  }
  return current
}

export type OrderRow = { k: number; error: number; order: number | null; constant: number | null }

// e_k = |x_k − x*|, p ≈ log(e_{k+1}/e_k) / log(e_k/e_{k−1}) y C = e_{k+1}/e_kᵖ. Con errores a nivel de
// redondeo los cocientes no dicen nada y se dejan sin valor.
export function convergenceTable(iterates: number[], root: number): OrderRow[] {
  const noise = 8 * Number.EPSILON * Math.max(1, Math.abs(root))
  const errors = iterates.map((x) => Math.abs(x - root))
  return errors.map((error, k) => {
    let order: number | null = null
    let constant: number | null = null
    const [before, next] = [errors[k - 1], errors[k + 1]]
    if (before !== undefined && next !== undefined && before > noise && error > noise && next > noise && before !== error) {
      const p = Math.log(next / error) / Math.log(error / before)
      if (Number.isFinite(p)) {
        order = p
        constant = next / error ** p
      }
    }
    return { k, error, order, constant }
  })
}

// El último orden estimado con sentido (los primeros pasos aún no están en el régimen asintótico).
export function estimatedOrder(rows: OrderRow[]): OrderRow | null {
  return [...rows].reverse().find((row) => row.order != null && row.order > 0 && row.order < 8) ?? null
}
