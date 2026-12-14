// Método gráfico para dos variables: vértices exactos de la región factible (intersecciones de pares de
// rectas con fracciones), polígono recortado a la ventana del dibujo y óptimo. El estado (óptimo, no
// acotado, infactible) lo da el símplex, que es exacto, y los vértices lo corroboran.

import { add, div, fractionText, isZero, mul, neg, sign, sub, toNumber, ZERO, type Fraction } from "../algebra/fraction.ts"
import type { Constraint, LinearProgram } from "./lp.ts"
import { solveSimplex, type SimplexStatus } from "./simplex.ts"

export type Vertex = { x: Fraction; y: Fraction; value: Fraction }
export type Point = [number, number]

export type GraphicalModel = {
  status: SimplexStatus
  vertices: Vertex[]
  bounded: boolean
  // Vértices con el valor óptimo (dos si hay óptimos múltiples sobre una arista); vacío si no hay óptimo.
  optimum: Vertex[]
  // Si el óptimo se repite a lo largo de una semirrecta (región no acotada).
  optimumRay: boolean
  objective: Fraction | null
  view: { xMax: number; yMax: number }
  polygon: Point[]
}

type HalfPlane = { a: Fraction; b: Fraction; c: Fraction; rel: "<=" | ">=" | "=" }

const evaluate = (h: HalfPlane, x: Fraction, y: Fraction) => sub(add(mul(h.a, x), mul(h.b, y)), h.c)

function satisfies(h: HalfPlane, x: Fraction, y: Fraction) {
  const s = sign(evaluate(h, x, y))
  return h.rel === "<=" ? s <= 0 : h.rel === ">=" ? s >= 0 : s === 0
}

export function isGraphical(program: LinearProgram) {
  return program.c.length === 2
}

// ¿Hay una dirección d ≥ 0, d ≠ 0, con A d ≤ 0 (según cada relación)? Entonces la región no está acotada.
function hasRecessionRay(program: LinearProgram): boolean {
  const homogeneous: LinearProgram = {
    sense: "max",
    c: [fractionOne(), fractionOne()],
    constraints: [
      ...program.constraints.map((constraint): Constraint => ({ a: constraint.a, rel: constraint.rel, b: ZERO })),
      { a: [fractionOne(), fractionOne()], rel: "<=", b: fractionOne() },
    ],
  }
  const result = solveSimplex(homogeneous, { method: "two-phase", rule: "bland" })
  return result.status === "optimal" && sign(result.objective!) > 0
}
const fractionOne = (): Fraction => ({ n: BigInt(1), d: BigInt(1) })

// Recorta un polígono (convexo) con un semiplano a·x + b·y ≤ c (Sutherland-Hodgman, en coma flotante).
function clip(polygon: Point[], a: number, b: number, c: number): Point[] {
  const eps = 1e-9 * (Math.abs(c) + Math.abs(a) + Math.abs(b) + 1)
  const inside = (p: Point) => a * p[0] + b * p[1] - c <= eps
  const out: Point[] = []
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i]
    const q = polygon[(i + 1) % polygon.length]
    const pIn = inside(p)
    const qIn = inside(q)
    if (pIn) out.push(p)
    if (pIn !== qIn) {
      const dp = a * p[0] + b * p[1] - c
      const dq = a * q[0] + b * q[1] - c
      const t = dp / (dp - dq)
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])])
    }
  }
  return out
}

// Extremos de la recta a·x + b·y = c dentro de [0, X] × [0, Y].
export function clipLine(a: number, b: number, c: number, X: number, Y: number): [Point, Point] | null {
  const points: Point[] = []
  const push = (x: number, y: number) => {
    if (x < -1e-9 || x > X + 1e-9 || y < -1e-9 || y > Y + 1e-9) return
    if (!points.some((p) => Math.abs(p[0] - x) < 1e-9 * (X + 1) && Math.abs(p[1] - y) < 1e-9 * (Y + 1))) points.push([x, y])
  }
  if (Math.abs(b) > 1e-12) {
    push(0, c / b)
    push(X, (c - a * X) / b)
  }
  if (Math.abs(a) > 1e-12) {
    push(c / a, 0)
    push((c - b * Y) / a, Y)
  }
  return points.length >= 2 ? [points[0], points[1]] : null
}

