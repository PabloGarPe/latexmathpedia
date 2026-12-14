// Sistemas autónomos no lineales del plano, x′ = F(x, y), y′ = G(x, y) (Temas 10 y 11): puntos de equilibrio
// con Newton en dos variables desde una malla de semillas, clasificación por la jacobiana (el mismo
// clasificador que los campos lineales), separatrices de las sillas y nulclinas.

import type { CompiledField } from "../numeric/expression.ts"
import { planarOrbit, type Point, type Window } from "./integrate.ts"
import { classifyLinear, type Classification } from "./planar.ts"

export type Equilibrium = {
  x: number
  y: number
  jacobian: [[number, number], [number, number]]
  trace: number
  det: number
  disc: number
  classification: Classification
  // Autovalores (parte real e imaginaria) y, si son reales, sus autovectores.
  eigenvalues: { re: number; im: number }[]
  eigenvectors: [number, number][] | null
}

const size = (window: Window) => Math.max(window.x[1] - window.x[0], window.y[1] - window.y[0])

// Redondea lo que es entero o casi (1,0000000002 → 1) para que se lea bien.
const snap = (value: number, scale: number) => {
  const rounded = Math.round(value)
  return Math.abs(value - rounded) < 1e-9 * Math.max(1, scale) ? rounded : Math.abs(value) < 1e-12 * scale ? 0 : value
}

function newton(F: CompiledField, G: CompiledField, start: Point, scale: number): Point | null {
  let { x, y } = start
  for (let i = 0; i < 60; i++) {
    const f = F.partials(x, y)
    const g = G.partials(x, y)
    const det = f.dx * g.dy - f.dy * g.dx
    if (!Number.isFinite(det) || det === 0) return null
    const dx = (f.value * g.dy - f.dy * g.value) / det
    const dy = (f.dx * g.value - f.value * g.dx) / det
    x -= dx
    y -= dy
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null
    if (Math.hypot(dx, dy) < 1e-13 * Math.max(1, scale)) break
  }
  const residual = Math.hypot(F.value(x, y), G.value(x, y))
  return residual < 1e-9 ? { x, y } : null
}

export function jacobianAt(F: CompiledField, G: CompiledField, x: number, y: number): [[number, number], [number, number]] {
  const f = F.partials(x, y)
  const g = G.partials(x, y)
  return [[f.dx, f.dy], [g.dx, g.dy]]
}

export function classifyJacobian(j: [[number, number], [number, number]]) {
  const trace = j[0][0] + j[1][1]
  const det = j[0][0] * j[1][1] - j[0][1] * j[1][0]
  const disc = trace * trace - 4 * det
  const scale = Math.max(1, ...j.flat().map(Math.abs))
  const eps = 1e-9 * scale * scale
  const scalar = Math.abs(j[0][1]) <= 1e-9 * scale && Math.abs(j[1][0]) <= 1e-9 * scale && Math.abs(j[0][0] - j[1][1]) <= 1e-9 * scale
  const classification = classifyLinear({ trace, det, disc, scalar }, eps)
  const half = trace / 2
  let eigenvalues: { re: number; im: number }[]
  let eigenvectors: [number, number][] | null = null
  if (disc >= -eps) {
    const root = Math.sqrt(Math.max(0, disc)) / 2
    eigenvalues = [{ re: half + root, im: 0 }, { re: half - root, im: 0 }]
    eigenvectors = eigenvalues.map(({ re }) => {
      const [[a, b], [c, d]] = j
      const v: [number, number] = Math.abs(b) > 1e-12 * scale ? [b, re - a] : Math.abs(c) > 1e-12 * scale ? [re - d, c] : Math.abs(re - a) < Math.abs(re - d) ? [1, 0] : [0, 1]
      const norm = Math.hypot(v[0], v[1])
      return [v[0] / norm, v[1] / norm]
    })
  } else {
    const root = Math.sqrt(-disc) / 2
    eigenvalues = [{ re: half, im: root }, { re: half, im: -root }]
  }
  return { trace, det, disc, classification, eigenvalues, eigenvectors }
}

