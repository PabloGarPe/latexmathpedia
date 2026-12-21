// Normas vectoriales (tema 3): 1, 2, ∞ y p, su bola unidad, la regla del paralelogramo, las desigualdades de
// equivalencia, el radio espectral frente a las normas inducidas y la aproximación de rango menor.

import { spectralRadius } from "./iterative.ts"
import { multiplyReal, norms, type Real } from "./decompositions.ts"
import { lowRank, svd } from "./orthogonal.ts"
import { toNumber } from "../algebra/fraction.ts"
import type { Matrix } from "../algebra/matrix.ts"

// `p` = Infinity para la norma del máximo.
export function vectorNorm(x: number[], p: number): number {
  if (p === Infinity) return Math.max(0, ...x.map(Math.abs))
  if (p === 1) return x.reduce((sum, value) => sum + Math.abs(value), 0)
  if (p === 2) return Math.hypot(...x)
  // Se factoriza el mayor para no desbordar con p grande.
  const largest = Math.max(0, ...x.map(Math.abs))
  if (largest === 0) return 0
  return largest * x.reduce((sum, value) => sum + (Math.abs(value) / largest) ** p, 0) ** (1 / p)
}

// Puntos de la circunferencia unidad {x ∈ ℝ² : ‖x‖_p = 1}, cerrada.
export function unitBall(p: number, samples = 240): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = []
  for (let i = 0; i <= samples; i++) {
    const angle = (2 * Math.PI * i) / samples
    const direction = [Math.cos(angle), Math.sin(angle)]
    const length = vectorNorm(direction, p)
    points.push({ x: direction[0] / length, y: direction[1] / length })
  }
  return points
}

// Regla del paralelogramo: ‖x+y‖² + ‖x−y‖² = 2‖x‖² + 2‖y‖². Solo la cumplen las normas que salen de un
// producto escalar (en ℝⁿ, la 2).
export function parallelogram(x: number[], y: number[], p: number) {
  const left = vectorNorm(x.map((v, i) => v + y[i]), p) ** 2 + vectorNorm(x.map((v, i) => v - y[i]), p) ** 2
  const right = 2 * vectorNorm(x, p) ** 2 + 2 * vectorNorm(y, p) ** 2
  return { left, right, holds: Math.abs(left - right) <= 1e-9 * Math.max(1, left, right) }
}

// ‖x‖_∞ ≤ ‖x‖₂ ≤ ‖x‖₁ ≤ √n‖x‖₂ ≤ n‖x‖_∞
export function equivalenceChain(x: number[]) {
  const n = x.length
  const values = [
    { tex: "\\|x\\|_\\infty", value: vectorNorm(x, Infinity) },
    { tex: "\\|x\\|_2", value: vectorNorm(x, 2) },
    { tex: "\\|x\\|_1", value: vectorNorm(x, 1) },
    { tex: "\\sqrt{n}\\,\\|x\\|_2", value: Math.sqrt(n) * vectorNorm(x, 2) },
    { tex: "n\\,\\|x\\|_\\infty", value: n * vectorNorm(x, Infinity) },
  ]
  const holds = values.every((item, i) => i === 0 || values[i - 1].value <= item.value * (1 + 1e-12) + 1e-300)
  return { values, holds }
}

export const toReal = (m: Matrix): Real => m.map((row) => row.map(toNumber))

export const matrixPower = (a: Real, k: number): Real => {
  let result: Real = a.map((row, i) => row.map((_, j) => (i === j ? 1 : 0)))
  for (let i = 0; i < k; i++) result = multiplyReal(result, a)
  return result
}

// A·Aᵀ = Aᵀ·A (matrices reales: normal).
export function isNormalReal(a: Real, tolerance = 1e-9): boolean {
  const t = a[0].map((_, j) => a.map((row) => row[j]))
  const left = multiplyReal(a, t)
  const right = multiplyReal(t, a)
  const scale = Math.max(1, ...a.flat().map(Math.abs)) ** 2
  return left.every((row, i) => row.every((value, j) => Math.abs(value - right[i][j]) <= tolerance * scale))
}

// ρ(A) y las normas inducidas 1, ∞ y 2 (más la de Frobenius, que no es inducida).
export function radiusAgainstNorms(a: Matrix) {
  const real = toReal(a)
  const radius = spectralRadius(a)
  const values = norms(real)
  return { radius, ...values, normal: isNormalReal(real) }
}

// ‖A^k‖^{1/k} → ρ(A) (para cualquier norma matricial).
export function rootSequence(a: Real, ks: number[]) {
  return ks.map((k) => {
    const power = matrixPower(a, k)
    const values = norms(power)
    return { k, one: values.one ** (1 / k), infinity: values.infinity ** (1 / k), two: values.two ** (1 / k), frobenius: values.frobenius ** (1 / k) }
  })
}

// Eckart-Young: la mejor aproximación de rango k tiene error ‖A − A_k‖₂ = σ_{k+1} y ‖A − A_k‖_F² = Σ_{i>k} σᵢ².
export function bestRankApproximation(a: Real, k: number) {
  const decomposition = svd(a)
  const approximation = lowRank(decomposition, k)
  const difference = a.map((row, i) => row.map((value, j) => value - approximation[i][j]))
  const sigma = decomposition.s
  return {
    singularValues: sigma,
    approximation,
    spectralError: norms(difference).two,
    frobeniusError: norms(difference).frobenius,
    predictedSpectral: k < sigma.length ? sigma[k] : 0,
    predictedFrobenius: Math.sqrt(sigma.slice(k).reduce((sum, value) => sum + value * value, 0)),
  }
}