const finitePositive = (value: number) => (Number.isFinite(value) && value > 0 ? value : 0)

export function analyzeGraphical(program: LinearProgram): GraphicalModel {
  const result = solveSimplex(program, { method: "two-phase", rule: "bland" })
  const planes: HalfPlane[] = program.constraints.map((constraint) => ({ a: constraint.a[0], b: constraint.a[1], c: constraint.b, rel: constraint.rel }))
  const axes: HalfPlane[] = [
    { a: neg(fractionOne()), b: ZERO, c: ZERO, rel: "<=" },
    { a: ZERO, b: neg(fractionOne()), c: ZERO, rel: "<=" },
  ]
  const all = [...planes, ...axes]

  const vertices: Vertex[] = []
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const det = sub(mul(all[i].a, all[j].b), mul(all[j].a, all[i].b))
      if (isZero(det)) continue
      const x = div(sub(mul(all[i].c, all[j].b), mul(all[j].c, all[i].b)), det)
      const y = div(sub(mul(all[i].a, all[j].c), mul(all[j].a, all[i].c)), det)
      if (!all.every((h) => satisfies(h, x, y))) continue
      if (vertices.some((v) => v.x.n === x.n && v.x.d === x.d && v.y.n === y.n && v.y.d === y.d)) continue
      vertices.push({ x, y, value: add(mul(program.c[0], x), mul(program.c[1], y)) })
    }
  }
  // En sentido antihorario alrededor del centro.
  const cx = vertices.reduce((total, v) => total + toNumber(v.x), 0) / (vertices.length || 1)
  const cy = vertices.reduce((total, v) => total + toNumber(v.y), 0) / (vertices.length || 1)
  vertices.sort((p, q) => Math.atan2(toNumber(p.y) - cy, toNumber(p.x) - cx) - Math.atan2(toNumber(q.y) - cy, toNumber(q.x) - cx))

  const bounded = vertices.length > 0 && !hasRecessionRay(program)

  // Ventana: lo que llega más lejos entre los vértices y los cortes de las rectas con los ejes, con holgura.
  let xMax = 0
  let yMax = 0
  for (const v of vertices) {
    xMax = Math.max(xMax, toNumber(v.x))
    yMax = Math.max(yMax, toNumber(v.y))
  }
  for (const constraint of program.constraints) {
    const [a, b] = constraint.a.map(toNumber)
    const c = toNumber(constraint.b)
    if (a !== 0) xMax = Math.max(xMax, finitePositive(c / a))
    if (b !== 0) yMax = Math.max(yMax, finitePositive(c / b))
  }
  const spread = bounded ? 1.15 : 1.4
  if (xMax === 0) xMax = yMax || 1
  if (yMax === 0) yMax = xMax || 1
  const view = { xMax: xMax * spread, yMax: yMax * spread }

  let polygon: Point[] = [
    [0, 0],
    [view.xMax, 0],
    [view.xMax, view.yMax],
    [0, view.yMax],
  ]
  for (const constraint of program.constraints) {
    const [a, b] = constraint.a.map(toNumber)
    const c = toNumber(constraint.b)
    if (constraint.rel !== ">=") polygon = clip(polygon, a, b, c)
    if (constraint.rel !== "<=") polygon = clip(polygon, -a, -b, -c)
  }
  if (vertices.length === 0) polygon = []

  let optimum: Vertex[] = []
  let optimumRay = false
  if (result.status === "optimal" && vertices.length > 0) {
    const best = result.objective!
    optimum = vertices.filter((v) => sign(sub(v.value, best)) === 0)
    optimumRay = !bounded && Boolean(result.alternative?.ray)
  }
  return { status: result.status, vertices, bounded, optimum, optimumRay, objective: result.objective, view, polygon }
}

export const pointText = (v: { x: Fraction; y: Fraction }) => `(${fractionText(v.x)}, ${fractionText(v.y)})`
