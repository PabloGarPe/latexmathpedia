// Factorizaciones del tema 6 de Análisis Numérico Matricial con fracciones exactas: LU **sin pivoteo**
// (con las matrices elementales una a una), LDLᵀ y las sustituciones progresiva y regresiva.

import { add, div, equals, isZero, mul, neg, sign, sub, ZERO, type Fraction } from "./fraction.ts"
import { determinant, identity, isSymmetric, multiply, type Matrix } from "./matrix.ts"

export type LuNoPivotStep = {
  // Columna que se anula (0-indexada).
  k: number
  // Multiplicadores m_ik = u_ik / u_kk, para i > k.
  multipliers: Fraction[]
  // E_k = I − Σ m_ik e_i e_kᵀ: el producto de las E_ik(−m_ik) de esta columna.
  elementary: Matrix
  // E_k · A⁽ᵏ⁾
  after: Matrix
}

export type LuNoPivotResult =
  | { ok: true; l: Matrix; u: Matrix; steps: LuNoPivotStep[]; minors: Fraction[]; singular: boolean; unique: boolean }
  | { ok: false; failedAt: number; steps: LuNoPivotStep[]; minors: Fraction[]; error: string }

// Menores principales dominantes det(A_k), k = 1..n (exactos, por Gauss con la propia `determinant`).
export const leadingMinors = (a: Matrix): Fraction[] => a.map((_, k) => determinant(a.slice(0, k + 1).map((row) => row.slice(0, k + 1))).value)

// A = L·U con L triangular inferior de diagonal 1, sin intercambiar filas. Existe (y es única) si
// det(A_k) ≠ 0 para k = 1..n−1; si un pivote se anula y hay algo no nulo bajo él, no existe. Si se anula
// y bajo él todo es cero la factorización existe pero no es única (se toman multiplicadores 0).
export function luNoPivot(a: Matrix): LuNoPivotResult {
  const n = a.length
  const u = a.map((row) => [...row])
  const l = identity(n)
  const steps: LuNoPivotStep[] = []
  const minors = leadingMinors(a)
  let unique = true
  for (let k = 0; k < n - 1; k++) {
    if (isZero(u[k][k])) {
      if (u.slice(k + 1).some((row) => !isZero(row[k]))) {
        return {
          ok: false,
          failedAt: k,
          steps,
          minors,
          error: `El pivote ${k + 1} es 0 (det A${k + 1} = 0) y hay entradas no nulas debajo: no existe la LU sin intercambiar filas.`,
        }
      }
      unique = false
      continue
    }
    const multipliers: Fraction[] = []
    const elementary = identity(n)
    for (let i = k + 1; i < n; i++) {
      const m = div(u[i][k], u[k][k])
      multipliers.push(m)
      l[i][k] = m
      elementary[i][k] = neg(m)
      u[i] = u[i].map((value, j) => sub(value, mul(m, u[k][j])))
    }
    steps.push({ k, multipliers, elementary, after: u.map((row) => [...row]) })
  }
  return { ok: true, l, u, steps, minors, singular: isZero(u[n - 1][n - 1]), unique }
}

export type LdltResult =
  | { ok: true; l: Matrix; d: Fraction[]; positiveDefinite: boolean }
  | { ok: false; error: string }

// A = L·D·Lᵀ de una matriz simétrica: D es la diagonal de U en A = L·U.
export function ldlt(a: Matrix): LdltResult {
  if (a.length !== a[0].length) return { ok: false, error: "La matriz tiene que ser cuadrada." }
  if (!isSymmetric(a)) return { ok: false, error: "A no es simétrica: no tiene factorización LDLᵀ." }
  const lu = luNoPivot(a)
  if (!lu.ok) return { ok: false, error: lu.error }
  const d = lu.u.map((row, i) => row[i])
  return { ok: true, l: lu.l, d, positiveDefinite: d.every((value) => sign(value) > 0) }
}

export const diagonal = (values: Fraction[]): Matrix => values.map((value, i) => values.map((_, j) => (i === j ? value : ZERO)))

export const transposeMatrix = (m: Matrix): Matrix => m[0].map((_, j) => m.map((row) => row[j]))

export const matricesEqual = (x: Matrix, y: Matrix) => x.length === y.length && x.every((row, i) => row.length === y[i].length && row.every((value, j) => equals(value, y[i][j])))

// L·y = b con L triangular inferior (la diagonal no se supone 1).
export function forwardSubstitution(l: Matrix, b: Fraction[]): Fraction[] {
  const y: Fraction[] = []
  for (let i = 0; i < l.length; i++) {
    let sum = b[i]
    for (let j = 0; j < i; j++) sum = sub(sum, mul(l[i][j], y[j]))
    y.push(div(sum, l[i][i]))
  }
  return y
}

// U·x = y con U triangular superior invertible.
export function backwardSubstitution(u: Matrix, y: Fraction[]): Fraction[] {
  const n = u.length
  const x = new Array<Fraction>(n)
  for (let i = n - 1; i >= 0; i--) {
    let sum = y[i]
    for (let j = i + 1; j < n; j++) sum = sub(sum, mul(u[i][j], x[j]))
    x[i] = div(sum, u[i][i])
  }
  return x
}

export const multiplyVector = (a: Matrix, x: Fraction[]): Fraction[] => a.map((row) => row.reduce((sum, value, j) => add(sum, mul(value, x[j])), ZERO))

// Resuelve A·x = b con LU sin pivoteo (exacta). `null` si la LU no existe o A es singular.
export function solveWithLu(a: Matrix, b: Fraction[]) {
  const lu = luNoPivot(a)
  if (!lu.ok) return { ok: false as const, error: lu.error }
  if (lu.singular) return { ok: false as const, error: "A es singular (u_nn = 0): el sistema no tiene solución única." }
  const y = forwardSubstitution(lu.l, b)
  const x = backwardSubstitution(lu.u, y)
  return { ok: true as const, l: lu.l, u: lu.u, y, x }
}

// Resuelve A·x = b con LDLᵀ: L·y = b, D·z = y, Lᵀ·x = z.
export function solveWithLdlt(a: Matrix, b: Fraction[]) {
  const f = ldlt(a)
  if (!f.ok) return f
  if (f.d.some(isZero)) return { ok: false as const, error: "A es singular (algún d_i = 0): el sistema no tiene solución única." }
  const y = forwardSubstitution(f.l, b)
  const z = y.map((value, i) => div(value, f.d[i]))
  const x = backwardSubstitution(transposeMatrix(f.l), z)
  return { ok: true as const, l: f.l, d: f.d, y, z, x }
}

// A = L·U ⇒ u_kk = det(A_k) / det(A_{k−1}) (con det(A_0) = 1).
// (Solo con los menores anteriores no nulos.)
export const pivotsFromMinors = (minors: Fraction[]): Fraction[] => minors.map((value, k) => (k === 0 || isZero(minors[k - 1]) ? value : div(value, minors[k - 1])))

export const productCheck = (l: Matrix, u: Matrix, a: Matrix) => matricesEqual(multiply(l, u), a)
