// Aritmética compleja pequeña, factorización de Schur A = U·T·U* por el algoritmo QR con desplazamientos,
// clasificación de la matriz (hermítica, unitaria, normal, definida positiva, nilpotente…) y las comprobaciones
// de la SVD y la pseudoinversa de Moore-Penrose (tema 2 de ANM).

import { multiplyReal, type Real } from "./decompositions.ts"
import { pseudoinverse, svd } from "./orthogonal.ts"

export type Complex = { re: number; im: number }
export type CMatrix = Complex[][]

export const c = (re: number, im = 0): Complex => ({ re, im })
export const cAdd = (a: Complex, b: Complex): Complex => c(a.re + b.re, a.im + b.im)
export const cSub = (a: Complex, b: Complex): Complex => c(a.re - b.re, a.im - b.im)
export const cMul = (a: Complex, b: Complex): Complex => c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
export const cConj = (a: Complex): Complex => c(a.re, -a.im)
export const cAbs = (a: Complex) => Math.hypot(a.re, a.im)
export const cScale = (a: Complex, k: number): Complex => c(a.re * k, a.im * k)
export function cDiv(a: Complex, b: Complex): Complex {
  const d = b.re * b.re + b.im * b.im
  return c((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d)
}
export function cSqrt(a: Complex): Complex {
  const r = cAbs(a)
  const re = Math.sqrt((r + a.re) / 2)
  const im = Math.sqrt(Math.max(0, (r - a.re) / 2))
  return c(re, a.im < 0 ? -im : im)
}

export const identityC = (n: number): CMatrix => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? c(1) : c(0))))
export const fromReal = (a: Real): CMatrix => a.map((row) => row.map((value) => c(value)))
export const adjoint = (a: CMatrix): CMatrix => a[0].map((_, j) => a.map((row) => cConj(row[j])))
export const multiplyC = (a: CMatrix, b: CMatrix): CMatrix =>
  a.map((row) => b[0].map((_, j) => row.reduce((sum, value, k) => cAdd(sum, cMul(value, b[k][j])), c(0))))
export const subtractC = (a: CMatrix, b: CMatrix): CMatrix => a.map((row, i) => row.map((value, j) => cSub(value, b[i][j])))
export const frobeniusC = (a: CMatrix) => Math.sqrt(a.reduce((sum, row) => sum + row.reduce((s, value) => s + value.re ** 2 + value.im ** 2, 0), 0))

// «3», «-2,5», «i», «2-3i», «1,5+0,5i»: un número complejo. `null` si no se entiende.
export function parseComplex(text: string): Complex | null {
  const source = text.trim().replace(/−/g, "-").replace(/,/g, ".").replace(/\s+/g, "")
  if (source === "") return null
  const number = String.raw`(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?`
  const real = new RegExp(`^([+-]?${number})$`).exec(source)
  if (real) return c(Number(real[1]))
  const imaginary = new RegExp(`^([+-]?)(${number})?[ij]$`).exec(source)
  if (imaginary) return c(0, (imaginary[1] === "-" ? -1 : 1) * (imaginary[2] === undefined ? 1 : Number(imaginary[2])))
  const both = new RegExp(`^([+-]?${number})([+-])(${number})?[ij]$`).exec(source)
  if (both) return c(Number(both[1]), (both[2] === "-" ? -1 : 1) * (both[3] === undefined ? 1 : Number(both[3])))
  return null
}

export const MAX_COMPLEX_SIDE = 6

// Una fila por línea; entradas separadas por espacios o «;» (sin espacios dentro del número: «2-3i»).
export function parseComplexMatrix(text: string): { ok: true; value: CMatrix } | { ok: false; error: string } {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean)
  if (lines.length === 0) return { ok: false, error: "Escribe la matriz, una fila por línea." }
  if (lines.length > MAX_COMPLEX_SIDE) return { ok: false, error: `Como mucho ${MAX_COMPLEX_SIDE} filas.` }
  const value: CMatrix = []
  for (const [index, line] of lines.entries()) {
    const row: Complex[] = []
    for (const token of line.split(/[\s;]+/)) {
      if (token === "") continue
      const entry = parseComplex(token)
      if (!entry) return { ok: false, error: `Fila ${index + 1}: no entiendo «${token.slice(0, 20)}». Escribe los complejos sin espacios: 2-3i.` }
      row.push(entry)
    }
    if (row.length === 0 || (value.length > 0 && row.length !== value[0].length)) return { ok: false, error: `Fila ${index + 1}: todas las filas necesitan el mismo número de valores.` }
    if (row.length > MAX_COMPLEX_SIDE) return { ok: false, error: `Como mucho ${MAX_COMPLEX_SIDE} columnas.` }
    value.push(row)
  }
  return { ok: true, value }
}

