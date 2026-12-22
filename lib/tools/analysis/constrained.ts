// Extremos condicionados con una restricción (Análisis II, tema 1): se resuelve el sistema de Lagrange ∇f = λ∇g, g = 0 con Newton
// desde una malla de puntos de partida, y cada punto se clasifica con la hessiana de la función de Lagrange L = f − λg restringida al
// espacio tangente (ker ∇g): definida positiva → mínimo condicionado, negativa → máximo, indefinida → ni uno ni otro.
import { classifyForm } from "../geometry/vectors.ts"
import { type Node } from "../numeric/expression.ts"
import { differentiate, mul, simplify, sub, variable } from "../numeric/symbolic.ts"
import { evalMatrix, gradientNodes, hessianNodes, valueAt } from "./multivariable.ts"

export type Constrained = { point: number[]; lambda: number; value: number; kind: "mínimo condicionado" | "máximo condicionado" | "ni máximo ni mínimo" | "no concluyente"; gradientG: number[] }

function solve(a: number[][], b: number[]): number[] | null {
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

// Base ortonormal del plano perpendicular a g (n = 2: un vector; n = 3: dos).
function tangentBasis(g: number[]): number[][] {
  const norm = Math.hypot(...g)
  const u = g.map((v) => v / norm)
  if (g.length === 2) return [[-u[1], u[0]]]
  const helper = Math.abs(u[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]
  const dotp = helper.reduce((s, v, i) => s + v * u[i], 0)
  const e1raw = helper.map((v, i) => v - dotp * u[i])
  const n1 = Math.hypot(...e1raw)
  const e1 = e1raw.map((v) => v / n1)
  const e2 = [u[1] * e1[2] - u[2] * e1[1], u[2] * e1[0] - u[0] * e1[2], u[0] * e1[1] - u[1] * e1[0]]
  return [e1, e2]
}

export function lagrange(f: Node, g: Node, vars: readonly string[], range: number): Constrained[] {
  const n = vars.length
  const all = [...vars, "l"]
  // Sistema: ∇f − λ∇g = 0 (n ecuaciones) y g = 0.
  const gf = gradientNodes(f, vars)
  const gg = gradientNodes(g, vars)
  const lam = variable("l")
  const equations: Node[] = [...gf.map((df, i) => simplify(sub(df, mul(lam, gg[i])))), g]
  const jac = equations.map((e) => all.map((v) => simplify(differentiate(e, v))))
  const lagrangeFn = sub(f, mul(lam, g))
  const steps = n === 2 ? 17 : 7
  const starts: number[][] = []
  const walk = (prefix: number[]) => {
    if (prefix.length === n) return void starts.push(prefix)
    for (let i = 0; i < steps; i++) walk([...prefix, -range + (2 * range * i) / (steps - 1) + 0.0173 * (prefix.length + 1)])
  }
  walk([])
  const found: Constrained[] = []
  for (const start of starts) {
    // λ inicial: el que mejor cumple ∇f = λ∇g en el punto de partida (con λ = 0 la jacobiana puede ser singular).
    const g0 = gg.map((e) => valueAt(e, vars, start))
    const f0 = gf.map((e) => valueAt(e, vars, start))
    const gg0 = g0.reduce((sum, v) => sum + v * v, 0)
    const lambda0 = gg0 > 1e-12 ? f0.reduce((sum, v, i) => sum + v * g0[i], 0) / gg0 : 0.5
    let p = [...start, Number.isFinite(lambda0) ? lambda0 : 0.5]
    let ok = false
    for (let it = 0; it < 80; it++) {
      const F = equations.map((e) => valueAt(e, all, p))
      if (F.some((v) => !Number.isFinite(v))) break
      if (Math.hypot(...F) < 1e-11) {
        ok = true
        break
      }
      const step = solve(evalMatrix(jac, all, p), F)
      if (!step) break
      p = p.map((v, i) => v - step[i])
      if (p.some((v) => !Number.isFinite(v) || Math.abs(v) > 1e3)) break
    }
    if (!ok) continue
    const point = p.slice(0, n).map((v) => (Math.abs(v) < 1e-10 ? 0 : v))
    if (point.some((v) => Math.abs(v) > range * 1.001)) continue
    if (found.some((c) => Math.hypot(...c.point.map((v, i) => v - point[i])) < 5e-5)) continue
    const lambda = p[n]
    const gradG = gg.map((e) => valueAt(e, vars, point))
    let kind: Constrained["kind"] = "no concluyente"
    if (Math.hypot(...gradG) > 1e-9) {
      const hl = hessianNodes(lagrangeFn, all).slice(0, n).map((row) => row.slice(0, n))
      const H = evalMatrix(hl, all, [...point, lambda])
      const basis = tangentBasis(gradG)
      const reduced = basis.map((u) => basis.map((v) => u.reduce((s, ui, i) => s + ui * H[i].reduce((t, hij, j) => t + hij * v[j], 0), 0)))
      const cleaned = reduced.map((r) => r.map((v) => (Math.abs(v) < 1e-9 ? 0 : v)))
      const k = classifyForm(cleaned).kind
      kind = k === "definida positiva" ? "mínimo condicionado" : k === "definida negativa" ? "máximo condicionado" : k === "indefinida" ? "ni máximo ni mínimo" : "no concluyente"
    }
    found.push({ point, lambda, value: valueAt(f, vars, point), kind, gradientG: gradG })
  }
  return found.sort((a, b) => a.value - b.value)
}

