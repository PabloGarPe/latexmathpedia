// Anillo cociente ℚ[X]/(f) y cuerpos de números (Álgebra 1): operaciones con restos módulo f, inverso por Bézout, y para un elemento
// α = g(x) su matriz de multiplicación, **traza y norma** (traza y determinante de esa matriz), **polinomio característico** y
// **polinomio mínimo** (la primera dependencia lineal entre 1, α, α², …). Todo en fracciones exactas.
import { add, fraction, isZero, mul, neg, ONE, sign, ZERO, type Fraction } from "./fraction.ts"
import { determinant, nullspace, transpose, type Matrix } from "./matrix.ts"
import { divmodP, gcdExtP, irreducibilityQ, mulP, rationals, trimP, type Irreducibility, type Poly } from "./poly-ring.ts"

const F = rationals
export const MAX_FIELD_DEGREE = 8

export const reduce = (g: Poly<Fraction>, f: Poly<Fraction>): Poly<Fraction> => divmodP(F, g, f).remainder
export const mulMod = (a: Poly<Fraction>, b: Poly<Fraction>, f: Poly<Fraction>) => reduce(mulP(F, a, b), f)

// Vector de coeficientes de longitud n = deg f.
export const vector = (g: Poly<Fraction>, n: number): Fraction[] => Array.from({ length: n }, (_, i) => g[i] ?? ZERO)

// Matriz de multiplicar por α en la base 1, x, …, xⁿ⁻¹ (la columna j es α·xʲ).
export function multiplicationMatrix(alpha: Poly<Fraction>, f: Poly<Fraction>): Matrix {
  const n = trimP(F, f).length - 1
  const columns = Array.from({ length: n }, (_, j) => vector(mulMod(alpha, [...Array(j).fill(ZERO), ONE], f), n))
  return transpose(columns)
}

export type Inverse = { exists: true; inverse: Poly<Fraction>; gcd: Poly<Fraction> } | { exists: false; gcd: Poly<Fraction> }

export function invert(g: Poly<Fraction>, f: Poly<Fraction>): Inverse {
  const r = gcdExtP(F, reduce(g, f), f)
  if (r.gcd.length !== 1) return { exists: false, gcd: r.gcd }
  return { exists: true, inverse: reduce(r.u, f), gcd: r.gcd }
}

export type ElementInfo = {
  degree: number
  isField: boolean
  irreducibility: Irreducibility
  trace: Fraction
  norm: Fraction
  characteristic: Fraction[]
  minimal: Fraction[]
  minimalDegree: number
  inverse: Inverse
  matrix: Matrix
}

// Polinomio característico por Faddeev–LeVerrier (sin divisiones salvo por k): coeficientes de menor a mayor grado, mónico.
export function characteristicPolynomial(m: Matrix): Fraction[] {
  const n = m.length
  const identityN = (c: Fraction) => m.map((row, i) => row.map((_, j) => (i === j ? c : ZERO)))
  const mm = (a: Matrix, b: Matrix) => a.map((row) => b[0].map((_, j) => row.reduce((s, x, k) => add(s, mul(x, b[k][j])), ZERO)))
  const coeffs: Fraction[] = [ONE]
  let M: Matrix = identityN(ZERO)
  for (let k = 1; k <= n; k++) {
    M = mm(m, M).map((row, i) => row.map((x, j) => add(x, i === j ? coeffs[k - 1] : ZERO)))
    const AM = mm(m, M)
    const trace = AM.reduce((s, row, i) => add(s, row[i]), ZERO)
    coeffs.push(neg(fraction(trace.n, trace.d * BigInt(k))))
  }
  return coeffs.reverse()
}

export function minimalPolynomial(alpha: Poly<Fraction>, f: Poly<Fraction>): Fraction[] {
  const n = trimP(F, f).length - 1
  const powers: Fraction[][] = []
  let current: Poly<Fraction> = [ONE]
  for (let k = 0; k <= n; k++) {
    powers.push(vector(current, n))
    // Dependencia entre las potencias 0..k: núcleo de la matriz cuyas columnas son esas potencias.
    const columns = transpose(powers.map((v) => v))
    const ns = nullspace(columns)
    if (ns.length) {
      const c = ns[0]
      const lead = c[k]
      return c.map((x) => fraction(x.n * lead.d, x.d * lead.n))
    }
    current = mulMod(current, alpha, f)
  }
  return []
}

export function analyse(alpha: Poly<Fraction>, f: Poly<Fraction>): ElementInfo {
  const monic = trimP(F, f)
  const n = monic.length - 1
  const matrix = multiplicationMatrix(alpha, monic)
  const trace = matrix.reduce((s, row, i) => add(s, row[i]), ZERO)
  const det = determinant(matrix)
  const characteristic = characteristicPolynomial(matrix)
  const minimal = minimalPolynomial(reduce(alpha, monic), monic)
  const irreducibility = irreducibilityQ(monic)
  return { degree: n, isField: irreducibility.verdict === "irreducible", irreducibility, trace, norm: det.value ?? ZERO, characteristic, minimal, minimalDegree: minimal.length - 1, inverse: invert(alpha, monic), matrix }
}

export { isZero, sign }
