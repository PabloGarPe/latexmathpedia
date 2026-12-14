// Mínimos cuadrados: la solución exacta de las ecuaciones normales (la de norma mínima si hay infinitas) y
// lo que sale en coma flotante con las ecuaciones normales (Cholesky) y con QR.

import { add, div, mul, sub, toNumber, ZERO, type Fraction } from "../algebra/fraction.ts"
import { multiply, nullspace, rref, transpose, type Matrix } from "../algebra/matrix.ts"
import { cholesky, multiplyReal, qrDecomposition, transposeReal } from "./decompositions.ts"
import { svd } from "./orthogonal.ts"

const times = (a: Matrix, x: Fraction[]) => a.map((row) => row.reduce((sum, value, j) => add(sum, mul(value, x[j])), ZERO))
const dot = (x: Fraction[], y: Fraction[]) => x.reduce((sum, value, i) => add(sum, mul(value, y[i])), ZERO)

// Una solución particular de un sistema compatible (las variables libres a 0).
function particular(a: Matrix, b: Fraction[]): Fraction[] {
  const { matrix, pivots } = rref(a.map((row, i) => [...row, b[i]]), a[0].length)
  const x = a[0].map(() => ZERO)
  pivots.forEach((column, row) => (x[column] = matrix[row][matrix[row].length - 1]))
  return x
}

export function leastSquares(a: Matrix, b: Fraction[]) {
  const at = transpose(a)
  const normal = multiply(at, a)
  const rhs = times(at, b)
  const basis = nullspace(normal)
  let x = particular(normal, rhs)
  // Norma mínima: se quita la proyección sobre el núcleo resolviendo (NᵀN)c = Nᵀx.
  if (basis.length > 0) {
    const gram = basis.map((u) => basis.map((v) => dot(u, v)))
    const c = particular(gram, basis.map((u) => dot(u, x)))
    x = x.map((value, i) => basis.reduce((sum, vector, k) => sub(sum, mul(c[k], vector[i])), value))
  }
  const projection = times(a, x)
  const residual = b.map((value, i) => sub(value, projection[i]))
  return { normal, rhs, x, projection, residual, kernel: basis, rank: a[0].length - basis.length, residualSquared: dot(residual, residual), compatible: residual.every((value) => value.n === ZERO.n) }
}

function backSubstitution(r: number[][], y: number[]): number[] {
  const x = new Array<number>(y.length).fill(0)
  for (let i = y.length - 1; i >= 0; i--) x[i] = (y[i] - r[i].slice(i + 1).reduce((sum, value, j) => sum + value * x[i + 1 + j], 0)) / r[i][i]
  return x
}

export function floatingSolutions(a: number[][], b: number[]) {
  const at = transposeReal(a)
  const column = b.map((value) => [value])
  const factor = cholesky(multiplyReal(at, a))
  let normal: number[] | null = null
  if (factor.ok) {
    const rhs = multiplyReal(at, column).map((row) => row[0])
    const y = new Array<number>(rhs.length).fill(0)
    for (let i = 0; i < rhs.length; i++) y[i] = (rhs[i] - factor.l[i].slice(0, i).reduce((sum, value, j) => sum + value * y[j], 0)) / factor.l[i][i]
    normal = backSubstitution(transposeReal(factor.l), y)
  }
  let qr: number[] | null = null
  if (a.length >= a[0].length) {
    const { q, r, rankDeficient } = qrDecomposition(a)
    if (!rankDeficient) qr = backSubstitution(r, multiplyReal(transposeReal(q), column).map((row) => row[0]))
  }
  return { normal, qr }
}

export function conditioning(a: number[][]) {
  const { s, rank } = svd(a)
  const condition = rank === 0 ? NaN : s[0] / s[rank - 1]
  return { singular: s, condition, normalCondition: condition * condition }
}

export const distance = (x: number[], y: Fraction[]) => {
  const exact = y.map(toNumber)
  const size = Math.hypot(...exact)
  const difference = Math.hypot(...x.map((value, i) => value - exact[i]))
  return size === 0 ? difference : difference / size
}

export const meanSquare = (residualSquared: Fraction, rows: number) => toNumber(div(residualSquared, { n: BigInt(rows), d: BigInt(1) }))
