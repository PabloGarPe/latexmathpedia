// Newton-Cotes cerradas y abiertas con pesos exactos, extrapolación de Romberg y grado de precisión de una
// fórmula de cuadratura cualquiera.

import { add, div, fraction, ONE, toNumber, ZERO, type Fraction } from "../algebra/fraction.ts"
import { multiplyPolynomials, type Polynomial } from "../algebra/polynomial.ts"

type F = (x: number) => number

export const MAX_COTES_NODES = 12

// Pesos en unidades de h: ∫ L_i(t) dt con nodos enteros. Cerradas: t = 0…n−1 en [0, n−1]; abiertas:
// t = 1…n en [0, n+1].
export function cotesWeights(n: number, open: boolean): Fraction[] {
  const nodes = Array.from({ length: n }, (_, i) => (open ? i + 1 : i))
  const end = fraction(open ? n + 1 : n - 1)
  return nodes.map((node) => {
    let numerator: Polynomial = [ONE]
    let denominator = ONE
    for (const other of nodes) {
      if (other === node) continue
      numerator = multiplyPolynomials(numerator, [fraction(-other), ONE])
      denominator = fraction(denominator.n * BigInt(node - other), denominator.d)
    }
    let integral = ZERO
    let power = end
    numerator.forEach((coefficient, k) => {
      integral = add(integral, fraction(coefficient.n * power.n, coefficient.d * power.d * BigInt(k + 1)))
      power = fraction(power.n * end.n, power.d * end.d)
    })
    return div(integral, denominator)
  })
}

// Nodos y pesos en [a, b].
export function cotesRule(n: number, open: boolean, a: number, b: number): { x: number; weight: number }[] {
  const h = (b - a) / (open ? n + 1 : n - 1)
  return cotesWeights(n, open).map((weight, i) => ({ x: a + (open ? i + 1 : i) * h, weight: toNumber(weight) * h }))
}

export const applyRule = (rule: { x: number; weight: number }[], f: F) => rule.reduce((sum, node) => sum + node.weight * f(node.x), 0)

export const MAX_ROMBERG_LEVELS = 10

// R[k][0] es el trapecio con 2ᵏ subintervalos; R[k][j] = R[k][j−1] + (R[k][j−1] − R[k−1][j−1]) / (4ʲ − 1).
export function romberg(f: F, a: number, b: number, levels: number): number[][] {
  const table: number[][] = []
  let trapezoid = ((b - a) / 2) * (f(a) + f(b))
  for (let k = 0; k < levels; k++) {
    if (k > 0) {
      const h = (b - a) / 2 ** k
      let sum = 0
      for (let i = 1; i < 2 ** k; i += 2) sum += f(a + i * h)
      trapezoid = trapezoid / 2 + h * sum
    }
    const row = [trapezoid]
    for (let j = 1; j <= k; j++) row.push(row[j - 1] + (row[j - 1] - table[k - 1][j - 1]) / (4 ** j - 1))
    table.push(row)
  }
  return table
}

export type PrecisionCheck = {
  // Mayor k con todos los monomios de grado ≤ k integrados exactamente (−1: ni las constantes).
  degree: number
  rows: { k: number; exact: number; approx: number; ok: boolean }[]
}

// Se comprueban los monomios centrados y escalados ((x − c)/r)ᵏ, que generan el mismo espacio que xᵏ y no
// pierden cifras por cancelación en intervalos alejados del 0.
export function degreeOfPrecision(rule: { x: number; weight: number }[], a: number, b: number): PrecisionCheck {
  const center = (a + b) / 2
  const radius = (b - a) / 2
  const rows: PrecisionCheck["rows"] = []
  let degree = -1
  for (let k = 0; k <= 2 * rule.length + 1; k++) {
    const exact = k % 2 ? 0 : (2 * radius) / (k + 1)
    let approx = 0
    let size = Math.abs(exact)
    for (const node of rule) {
      const term = node.weight * ((node.x - center) / radius) ** k
      approx += term
      size += Math.abs(term)
    }
    const ok = Math.abs(approx - exact) <= 1e-9 * Math.max(size, radius)
    rows.push({ k, exact, approx, ok })
    if (!ok) break
    degree = k
  }
  return { degree, rows }
}