// QR de una matriz compleja cuadrada por Gram-Schmidt modificado con reortogonalización (matrices pequeñas).
function qrComplex(a: CMatrix): { q: CMatrix; r: CMatrix } {
  const n = a.length
  const columns: Complex[][] = a[0].map((_, j) => a.map((row) => row[j]))
  const q: Complex[][] = []
  const r: CMatrix = Array.from({ length: n }, () => Array.from({ length: n }, () => c(0)))
  for (let j = 0; j < n; j++) {
    let v = columns[j].map((value) => ({ ...value }))
    const original = Math.sqrt(v.reduce((sum, value) => sum + value.re ** 2 + value.im ** 2, 0))
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < q.length; i++) {
        const coefficient = q[i].reduce((sum, value, k) => cAdd(sum, cMul(cConj(value), v[k])), c(0))
        r[i][j] = cAdd(r[i][j], coefficient)
        v = v.map((value, k) => cSub(value, cMul(coefficient, q[i][k])))
      }
    }
    const length = Math.sqrt(v.reduce((sum, value) => sum + value.re ** 2 + value.im ** 2, 0))
    r[j][j] = c(length)
    // Una columna que cae dentro del subespacio de las anteriores (el desplazamiento exacto hace singular la matriz).
    if (length > 1e-12 * original && length > 1e-300) q.push(v.map((value) => cScale(value, 1 / length)))
    else {
      // Columna dependiente: se completa con un vector ortonormal cualquiera.
      let basis: Complex[] = Array.from({ length: n }, () => c(0))
      for (let e = 0; e < n; e++) {
        basis = Array.from({ length: n }, (_, k) => c(k === e ? 1 : 0))
        for (let pass = 0; pass < 2; pass++) {
          for (const column of q) {
            const coefficient = column.reduce((sum, value, k) => cAdd(sum, cMul(cConj(value), basis[k])), c(0))
            basis = basis.map((value, k) => cSub(value, cMul(coefficient, column[k])))
          }
        }
        if (Math.sqrt(basis.reduce((sum, value) => sum + value.re ** 2 + value.im ** 2, 0)) > 0.5 / Math.sqrt(n)) break
      }
      const norm = Math.sqrt(basis.reduce((sum, value) => sum + value.re ** 2 + value.im ** 2, 0))
      q.push(basis.map((value) => cScale(value, 1 / norm)))
    }
  }
  return { q: q[0].map((_, i) => q.map((column) => column[i])), r }
}

export type SchurResult = { u: CMatrix; t: CMatrix; eigenvalues: Complex[]; iterations: number; converged: boolean }

// A = U·T·U* con U unitaria y T triangular superior: QR con desplazamiento de Wilkinson y desinflado. Las
// transformaciones se aplican a toda la matriz y se acumulan en U.
export function schur(input: CMatrix): SchurResult {
  const n = input.length
  let t = input.map((row) => row.map((value) => ({ ...value })))
  let u = identityC(n)
  const scale = Math.max(1e-300, frobeniusC(input))
  let hi = n - 1
  let iterations = 0
  let sinceDeflation = 0
  while (hi > 0 && iterations < 500 * n) {
    let below = 0
    for (let j = 0; j < hi; j++) below += t[hi][j].re ** 2 + t[hi][j].im ** 2
    if (Math.sqrt(below) <= 1e-14 * scale) {
      for (let j = 0; j < hi; j++) t[hi][j] = c(0)
      hi--
      sinceDeflation = 0
      continue
    }
    iterations++
    sinceDeflation++
    // Desplazamiento de Wilkinson: el autovalor del bloque 2×2 final más cercano a t_hh.
    const [a, b, d, e] = [t[hi - 1][hi - 1], t[hi - 1][hi], t[hi][hi - 1], t[hi][hi]]
    const trace = cAdd(a, e)
    const det = cSub(cMul(a, e), cMul(b, d))
    const disc = cSqrt(cSub(cMul(trace, trace), cScale(det, 4)))
    const [mu1, mu2] = [cScale(cAdd(trace, disc), 0.5), cScale(cSub(trace, disc), 0.5)]
    let mu = cAbs(cSub(mu1, e)) <= cAbs(cSub(mu2, e)) ? mu1 : mu2
    // Desplazamiento excepcional si se atasca.
    if (sinceDeflation % 11 === 10) mu = cAdd(mu, c(cAbs(t[hi][hi - 1]), 0.5 * cAbs(t[hi][hi - 1])))
    const size = hi + 1
    const block = t.slice(0, size).map((row, i) => row.slice(0, size).map((value, j) => (i === j ? cSub(value, mu) : value)))
    const { q } = qrComplex(block)
    // Q̃ = diag(Q, I)
    const full = identityC(n)
    for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) full[i][j] = q[i][j]
    t = multiplyC(multiplyC(adjoint(full), t), full)
    u = multiplyC(u, full)
  }
  const eigenvalues = t.map((row, i) => row[i])
  // Lo que queda por debajo de la diagonal es ruido.
  for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) t[i][j] = c(0)
  return { u, t, eigenvalues, iterations, converged: hi === 0 }
}

