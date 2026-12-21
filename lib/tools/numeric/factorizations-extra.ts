// QR completa (Q de m×m, R de m×n) y la iteración de Cholesky A_{k+1} = GᵀG del tema 6.

import { cholesky, multiplyReal, symmetricEigenvalues, transposeReal, type Real } from "./decompositions.ts"

const clean = (m: Real, tolerance: number): Real => m.map((row) => row.map((value) => (Math.abs(value) <= tolerance ? 0 : value)))

// A = Q·R con Q ortogonal de m×m y R de m×n triangular superior (Householder). Cuando las columnas son
// independientes (m ≥ n) la diagonal de R es positiva y las n primeras columnas de Q son las de la QR reducida.
export function qrFull(a: Real) {
  const m = a.length
  const n = a[0].length
  const r = a.map((row) => [...row])
  const q: Real = Array.from({ length: m }, (_, i) => Array.from({ length: m }, (_, j) => (i === j ? 1 : 0)))
  const scale = Math.max(1e-300, ...a.flat().map(Math.abs))
  const tolerance = 1e-12 * scale
  for (let k = 0; k < Math.min(n, m - 1); k++) {
    const column = r.slice(k).map((row) => row[k])
    const norm = Math.hypot(...column)
    if (norm <= tolerance) continue
    const v = [...column]
    v[0] += column[0] >= 0 ? norm : -norm
    const beta = 2 / v.reduce((sum, value) => sum + value * value, 0)
    for (let j = 0; j < n; j++) {
      const dot = beta * v.reduce((sum, value, i) => sum + value * r[k + i][j], 0)
      v.forEach((value, i) => (r[k + i][j] -= dot * value))
    }
    for (let i = 0; i < m; i++) {
      const dot = beta * v.reduce((sum, value, t) => sum + value * q[i][k + t], 0)
      v.forEach((value, t) => (q[i][k + t] -= dot * value))
    }
  }
  for (let k = 0; k < Math.min(m, n); k++) {
    if (r[k][k] >= 0) continue
    r[k] = r[k].map((value) => -value)
    for (let i = 0; i < m; i++) q[i][k] = -q[i][k]
  }
  return { q: clean(q, 1e-14), r: clean(r, tolerance), rankDeficient: r.some((row, k) => k < n && Math.abs(row[k]) <= tolerance) }
}

export type CholeskyIterate = { k: number; matrix: Real; offDiagonal: number }

const offDiagonal = (a: Real) => Math.sqrt(a.reduce((sum, row, i) => sum + row.reduce((s, value, j) => (i === j ? s : s + value * value), 0), 0))

// A_0 = A = G₀G₀ᵀ, A_1 = G₀ᵀG₀ = G₁G₁ᵀ, … Cada A_k es semejante a A (G⁻¹·A·G = GᵀG), así que conserva los
// valores propios, y la sucesión tiende a una diagonal con ellos de mayor a menor.
export function choleskyIteration(a: Real, iterations: number): { ok: true; rows: CholeskyIterate[]; eigenvalues: number[] } | { ok: false; error: string } {
  let current = a.map((row) => [...row])
  const rows: CholeskyIterate[] = [{ k: 0, matrix: current, offDiagonal: offDiagonal(current) }]
  for (let k = 1; k <= iterations; k++) {
    const factor = cholesky(current)
    if (!factor.ok) return { ok: false, error: k === 1 ? factor.error : `En la iteración ${k - 1}: ${factor.error}` }
    current = multiplyReal(transposeReal(factor.l), factor.l)
    rows.push({ k, matrix: current, offDiagonal: offDiagonal(current) })
  }
  return { ok: true, rows, eigenvalues: symmetricEigenvalues(a) }
}
