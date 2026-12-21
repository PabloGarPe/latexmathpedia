// Error, residuo y condicionamiento de A·x = b (tema 5): solución exacta y perturbada con fracciones, las
// cotas con Δb y con ΔA, el peor Δb posible y la distancia a las matrices singulares δ(A) = 1/κ₂(A).

import { add, mul, sub, toNumber, ZERO, type Fraction } from "../algebra/fraction.ts"
import { inverse, type Matrix } from "../algebra/matrix.ts"
import { norms, type Real } from "./decompositions.ts"
import { svd } from "./orthogonal.ts"
import { vectorNorm } from "./vector-norms.ts"

export type NormKind = "1" | "2" | "inf"
export const NORM_KINDS: { value: NormKind; label: string; p: number; tex: string }[] = [
  { value: "1", label: "1", p: 1, tex: "1" },
  { value: "2", label: "2", p: 2, tex: "2" },
  { value: "inf", label: "∞", p: Infinity, tex: "\\infty" },
]

// ‖A‖₂ = σ₁ por la SVD: sale precisa aunque A esté muy mal condicionada (con AᵀA se perdería la mitad de las cifras).
export const spectralNorm = (a: Real) => svd(a).s[0]

const matrixNorm = (a: Real, kind: NormKind) => {
  const values = norms(a)
  return kind === "1" ? values.one : kind === "2" ? spectralNorm(a) : values.infinity
}

const vector = (values: Fraction[]) => values.map(toNumber)
const apply = (a: Matrix, x: Fraction[]): Fraction[] => a.map((row) => row.reduce((sum, value, j) => add(sum, mul(value, x[j])), ZERO))
const real = (a: Matrix): Real => a.map((row) => row.map(toNumber))

// x = A⁻¹·b exacta, o `null` si A es singular.
export function solveExact(a: Matrix, b: Fraction[]): Fraction[] | null {
  const inv = inverse(a).inverse
  return inv ? apply(inv, b) : null
}

export type ConditionNumbers = Record<NormKind, number>

export function conditionNumbers(a: Matrix): { kappa: ConditionNumbers; normA: ConditionNumbers; normInverse: ConditionNumbers } | null {
  const inv = inverse(a).inverse
  if (!inv) return null
  const [ra, ri] = [real(a), real(inv)]
  const [x, y] = [norms(ra), norms(ri)]
  const sigma = svd(ra).s
  const two = { a: sigma[0], inverse: 1 / sigma[sigma.length - 1] }
  return {
    kappa: { "1": x.one * y.one, "2": two.a * two.inverse, inf: x.infinity * y.infinity },
    normA: { "1": x.one, "2": two.a, inf: x.infinity },
    normInverse: { "1": y.one, "2": two.inverse, inf: y.infinity },
  }
}

export type PerturbationReport = {
  x: number[]
  xHat: number[]
  dx: number[]
  // Errores de la solución y residuo del sistema original con la solución perturbada.
  errorAbs: number
  errorRel: number
  residual: number[]
  residualAbs: number
  residualRel: number
  // Cotas.
  lower: number | null
  upper: number | null
  // Con ΔA: hipótesis ‖A⁻¹‖‖ΔA‖ < 1 y su valor.
  hypothesis: { value: number; holds: boolean } | null
  inputRelative: { b: number; a: number }
  kappa: number
  normA: number
  normInverse: number
}