export type Classification = {
  square: boolean
  hermitian: boolean
  antihermitian: boolean
  unitary: boolean
  normal: boolean
  positiveDefinite: boolean
  positiveSemidefinite: boolean
  nilpotent: boolean
  real: boolean
  // Para una matriz real: simétrica, antisimétrica, ortogonal.
  symmetric: boolean
  antisymmetric: boolean
  orthogonal: boolean
}

const near = (a: CMatrix, b: CMatrix, tolerance: number) => a.every((row, i) => row.every((value, j) => cAbs(cSub(value, b[i][j])) <= tolerance))

export function classify(a: CMatrix, decomposition: SchurResult): Classification {
  const n = a.length
  const square = a.length === a[0].length
  if (!square) return { square, hermitian: false, antihermitian: false, unitary: false, normal: false, positiveDefinite: false, positiveSemidefinite: false, nilpotent: false, real: true, symmetric: false, antisymmetric: false, orthogonal: false }
  const scale = Math.max(1, frobeniusC(a))
  const tolerance = 1e-9 * scale
  const star = adjoint(a)
  const negative = a.map((row) => row.map((value) => cScale(value, -1)))
  const hermitian = near(a, star, tolerance)
  const antihermitian = near(star, negative, tolerance)
  const unitary = near(multiplyC(star, a), identityC(n), 1e-9)
  const normal = near(multiplyC(a, star), multiplyC(star, a), 1e-9 * scale * scale)
  const eigenvalues = decomposition.eigenvalues
  const real = a.every((row) => row.every((value) => value.im === 0))
  const realPart = eigenvalues.map((value) => value.re)
  const positiveDefinite = hermitian && realPart.every((value) => value > 1e-9 * scale)
  const positiveSemidefinite = hermitian && realPart.every((value) => value > -1e-9 * scale)
  const nilpotent = eigenvalues.every((value) => cAbs(value) <= 1e-7 * scale)
  return {
    square,
    hermitian,
    antihermitian,
    unitary,
    normal,
    positiveDefinite,
    positiveSemidefinite,
    nilpotent,
    real,
    symmetric: real && hermitian,
    antisymmetric: real && antihermitian,
    orthogonal: real && unitary,
  }
}

// Desviación de la normalidad: ‖A‖_F² − Σ|λᵢ|² = ‖N‖_F², con N la parte estrictamente triangular de T (Schur). Vale 0
// si y solo si A es normal.
export function departureFromNormality(a: CMatrix, eigenvalues: Complex[]): number {
  return frobeniusC(a) ** 2 - eigenvalues.reduce((sum, value) => sum + value.re ** 2 + value.im ** 2, 0)
}

// ── Comprobaciones de la SVD y de la pseudoinversa de Moore-Penrose (matrices reales) ──

const transposeR = (a: Real): Real => a[0].map((_, j) => a.map((row) => row[j]))
const maxDiff = (x: Real, y: Real) => Math.max(0, ...x.flat().map((value, i) => Math.abs(value - y.flat()[i])))

export type MoorePenroseReport = {
  rank: number
  singularValues: number[]
  pinv: Real
  // Errores máximos de cada condición.
  conditions: { label: string; tex: string; error: number }[]
  fullColumnRank: boolean
  fullRowRank: boolean
  // A† frente a (AᵀA)⁻¹Aᵀ (rango máximo por columnas) o Aᵀ(AAᵀ)⁻¹ (por filas).
  formulaError: number | null
  formulaTex: string | null
  // |det A| = Π σᵢ (cuadrada).
  determinant: { abs: number; product: number } | null
}

