// Gram-Schmidt clásico y modificado, SVD (Jacobi por un lado), pseudoinversa y aproximación de rango k.
// La SVD es propia: son pocas líneas, es muy precisa en matrices pequeñas (también con valores singulares
// diminutos) y evita añadir `ml-matrix` solo para esto.

import { multiplyReal, transposeReal, type Real } from "./decompositions.ts"

const dot = (x: number[], y: number[]) => {
  let sum = 0
  for (let i = 0; i < x.length; i++) sum += x[i] * y[i]
  return sum
}
const norm = (x: number[]) => Math.sqrt(dot(x, x))

export type GramSchmidtStep = { column: number; against: number; coefficient: number; remainder: number[] }

export function gramSchmidt(a: Real, variant: "clasico" | "modificado") {
  const columns = transposeReal(a)
  const n = columns.length
  const q: number[][] = []
  const r: Real = Array.from({ length: n }, () => new Array<number>(n).fill(0))
  const steps: GramSchmidtStep[] = []
  const tolerance = 1e-14 * Math.max(1e-300, ...columns.map(norm))
  let dependent = false
  for (let j = 0; j < n; j++) {
    let v = [...columns[j]]
    for (let i = 0; i < q.length; i++) {
      // El clásico proyecta la columna original; el modificado, lo que va quedando.
      const coefficient = dot(q[i], variant === "clasico" ? columns[j] : v)
      r[i][j] = coefficient
      v = v.map((value, k) => value - coefficient * q[i][k])
      steps.push({ column: j, against: i, coefficient, remainder: v })
    }
    const length = norm(v)
    if (length <= tolerance) {
      dependent = true
      q.push(v.map(() => 0))
      continue
    }
    r[j][j] = length
    q.push(v.map((value) => value / length))
  }
  return { q: transposeReal(q), r, steps, dependent }
}

// ‖QᵀQ − I‖_F: cuánto se ha perdido la ortogonalidad.
export function orthogonalityError(q: Real): number {
  const gram = multiplyReal(transposeReal(q), q)
  return Math.sqrt(gram.reduce((sum, row, i) => sum + row.reduce((s, value, j) => s + (value - (i === j ? 1 : 0)) ** 2, 0), 0))
}

// A = U·diag(σ)·Vᵀ reducida: U de m×p, V de n×p, con p = min(m, n) y σ de mayor a menor. Las columnas de
// U de un σ nulo se completan para que siga siendo ortonormal.
export function svd(a: Real): { u: Real; s: number[]; v: Real; rank: number } {
  const m = a.length
  const n = a[0].length
  if (m < n) {
    const transposed = svd(transposeReal(a))
    return { u: transposed.v, s: transposed.s, v: transposed.u, rank: transposed.rank }
  }
  const work = transposeReal(a)
  const v: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
  for (let sweep = 0; sweep < 60; sweep++) {
    let rotated = false
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const alpha = dot(work[p], work[p])
        const beta = dot(work[q], work[q])
        const gamma = dot(work[p], work[q])
        if (Math.abs(gamma) <= 1e-15 * Math.sqrt(alpha * beta)) continue
        rotated = true
        const zeta = (beta - alpha) / (2 * gamma)
        const t = (zeta >= 0 ? 1 : -1) / (Math.abs(zeta) + Math.hypot(1, zeta))
        const c = 1 / Math.hypot(1, t)
        const sine = c * t
        for (const columns of [work, v]) {
          const [x, y] = [columns[p], columns[q]]
          for (let k = 0; k < x.length; k++) {
            const [xk, yk] = [x[k], y[k]]
            x[k] = c * xk - sine * yk
            y[k] = sine * xk + c * yk
          }
        }
      }
    }
    if (!rotated) break
  }
  const singular = work.map((column, i) => ({ s: norm(column), i })).sort((x, y) => y.s - x.s)
  const tolerance = Math.max(m, n) * Number.EPSILON * (singular[0]?.s ?? 0)
  const rank = singular.filter((item) => item.s > tolerance).length
  const u = completeBasis(singular.slice(0, rank).map((item) => work[item.i].map((value) => value / item.s)), m, n)
  return {
    u: transposeReal(u),
    s: singular.map((item) => (item.s > tolerance ? item.s : 0)),
    v: transposeReal(singular.map((item) => v[item.i])),
    rank,
  }
}

// Completa una lista de vectores ortonormales de ℝᵐ hasta `count`, con la base canónica.
export function completeBasis(vectors: number[][], m: number, count: number): number[][] {
  const basis = [...vectors]
  for (let e = 0; e < m && basis.length < count; e++) {
    let candidate: number[] = Array.from({ length: m }, (_, i) => (i === e ? 1 : 0))
    for (let pass = 0; pass < 2; pass++) {
      for (const column of basis) {
        const coefficient = dot(column, candidate)
        candidate = candidate.map((value, i) => value - coefficient * column[i])
      }
    }
    const length = norm(candidate)
    // Umbral generoso: siempre hay algún eₖ con una parte fuera del subespacio de al menos 1/√m.
    if (length > 0.5 / Math.sqrt(m)) basis.push(candidate.map((value) => value / length))
  }
  return basis
}

// Aₖ = Σ_{i<k} σᵢ uᵢ vᵢᵀ (Eckart-Young).
export function lowRank({ u, s, v }: { u: Real; s: number[]; v: Real }, k: number): Real {
  return u.map((row) =>
    v.map((other) => {
      let sum = 0
      for (let i = 0; i < Math.min(k, s.length); i++) sum += s[i] * row[i] * other[i]
      return sum
    }),
  )
}

// A⁺ = V·Σ⁺·Uᵀ
export function pseudoinverse({ u, s, v, rank }: { u: Real; s: number[]; v: Real; rank: number }): Real {
  return v.map((row) =>
    u.map((other) => {
      let sum = 0
      for (let i = 0; i < rank; i++) sum += (row[i] * other[i]) / s[i]
      return sum
    }),
  )
}
