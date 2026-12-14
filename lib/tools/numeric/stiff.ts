// Estabilidad absoluta lineal en sistemas y′ = Ay de dimensión 2: autovalores, hλ, el paso máximo y la
// solución aproximada Y_{n+1} = R(hA)·Y_n (RNEDO, Tema 3).

import { amplification } from "./multistep.ts"
import type { Complex } from "../algebra/polynomial.ts"

export type Matrix2 = [[number, number], [number, number]]
export type Vector2 = [number, number]

export const ONE_STEP_METHODS = [
  { id: "euler", label: "Euler explícito", tex: "R(z)=1+z" },
  { id: "heun", label: "Heun / Euler modificado", tex: "R(z)=1+z+\\tfrac{z^2}{2}" },
  { id: "rk4", label: "Runge-Kutta 4", tex: "R(z)=1+z+\\tfrac{z^2}{2}+\\tfrac{z^3}{6}+\\tfrac{z^4}{24}" },
  { id: "am1", label: "Euler implícito", tex: "R(z)=\\frac{1}{1-z}" },
  { id: "am2", label: "Trapecio", tex: "R(z)=\\frac{2+z}{2-z}" },
] as const
export type OneStepId = (typeof ONE_STEP_METHODS)[number]["id"]

export function eigenvalues([[a, b], [c, d]]: Matrix2): [Complex, Complex] {
  const trace = a + d
  const discriminant = (a - d) ** 2 + 4 * b * c
  const root = Math.sqrt(Math.abs(discriminant))
  if (discriminant >= 0) return [{ re: (trace - root) / 2, im: 0 }, { re: (trace + root) / 2, im: 0 }]
  return [{ re: trace / 2, im: -root / 2 }, { re: trace / 2, im: root / 2 }]
}

// Cociente de rigidez máx|Re λ| / mín|Re λ|, solo si todas las partes reales son negativas.
export function stiffnessRatio(values: Complex[]) {
  if (values.some((value) => value.re >= 0)) return null
  const sizes = values.map((value) => Math.abs(value.re))
  return Math.max(...sizes) / Math.min(...sizes)
}

const stableAt = (id: OneStepId, values: Complex[], h: number) => values.every((value) => amplification(id, { re: h * value.re, im: h * value.im }) <= 1 + 1e-9)

// El mayor h tal que todos los pasos en (0, h] son estables: Infinity si no hay límite, 0 si ninguno vale.
export function maxStableStep(id: OneStepId, values: Complex[]): number {
  const size = Math.max(...values.map((value) => Math.hypot(value.re, value.im)))
  if (size === 0) return Infinity
  // Se barre h·|λ| de 0 a 100 y, al salir de la región, se afina por bisección.
  const step = 0.005 / size
  let inside = 0
  for (let i = 1; i <= 20000; i++) {
    const h = i * step
    if (stableAt(id, values, h)) {
      inside = h
      continue
    }
    let [low, high] = [inside, h]
    for (let k = 0; k < 60; k++) {
      const middle = (low + high) / 2
      if (stableAt(id, values, middle)) low = middle
      else high = middle
    }
    // Por debajo de esto solo entra la holgura del redondeo (un centro con Euler no es estable para ningún h).
    return low * size < 1e-4 ? 0 : low
  }
  return Infinity
}

const times = (p: Matrix2, q: Matrix2): Matrix2 => [
  [p[0][0] * q[0][0] + p[0][1] * q[1][0], p[0][0] * q[0][1] + p[0][1] * q[1][1]],
  [p[1][0] * q[0][0] + p[1][1] * q[1][0], p[1][0] * q[0][1] + p[1][1] * q[1][1]],
]
// I·k + M·m
const shifted = (m: Matrix2, k: number, factor: number): Matrix2 => [
  [k + factor * m[0][0], factor * m[0][1]],
  [factor * m[1][0], k + factor * m[1][1]],
]
function inverse([[a, b], [c, d]]: Matrix2): Matrix2 | null {
  const det = a * d - b * c
  return Math.abs(det) < 1e-14 ? null : [[d / det, -b / det], [-c / det, a / det]]
}

// La matriz R(hA) del método; null si la ecuación implícita no tiene solución única.
export function stepMatrix(id: OneStepId, a: Matrix2, h: number): Matrix2 | null {
  if (id === "am1") return inverse(shifted(a, 1, -h))
  if (id === "am2") {
    const left = inverse(shifted(a, 1, -h / 2))
    return left && times(left, shifted(a, 1, h / 2))
  }
  const degree = id === "euler" ? 1 : id === "heun" ? 2 : 4
  // Horner: I + hA(I + hA/2(I + …)).
  let sum: Matrix2 = [[1, 0], [0, 1]]
  for (let k = degree; k >= 1; k--) {
    const product = times(a, sum)
    sum = shifted(product, 1, h / k)
  }
  return sum
}

export const applyMatrix = (m: Matrix2, v: Vector2): Vector2 => [m[0][0] * v[0] + m[0][1] * v[1], m[1][0] * v[0] + m[1][1] * v[1]]

// e^{tA} por escalado y cuadrados sucesivos.
export function exponential(a: Matrix2, t: number): Matrix2 {
  const norm = Math.max(...a.map((row) => Math.abs(row[0]) + Math.abs(row[1]))) * Math.abs(t)
  const squarings = Math.max(0, Math.ceil(Math.log2(norm / 0.5 || 1)))
  const scaled = t / 2 ** squarings
  let sum: Matrix2 = [[1, 0], [0, 1]]
  for (let k = 14; k >= 1; k--) sum = shifted(times(a, sum), 1, scaled / k)
  for (let i = 0; i < squarings; i++) sum = times(sum, sum)
  return sum
}

// De t = 0 a t = n·h.
export function solveLinear(id: OneStepId, a: Matrix2, start: Vector2, h: number, n: number): Vector2[] | null {
  const matrix = stepMatrix(id, a, h)
  if (!matrix) return null
  const points: Vector2[] = [start]
  for (let i = 0; i < n; i++) {
    const next = applyMatrix(matrix, points[i])
    if (!next.every((value) => Number.isFinite(value) && Math.abs(value) < 1e150)) break
    points.push(next)
  }
  return points
}