export function solveSmall(a: Real, b: Real): Real | null {
  const n = a.length
  const m = a.map((row, i) => [...row, ...b[i]])
  const scale = Math.max(1e-300, ...a.flat().map(Math.abs))
  for (let k = 0; k < n; k++) {
    let p = k
    for (let i = k + 1; i < n; i++) if (Math.abs(m[i][k]) > Math.abs(m[p][k])) p = i
    if (Math.abs(m[p][k]) <= 1e-13 * scale) return null
    ;[m[k], m[p]] = [m[p], m[k]]
    for (let i = 0; i < n; i++) {
      if (i === k) continue
      const factor = m[i][k] / m[k][k]
      for (let j = k; j < m[i].length; j++) m[i][j] -= factor * m[k][j]
    }
  }
  return m.map((row, i) => row.slice(n).map((value) => value / m[i][i]))
}

export function moorePenrose(a: Real): MoorePenroseReport {
  const decomposition = svd(a)
  const pinv = pseudoinverse(decomposition)
  const [m, n] = [a.length, a[0].length]
  const ap = multiplyReal(a, pinv)
  const pa = multiplyReal(pinv, a)
  const conditions = [
    { label: "A·A⁺·A = A", tex: "AA^{+}A=A", error: maxDiff(multiplyReal(ap, a), a) },
    { label: "A⁺·A·A⁺ = A⁺", tex: "A^{+}AA^{+}=A^{+}", error: maxDiff(multiplyReal(pa, pinv), pinv) },
    { label: "(A·A⁺)ᵀ = A·A⁺", tex: "(AA^{+})^{T}=AA^{+}", error: maxDiff(transposeR(ap), ap) },
    { label: "(A⁺·A)ᵀ = A⁺·A", tex: "(A^{+}A)^{T}=A^{+}A", error: maxDiff(transposeR(pa), pa) },
  ]
  const { rank, s } = decomposition
  const fullColumnRank = rank === n
  const fullRowRank = rank === m
  let formulaError: number | null = null
  let formulaTex: string | null = null
  if (fullColumnRank) {
    const t = transposeR(a)
    const inverse = solveSmall(multiplyReal(t, a), t)
    if (inverse) {
      formulaError = maxDiff(inverse, pinv)
      formulaTex = "A^{+}=(A^{T}A)^{-1}A^{T}"
    }
  } else if (fullRowRank) {
    const t = transposeR(a)
    const inverse = solveSmall(multiplyReal(a, t), a)
    if (inverse) {
      // (AAᵀ)⁻¹A es la traspuesta de Aᵀ(AAᵀ)⁻¹ (AAᵀ es simétrica).
      formulaError = maxDiff(transposeR(inverse), pinv)
      formulaTex = "A^{+}=A^{T}(AA^{T})^{-1}"
    }
  }
  const determinant = m === n ? { abs: Math.abs(determinantOf(a)), product: s.reduce((product, value) => product * value, 1) } : null
  return { rank, singularValues: s, pinv, conditions, fullColumnRank, fullRowRank, formulaError, formulaTex, determinant }
}

function determinantOf(a: Real): number {
  const m = a.map((row) => [...row])
  const n = m.length
  let det = 1
  for (let k = 0; k < n; k++) {
    let p = k
    for (let i = k + 1; i < n; i++) if (Math.abs(m[i][k]) > Math.abs(m[p][k])) p = i
    if (m[p][k] === 0) return 0
    if (p !== k) {
      ;[m[k], m[p]] = [m[p], m[k]]
      det = -det
    }
    det *= m[k][k]
    for (let i = k + 1; i < n; i++) {
      const factor = m[i][k] / m[k][k]
      for (let j = k; j < n; j++) m[i][j] -= factor * m[k][j]
    }
  }
  return det
}

// (A·B)⁺ frente a B⁺·A⁺: en general no coinciden.
export function productPseudoinverse(a: Real, b: Real) {
  const product = multiplyReal(a, b)
  const left = pseudoinverse(svd(product))
  const right = multiplyReal(pseudoinverse(svd(b)), pseudoinverse(svd(a)))
  return { left, right, difference: maxDiff(left, right), equal: maxDiff(left, right) <= 1e-9 * Math.max(1, ...left.flat().map(Math.abs)) }
}