export function findEquilibria(F: CompiledField, G: CompiledField, window: Window, seeds = 14): Equilibrium[] {
  const scale = size(window)
  const found: Equilibrium[] = []
  const margin = 0.02 * scale
  for (let i = 0; i < seeds; i++)
    for (let j = 0; j < seeds; j++) {
      const start = { x: window.x[0] + ((i + 0.5) / seeds) * (window.x[1] - window.x[0]), y: window.y[0] + ((j + 0.5) / seeds) * (window.y[1] - window.y[0]) }
      const point = newton(F, G, start, scale)
      if (!point) continue
      if (point.x < window.x[0] - margin || point.x > window.x[1] + margin || point.y < window.y[0] - margin || point.y > window.y[1] + margin) continue
      if (found.some((other) => Math.hypot(other.x - point.x, other.y - point.y) < 1e-6 * scale)) continue
      const x = snap(point.x, scale)
      const y = snap(point.y, scale)
      const jacobian = jacobianAt(F, G, x, y)
      found.push({ x, y, jacobian, ...classifyJacobian(jacobian) })
      if (found.length >= 12) return found
    }
  return found.sort((a, b) => a.x - b.x || a.y - b.y)
}

// Las cuatro separatrices de una silla: desde el punto, un poco a cada lado de cada autovector, hacia
// delante por la inestable y hacia atrás por la estable.
export function separatrices(field: (x: number, y: number) => [number, number], equilibrium: Equilibrium, window: Window): { points: Point[]; stable: boolean }[] {
  if (equilibrium.classification.kind !== "saddle" || !equilibrium.eigenvectors) return []
  const offset = 1e-3 * size(window)
  const result: { points: Point[]; stable: boolean }[] = []
  equilibrium.eigenvectors.forEach((vector, k) => {
    const stable = equilibrium.eigenvalues[k].re < 0
    for (const side of [1, -1]) {
      const start = { x: equilibrium.x + side * offset * vector[0], y: equilibrium.y + side * offset * vector[1] }
      const orbit = planarOrbit(field, start, window)
      // La parte que se aleja de la silla: hacia delante si es inestable, hacia atrás si es estable.
      const points = stable ? orbit.points.slice(0, orbit.start + 1) : orbit.points.slice(orbit.start)
      result.push({ points: [{ x: equilibrium.x, y: equilibrium.y }, ...(stable ? points.reverse() : points)], stable })
    }
  })
  return result
}

export type Segment = [number, number, number, number]

// Curva de nivel f = 0 por cuadrados (marching squares) en una malla de la ventana. Las celdas donde f
// explota (una asíntota cambia de signo sin pasar por 0) se descartan.
export function zeroSet(f: (x: number, y: number) => number, window: Window, n = 70): Segment[] {
  const [xa, xb] = window.x
  const [ya, yb] = window.y
  const xs = Array.from({ length: n + 1 }, (_, i) => xa + ((xb - xa) * i) / n)
  const ys = Array.from({ length: n + 1 }, (_, j) => ya + ((yb - ya) * j) / n)
  const values = xs.map((x) => ys.map((y) => f(x, y)))
  const finite = values.flat().filter(Number.isFinite).map(Math.abs).sort((a, b) => a - b)
  const typical = finite.length ? finite[Math.floor(finite.length * 0.9)] : 1
  const segments: Segment[] = []
  const lerp = (a: number, b: number, va: number, vb: number) => a + ((b - a) * va) / (va - vb)
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const corners = [values[i][j], values[i + 1][j], values[i + 1][j + 1], values[i][j + 1]]
      if (corners.some((value) => !Number.isFinite(value) || Math.abs(value) > 50 * typical)) continue
      const points: [number, number][] = []
      const edges: [number, number, number, number, number, number][] = [
        [xs[i], ys[j], xs[i + 1], ys[j], corners[0], corners[1]],
        [xs[i + 1], ys[j], xs[i + 1], ys[j + 1], corners[1], corners[2]],
        [xs[i + 1], ys[j + 1], xs[i], ys[j + 1], corners[2], corners[3]],
        [xs[i], ys[j + 1], xs[i], ys[j], corners[3], corners[0]],
      ]
      for (const [x1, y1, x2, y2, v1, v2] of edges) {
        if ((v1 <= 0 && v2 > 0) || (v1 > 0 && v2 <= 0)) points.push([lerp(x1, x2, v1, v2), lerp(y1, y2, v1, v2)])
      }
      if (points.length === 2) segments.push([points[0][0], points[0][1], points[1][0], points[1][1]])
      else if (points.length === 4) segments.push([points[0][0], points[0][1], points[1][0], points[1][1]], [points[2][0], points[2][1], points[3][0], points[3][1]])
    }
  return segments
}
