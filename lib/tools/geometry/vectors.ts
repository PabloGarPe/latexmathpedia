// Producto escalar, vectorial y mixto en ℝ³, y clasificación de formas cuadráticas por sus autovalores.
import { approx, determinant, type Matrix, type Vector } from "./motions.ts"

export const dot = (a: Vector, b: Vector) => a.reduce((sum, value, i) => sum + value * b[i], 0)
export const norm = (a: Vector) => Math.sqrt(dot(a, a))
export const cross = (a: Vector, b: Vector): Vector => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const mixed = (a: Vector, b: Vector, c: Vector) => dot(a, cross(b, c))

export type VectorReport = {
  dot: number
  crossProduct: Vector
  normA: number
  normB: number
  // Ángulo entre a y b en grados (null si alguno es 0).
  angle: number | null
  parallelogram: number
  triangle: number
  // Proyección de a sobre b (null si b = 0).
  projection: Vector | null
  orthogonal: boolean
  parallel: boolean
}

export function vectorReport(a: Vector, b: Vector): VectorReport {
  const na = norm(a)
  const nb = norm(b)
  const c = cross(a, b)
  const cos = na > 0 && nb > 0 ? Math.min(1, Math.max(-1, dot(a, b) / (na * nb))) : null
  return {
    dot: dot(a, b),
    crossProduct: c,
    normA: na,
    normB: nb,
    angle: cos == null ? null : (Math.acos(cos) * 180) / Math.PI,
    parallelogram: norm(c),
    triangle: norm(c) / 2,
    projection: nb > 0 ? b.map((value) => (value * dot(a, b)) / (nb * nb)) : null,
    orthogonal: approx(dot(a, b), 0),
    parallel: approx(norm(c), 0),
  }
}

export type MixedReport = { mixed: number; parallelepiped: number; tetrahedron: number; coplanar: boolean; basis: boolean; orientation: "directa" | "inversa" | null }

export function mixedReport(a: Vector, b: Vector, c: Vector): MixedReport {
  const value = mixed(a, b, c)
  const zero = approx(value, 0)
  return { mixed: value, parallelepiped: Math.abs(value), tetrahedron: Math.abs(value) / 6, coplanar: zero, basis: !zero, orientation: zero ? null : value > 0 ? "directa" : "inversa" }
}

// Autovalores de una matriz simétrica por el método de Jacobi (matrices pequeñas).
export function symmetricEigenvalues(matrix: Matrix): number[] {
  const n = matrix.length
  const a = matrix.map((row) => [...row])
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] ** 2
    if (off < 1e-24) break
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        if (Math.abs(a[p][q]) < 1e-300) continue
        const theta = (a[q][q] - a[p][p]) / (2 * a[p][q])
        const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1))
        const c = 1 / Math.sqrt(t * t + 1)
        const s = t * c
        for (let k = 0; k < n; k++) {
          const kp = a[k][p]
          const kq = a[k][q]
          a[k][p] = c * kp - s * kq
          a[k][q] = s * kp + c * kq
        }
        for (let k = 0; k < n; k++) {
          const pk = a[p][k]
          const qk = a[q][k]
          a[p][k] = c * pk - s * qk
          a[q][k] = s * pk + c * qk
        }
      }
    }
  }
  return a.map((row, i) => row[i]).sort((x, y) => x - y)
}

export type FormKind = "definida positiva" | "definida negativa" | "semidefinida positiva" | "semidefinida negativa" | "indefinida"

export type FormReport = {
  eigenvalues: number[]
  positive: number
  negative: number
  zero: number
  kind: FormKind
  degenerate: boolean
  determinant: number
  // Menores principales dominantes (criterio de Sylvester).
  minors: number[]
}

export function classifyForm(matrix: Matrix): FormReport {
  const eigenvalues = symmetricEigenvalues(matrix)
  const scale = Math.max(1, ...eigenvalues.map(Math.abs))
  const eps = 1e-9 * scale
  const positive = eigenvalues.filter((value) => value > eps).length
  const negative = eigenvalues.filter((value) => value < -eps).length
  const zero = eigenvalues.length - positive - negative
  const kind: FormKind = zero === 0 ? (negative === 0 ? "definida positiva" : positive === 0 ? "definida negativa" : "indefinida") : negative === 0 ? "semidefinida positiva" : positive === 0 ? "semidefinida negativa" : "indefinida"
  const minors = matrix.map((_, k) => determinant(matrix.slice(0, k + 1).map((row) => row.slice(0, k + 1)) as Matrix))
  return { eigenvalues, positive, negative, zero, kind, degenerate: zero > 0, determinant: determinant(matrix), minors }
}
