// Cálculo diferencial en ℝⁿ (Análisis I, temas 3–5): gradiente, matriz jacobiana, hessiana, derivada direccional, polinomio de
// Taylor de orden 2, puntos críticos con su clasificación por la hessiana, teorema de la función implícita y de la función
// inversa. Las derivadas son simbólicas (`numeric/symbolic.ts`) y se evalúan en un punto sustituyendo las variables.
import { classifyForm, type FormReport } from "../geometry/vectors.ts"
import { evaluate, parseExpression, type Node, type Parsed } from "../numeric/expression.ts"
import { differentiate, num, simplify, substitute } from "../numeric/symbolic.ts"

export const VARIABLES = ["x", "y", "z"] as const

export type Point = number[]

export function parseScalar(text: string, vars: readonly string[]): Parsed<Node> {
  return parseExpression(text, vars, `Escribe una función de ${vars.join(", ")}.`)
}

export function valueAt(node: Node, vars: readonly string[], point: Point): number {
  const replacements: Record<string, Node> = {}
  vars.forEach((v, i) => (replacements[v] = num(point[i])))
  return evaluate(substitute(node, replacements), { v: 0, d: 0 }).v
}

export const partial = (node: Node, name: string): Node => simplify(differentiate(node, name))

export const gradientNodes = (node: Node, vars: readonly string[]): Node[] => vars.map((v) => partial(node, v))

export const hessianNodes = (node: Node, vars: readonly string[]): Node[][] => {
  const g = gradientNodes(node, vars)
  return g.map((gi) => vars.map((v) => partial(gi, v)))
}

export const jacobianNodes = (components: Node[], vars: readonly string[]): Node[][] => components.map((c) => gradientNodes(c, vars))

export const evalMatrix = (nodes: Node[][], vars: readonly string[], point: Point): number[][] => nodes.map((row) => row.map((n) => valueAt(n, vars, point)))

const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0)

export type Directional = { unit: number[]; value: number; norm: number; steepest: number[] | null }

// ∂f/∂v (x₀) = ∇f(x₀)·v/‖v‖ (si f es diferenciable en x₀). La dirección de máximo crecimiento es ∇f/‖∇f‖.
export function directional(gradient: number[], direction: number[]): Directional | null {
  const norm = Math.hypot(...direction)
  if (norm === 0) return null
  const unit = direction.map((d) => d / norm)
  const g = Math.hypot(...gradient)
  return { unit, value: dot(gradient, unit), norm: g, steepest: g === 0 ? null : gradient.map((v) => v / g) }
}

export type Taylor2 = { f0: number; gradient: number[]; hessian: number[][]; at: (h: number[]) => number }

export function taylor2(node: Node, vars: readonly string[], point: Point): Taylor2 {
  const f0 = valueAt(node, vars, point)
  const gradient = gradientNodes(node, vars).map((g) => valueAt(g, vars, point))
  const hessian = evalMatrix(hessianNodes(node, vars), vars, point)
  return {
    f0,
    gradient,
    hessian,
    at: (h) => f0 + dot(gradient, h) + 0.5 * h.reduce((s, hi, i) => s + hi * dot(hessian[i], h), 0),
  }
}

export type Critical = { point: Point; value: number; kind: "mínimo relativo" | "máximo relativo" | "punto de silla" | "no concluyente"; form: FormReport; hessian: number[][] }

export function classifyHessian(h: number[][]): { kind: Critical["kind"]; form: FormReport } {
  // Las entradas casi nulas (un punto crítico hallado con Newton nunca es exacto) cuentan como 0.
  const form = classifyForm(h.map((row) => row.map((v) => (Math.abs(v) < 1e-5 ? 0 : v))))
  const kind = form.kind === "definida positiva" ? "mínimo relativo" : form.kind === "definida negativa" ? "máximo relativo" : form.kind === "indefinida" ? "punto de silla" : "no concluyente"
  return { kind, form }
}

