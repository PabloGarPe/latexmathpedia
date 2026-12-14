// Jacobi, Gauss-Seidel y SOR: matriz de iteración exacta, radio espectral, criterios de convergencia e
// iteraciones en coma flotante.

import { eigen } from "../algebra/eigen.ts"
import { add, div, isZero, mul, neg, sign, sub, toNumber, ZERO, type Fraction } from "../algebra/fraction.ts"
import { inverse, isSymmetric, multiply, solveSystem, type Matrix } from "../algebra/matrix.ts"

export type IterativeMethod = "jacobi" | "gauss-seidel" | "sor"

export const MAX_SYSTEM = 6

// x_{k+1} = B·x_k + c, con A = D + L + U.
export function iterationMatrix(a: Matrix, b: Fraction[], method: IterativeMethod, omega: Fraction): { matrix: Matrix; vector: Fraction[] } {
  const n = a.length
  const one = { n: BigInt(1), d: BigInt(1) }
  const w = method === "sor" ? omega : one
  // M·x_{k+1} = N·x_k + w·b
  const m: Matrix = a.map((row, i) => row.map((value, j) => (i === j ? value : method === "jacobi" || j > i ? ZERO : mul(w, value))))
  const rest: Matrix = a.map((row, i) =>
    row.map((value, j) => {
      if (i === j) return method === "sor" ? mul(sub(one, w), value) : ZERO
      if (method === "jacobi" || j > i) return neg(mul(w, value))
      return ZERO
    }),
  )
  const inverted = inverse(m).inverse!
  const matrix = multiply(inverted, rest)
  const vector = Array.from({ length: n }, (_, i) => inverted[i].reduce((sum, value, j) => add(sum, mul(value, mul(w, b[j]))), ZERO))
  return { matrix, vector }
}

export const spectralRadius = (matrix: Matrix) => Math.max(...eigen(matrix).eigenvalues.map((value) => Math.hypot(value.approx.re, value.approx.im)))

export function strictlyDiagonallyDominant(a: Matrix): boolean {
  return a.every((row, i) => Math.abs(toNumber(row[i])) > row.reduce((sum, value, j) => (i === j ? sum : sum + Math.abs(toNumber(value))), 0))
}

// Simétrica con todos los pivotes de Gauss (sin permutar) positivos.
export function symmetricPositiveDefinite(a: Matrix): boolean {
  if (!isSymmetric(a)) return false
  const u = a.map((row) => [...row])
  for (let k = 0; k < u.length; k++) {
    if (sign(u[k][k]) <= 0) return false
    for (let i = k + 1; i < u.length; i++) {
      const factor = div(u[i][k], u[k][k])
      u[i] = u[i].map((value, j) => sub(value, mul(factor, u[k][j])))
    }
  }
  return true
}

export const isTridiagonal = (a: Matrix) => a.every((row, i) => row.every((value, j) => Math.abs(i - j) <= 1 || isZero(value)))

// Para matrices tridiagonales con los autovalores de Jacobi reales y ρ < 1: ω* = 2 / (1 + √(1 − ρ²)).
export function optimalOmega(a: Matrix): number | null {
  if (!isTridiagonal(a) || a.some((row, i) => isZero(row[i]))) return null
  const jacobi = iterationMatrix(a, a.map(() => ZERO), "jacobi", ZERO).matrix
  const values = eigen(jacobi).eigenvalues
  if (values.some((value) => Math.abs(value.approx.im) > 1e-9)) return null
  const radius = Math.max(...values.map((value) => Math.abs(value.approx.re)))
  return radius < 1 ? 2 / (1 + Math.sqrt(1 - radius * radius)) : null
}

export const exactSolution = (a: Matrix, b: Fraction[]): number[] | null => {
  const solved = solveSystem(a.map((row, i) => [...row, b[i]]))
  return solved.kind === "SCD" ? inverse(a).inverse!.map((row) => toNumber(row.reduce((sum, value, j) => add(sum, mul(value, b[j])), ZERO))) : null
}

export type Iteration = { k: number; x: number[]; residual: number; step: number }

export function iterate(a: number[][], b: number[], x0: number[], method: IterativeMethod, omega: number, tolerance: number, maxIterations: number) {
  const residual = (x: number[]) => Math.max(...a.map((row, i) => Math.abs(b[i] - row.reduce((sum, value, j) => sum + value * x[j], 0))))
  const rows: Iteration[] = [{ k: 0, x: [...x0], residual: residual(x0), step: NaN }]
  let x = [...x0]
  let converged = false
  let diverged = false
  for (let k = 1; k <= maxIterations && !converged && !diverged; k++) {
    const next = [...x]
    for (let i = 0; i < a.length; i++) {
      const source = method === "jacobi" ? x : next
      let sum = b[i]
      for (let j = 0; j < a.length; j++) if (j !== i) sum -= a[i][j] * source[j]
      const value = sum / a[i][i]
      next[i] = method === "sor" ? (1 - omega) * x[i] + omega * value : value
    }
    const step = Math.max(...next.map((value, i) => Math.abs(value - x[i])))
    x = next
    const r = residual(x)
    rows.push({ k, x: [...x], residual: r, step })
    converged = step < tolerance
    diverged = !Number.isFinite(r) || r > 1e100
  }
  return { rows, converged, diverged }
}
