// Cotas de error de los métodos iterativos x⁽ᵏ⁺¹⁾ = B·x⁽ᵏ⁾ + c (tema 7 de ANM): la cota a priori, la a
// posteriori, el número de iteraciones que garantizan una tolerancia y los casos con ρ(B) < 1 pero ‖B‖ ≥ 1.

import { norms, type Real } from "./decompositions.ts"
import { NORM_KINDS, spectralNorm, type NormKind } from "./conditioning.ts"
import { multiplyReal } from "./decompositions.ts"
import { vectorNorm } from "./vector-norms.ts"

export const matrixNormOf = (b: Real, kind: NormKind): number => {
  const values = norms(b)
  return kind === "1" ? values.one : kind === "2" ? spectralNorm(b) : values.infinity
}

const pOf = (kind: NormKind) => NORM_KINDS.find((item) => item.value === kind)!.p

export type BoundRow = { k: number; error: number | null; aPriori: number | null; aPosteriori: number | null }

// Para k = 1..K con las iteraciones `xs` (xs[0] = x⁽⁰⁾) y la solución exacta (si se conoce).
// ‖x* − x⁽ᵏ⁾‖ ≤ ‖B‖ᵏ/(1 − ‖B‖)·‖x⁽¹⁾ − x⁽⁰⁾‖ (a priori) y ≤ ‖B‖/(1 − ‖B‖)·‖x⁽ᵏ⁾ − x⁽ᵏ⁻¹⁾‖ (a posteriori).
export function boundsTable(b: Real, xs: number[][], exact: number[] | null, kind: NormKind): { rows: BoundRow[]; normB: number; applicable: boolean; firstStep: number } {
  const p = pOf(kind)
  const normB = matrixNormOf(b, kind)
  const applicable = normB < 1
  const diff = (x: number[], y: number[]) => vectorNorm(x.map((value, i) => value - y[i]), p)
  const firstStep = xs.length > 1 ? diff(xs[1], xs[0]) : 0
  const rows: BoundRow[] = []
  for (let k = 1; k < xs.length; k++) {
    rows.push({
      k,
      error: exact ? diff(exact, xs[k]) : null,
      aPriori: applicable ? (normB ** k / (1 - normB)) * firstStep : null,
      aPosteriori: applicable ? (normB / (1 - normB)) * diff(xs[k], xs[k - 1]) : null,
    })
  }
  return { rows, normB, applicable, firstStep }
}

// Menor k con ‖B‖ᵏ/(1 − ‖B‖)·‖x⁽¹⁾ − x⁽⁰⁾‖ < ε: k > ln(ε(1 − ‖B‖)/‖x⁽¹⁾ − x⁽⁰⁾‖) / ln‖B‖.
export function iterationsForTolerance(normB: number, firstStep: number, epsilon: number): number | null {
  if (!(normB < 1) || !(epsilon > 0)) return null
  if (firstStep === 0 || normB === 0) return 0
  const target = (epsilon * (1 - normB)) / firstStep
  if (target >= 1) return 0
  const bound = Math.log(target) / Math.log(normB)
  let k = Math.max(1, Math.floor(bound) + 1)
  // El despeje es una igualdad de logaritmos: se ajusta por si el redondeo deja una iteración de más o de menos.
  while (k > 1 && (normB ** (k - 1) / (1 - normB)) * firstStep < epsilon) k--
  while ((normB ** k / (1 - normB)) * firstStep >= epsilon) k++
  return k
}

// Primer k con ‖x* − x⁽ᵏ⁾‖ < ε (el que de verdad hacen falta).
export function actualIterations(xs: number[][], exact: number[], kind: NormKind, epsilon: number): number | null {
  const p = pOf(kind)
  for (let k = 0; k < xs.length; k++) if (vectorNorm(xs[k].map((value, i) => value - exact[i]), p) < epsilon) return k
  return null
}

export type PowerNorms = { m: number; one: number; two: number; infinity: number }

// ‖B^m‖ en 1, 2 y ∞ (m = 1..M): con ρ(B) < 1, algún B^m acaba teniendo norma < 1.
export function powerNorms(b: Real, maxPower: number): PowerNorms[] {
  const rows: PowerNorms[] = []
  let current = b
  for (let m = 1; m <= maxPower; m++) {
    rows.push({ m, one: matrixNormOf(current, "1"), two: matrixNormOf(current, "2"), infinity: matrixNormOf(current, "inf") })
    current = multiplyReal(current, b)
  }
  return rows
}