function solveLinear(a: number[][], b: number[]): number[] | null {
  const n = b.length
  const m = a.map((row, i) => [...row, b[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r
    if (Math.abs(m[p][c]) < 1e-13) return null
    ;[m[c], m[p]] = [m[p], m[c]]
    for (let r = 0; r < n; r++) {
      if (r === c) continue
      const k = m[r][c] / m[c][c]
      for (let j = c; j <= n; j++) m[r][j] -= k * m[c][j]
    }
  }
  return m.map((row, i) => row[n] / row[i])
}

// Puntos críticos de f en la caja [−range, range]ⁿ: Newton sobre ∇f = 0 desde una malla de puntos de partida.
export function criticalPoints(node: Node, vars: readonly string[], range: number): Critical[] {
  const n = vars.length
  const g = gradientNodes(node, vars)
  const h = hessianNodes(node, vars)
  const steps = n === 1 ? 41 : n === 2 ? 15 : 7
  const starts: Point[] = []
  const walk = (prefix: number[]) => {
    if (prefix.length === n) return void starts.push(prefix)
    for (let i = 0; i < steps; i++) walk([...prefix, -range + (2 * range * i) / (steps - 1) + 0.0137 * (prefix.length + 1)])
  }
  walk([])
  const found: Critical[] = []
  for (const start of starts) {
    let p = start
    let ok = false
    for (let it = 0; it < 60; it++) {
      const gv = g.map((e) => valueAt(e, vars, p))
      if (gv.some((v) => !Number.isFinite(v))) break
      if (Math.hypot(...gv) < 1e-12) (ok = true)
      if (ok) break
      const step = solveLinear(evalMatrix(h, vars, p), gv)
      if (!step) break
      p = p.map((v, i) => v - step[i])
      if (p.some((v) => !Number.isFinite(v) || Math.abs(v) > 10 * range)) break
    }
    if (!ok || p.some((v) => Math.abs(v) > range * 1.001)) continue
    const clean = p.map((v) => (Math.abs(v) < 1e-10 ? 0 : v))
    if (found.some((c) => Math.hypot(...c.point.map((v, i) => v - clean[i])) < 5e-3)) continue
    const hv = evalMatrix(h, vars, clean)
    found.push({ point: clean, value: valueAt(node, vars, clean), hessian: hv, ...classifyHessian(hv) })
  }
  return found.sort((a, b) => a.point[0] - b.point[0] || (a.point[1] ?? 0) - (b.point[1] ?? 0))
}

export type Implicit = { value: number; partials: number[]; solved: number; derivatives: number[] | null; applicable: boolean }

// F(x₁,…,xₙ, y) = 0 en un punto: si ∂F/∂y ≠ 0, y = g(x) y ∂g/∂xᵢ = −Fxᵢ/Fy.
export function implicitFunction(node: Node, vars: readonly string[], point: Point): Implicit {
  const partials = gradientNodes(node, vars).map((g) => valueAt(g, vars, point))
  const last = partials[partials.length - 1]
  const applicable = Math.abs(last) > 1e-12
  return { value: valueAt(node, vars, point), partials, solved: vars.length - 1, derivatives: applicable ? partials.slice(0, -1).map((p) => -p / last) : null, applicable }
}

export function determinant(m: number[][]): number {
  const n = m.length
  const a = m.map((r) => [...r])
  let det = 1
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r
    if (Math.abs(a[p][c]) < 1e-14) return 0
    if (p !== c) (([a[c], a[p]] = [a[p], a[c]]), (det = -det))
    det *= a[c][c]
    for (let r = c + 1; r < n; r++) {
      const k = a[r][c] / a[c][c]
      for (let j = c; j < n; j++) a[r][j] -= k * a[c][j]
    }
  }
  return det
}

export function inverseMatrix(m: number[][]): number[][] | null {
  const n = m.length
  const cols = Array.from({ length: n }, (_, j) => solveLinear(m, Array.from({ length: n }, (_, i) => (i === j ? 1 : 0))))
  if (cols.some((c) => c === null)) return null
  return Array.from({ length: n }, (_, i) => cols.map((c) => (c as number[])[i]))
}

export type InverseResult = { jacobian: number[][]; determinant: number; inverse: number[][] | null; image: number[] }

// Teorema de la función inversa para f: ℝⁿ → ℝⁿ: si det Df(x₀) ≠ 0, f es un difeomorfismo local y D(f⁻¹)(f(x₀)) = Df(x₀)⁻¹.
export function inverseFunction(components: Node[], vars: readonly string[], point: Point): InverseResult {
  const jacobian = evalMatrix(jacobianNodes(components, vars), vars, point)
  const det = determinant(jacobian)
  return { jacobian, determinant: det, inverse: Math.abs(det) > 1e-12 ? inverseMatrix(jacobian) : null, image: components.map((c) => valueAt(c, vars, point)) }
}