// Resuelve A·x = b y (A + ΔA)·x̂ = b + Δb exactamente y calcula errores, residuo y cotas en la norma elegida.
export function analysePerturbation(a: Matrix, b: Fraction[], db: Fraction[], da: Matrix | null, kind: NormKind): { ok: true; report: PerturbationReport } | { ok: false; error: string } {
  const p = NORM_KINDS.find((item) => item.value === kind)!.p
  const x = solveExact(a, b)
  if (!x) return { ok: false, error: "A es singular: el sistema no tiene solución única." }
  if (b.every((value) => value.n === BigInt(0))) return { ok: false, error: "b es el vector nulo: el error relativo no está definido." }
  const perturbedA = da ? a.map((row, i) => row.map((value, j) => add(value, da[i][j]))) : a
  const perturbedB = b.map((value, i) => add(value, db[i]))
  const xHat = solveExact(perturbedA, perturbedB)
  if (!xHat) return { ok: false, error: "A + ΔA es singular: el sistema perturbado no tiene solución única." }
  const conditioning = conditionNumbers(a)!
  const kappa = conditioning.kappa[kind]
  const [normA, normInverse] = [conditioning.normA[kind], conditioning.normInverse[kind]]
  const xs = vector(x)
  const dxExact = xHat.map((value, i) => sub(value, x[i]))
  const dx = vector(dxExact)
  // El residuo de x̂ en el sistema original: b − A·x̂.
  const residual = vector(apply(a, xHat).map((value, i) => sub(b[i], value)))
  const bn = vectorNorm(vector(b), p)
  const xn = vectorNorm(xs, p)
  const dbn = vectorNorm(vector(db), p)
  const dAn = da ? matrixNorm(real(da), kind) : 0
  const relB = dbn / bn
  const relA = dAn / normA
  let upper: number | null
  let lower: number | null = null
  let hypothesis: PerturbationReport["hypothesis"] = null
  if (!da) {
    upper = kappa * relB
    lower = relB / kappa
  } else {
    const value = normInverse * dAn
    hypothesis = { value, holds: value < 1 }
    upper = hypothesis.holds ? (kappa / (1 - kappa * relA)) * (relB + relA) : null
    // El denominador 1 − κ·‖ΔA‖/‖A‖ = 1 − ‖A⁻¹‖‖ΔA‖ es el mismo número.
  }
  return {
    ok: true,
    report: {
      x: xs,
      xHat: vector(xHat),
      dx,
      errorAbs: vectorNorm(dx, p),
      errorRel: vectorNorm(dx, p) / xn,
      residual,
      residualAbs: vectorNorm(residual, p),
      residualRel: vectorNorm(residual, p) / bn,
      lower,
      upper,
      hypothesis,
      inputRelative: { b: relB, a: relA },
      kappa,
      normA,
      normInverse,
    },
  }
}

// Peor caso en la norma 2: con b = u₁ (el vector que A estira más) y Δb = ε·uₙ (el que A estira menos), la
// cota κ₂·‖Δb‖/‖b‖ se alcanza con igualdad. Devuelve los vectores y la amplificación obtenida.
export function worstCase(a: Real, epsilon: number) {
  const { u, s } = svd(a)
  const n = a.length
  const b = u.map((row) => row[0])
  const db = u.map((row) => row[n - 1] * epsilon)
  return { b, db, sigmaMax: s[0], sigmaMin: s[n - 1], kappa2: s[0] / s[n - 1] }
}

// δ(A) = mín ‖A − S‖₂/‖A‖₂ con S singular = σₙ/σ₁ = 1/κ₂(A); la matriz singular más cercana es A − σₙ·uₙ·vₙᵀ.
export function nearestSingular(a: Real) {
  const { u, s, v } = svd(a)
  const n = a.length
  const sigmaMin = s[n - 1]
  const nearest = a.map((row, i) => row.map((value, j) => value - sigmaMin * u[i][n - 1] * v[j][n - 1]))
  const difference = a.map((row, i) => row.map((value, j) => value - nearest[i][j]))
  return { nearest, distance: spectralNorm(difference), delta: sigmaMin / s[0], sigmaMax: s[0], sigmaMin }
}

// det(A) de una matriz de decimales por eliminación con pivoteo (solo para comprobar que la cercana es singular).
export function determinantReal(a: Real): number {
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

// Cifras decimales que se pueden perder: log₁₀ κ.
export const digitsLost = (kappa: number) => Math.log10(kappa)
