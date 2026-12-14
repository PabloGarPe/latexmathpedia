// Exponencial de una matriz e^{tA} y matriz fundamental de x′ = Ax (Temas 12 y 13), exacta.
//
// Cada entrada de e^{tA} es combinación de las n funciones φᵢ que resuelven la ecuación escalar
// p(D)y = 0, con p el polinomio característico: tᵏe^{λt} para una raíz racional λ y tᵏe^{pt}C(t),
// tᵏe^{pt}S(t) para un par p ± √δ, con C = cosh(√δ t) y S = sinh(√δ t)/√δ (o cos y sen/β si δ = −β² < 0).
// Escribiendo e^{tA} = Σ φᵢ(t)Cᵢ, las condiciones Φ⁽ʲ⁾(0) = Aʲ (j < n) dan un sistema con coeficientes
// racionales (las derivadas en 0 de estas φᵢ lo son), así que las matrices Cᵢ salen exactas. Si el
// polinomio tiene un factor irreducible de grado 3 o más, no hay forma cerrada razonable: se da solo
// e^{tA} en decimales.

import { add, div, fraction, fractionTex, isOne, isZero, mul, neg, ONE, sign, sub, toNumber, ZERO, type Fraction } from "../algebra/fraction.ts"
import { characteristicPolynomial } from "../algebra/eigen.ts"
import { identity, inverse, multiply, type Matrix } from "../algebra/matrix.ts"
import { quadraticRoot, rootGroups, rootTex, type RootGroup } from "./spectrum.ts"

export type Oscillation = { kind: "C" | "S"; delta: Fraction }
// tᵖ·e^{rate·t}·g(t), con g = 1, C o S.
export type BasisFunction = { power: number; rate: Fraction; osc: Oscillation | null }

export function basisFromGroups(groups: RootGroup[]): BasisFunction[] | null {
  const basis: BasisFunction[] = []
  for (const group of groups) {
    for (let k = 0; k < group.multiplicity; k++) {
      if (group.kind === "rational") basis.push({ power: k, rate: group.value, osc: null })
      else if (group.kind === "quadratic") {
        basis.push({ power: k, rate: group.re, osc: { kind: "C", delta: group.delta } })
        basis.push({ power: k, rate: group.re, osc: { kind: "S", delta: group.delta } })
      } else return null
    }
  }
  return basis
}

const binomial = (n: number, k: number) => {
  let result = 1
  for (let i = 1; i <= k; i++) result = (result * (n - k + i)) / i
  return result
}
const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1))

function power(base: Fraction, exponent: number): Fraction {
  let result = ONE
  for (let i = 0; i < exponent; i++) result = mul(result, base)
  return result
}

// g⁽ˡ⁾(0)
function oscillationDerivative(osc: Oscillation | null, l: number): Fraction {
  if (!osc) return l === 0 ? ONE : ZERO
  // C: 1, 0, δ, 0, δ², …   S: 0, 1, 0, δ, 0, δ², …
  if (osc.kind === "C") return l % 2 === 0 ? power(osc.delta, l / 2) : ZERO
  return l % 2 === 1 ? power(osc.delta, (l - 1) / 2) : ZERO
}

// φ⁽ʲ⁾(0), exacta.
export function derivativeAtZero(phi: BasisFunction, j: number): Fraction {
  if (j < phi.power) return ZERO
  // φ = tᵏh con h = e^{rt}g: φ⁽ʲ⁾(0) = C(j,k)·k!·h⁽ʲ⁻ᵏ⁾(0).
  const i = j - phi.power
  let h = ZERO
  for (let l = 0; l <= i; l++) h = add(h, mul(fraction(binomial(i, l)), mul(power(phi.rate, i - l), oscillationDerivative(phi.osc, l))))
  return mul(fraction(binomial(j, phi.power) * factorial(phi.power)), h)
}

// φ(t) en decimales.
export function evaluateBasis(phi: BasisFunction, t: number): number {
  const base = t ** phi.power * Math.exp(toNumber(phi.rate) * t)
  if (!phi.osc) return base
  const delta = toNumber(phi.osc.delta)
  const w = Math.sqrt(Math.abs(delta))
  if (phi.osc.kind === "C") return base * (delta > 0 ? Math.cosh(w * t) : Math.cos(w * t))
  return base * (delta > 0 ? Math.sinh(w * t) : Math.sin(w * t)) / w
}

// D(tᵏe^{rt}g) = k·tᵏ⁻¹e^{rt}g + r·tᵏe^{rt}g + tᵏe^{rt}g′, con C′ = δS, S′ = C: como combinación de la base.
function derivativeInBasis(phi: BasisFunction, basis: BasisFunction[]): Fraction[] {
  const result = basis.map(() => ZERO)
  const index = (power: number, osc: Oscillation | null) =>
    basis.findIndex((other) => other.power === power && fractionKey(other.rate) === fractionKey(phi.rate) && other.osc?.kind === osc?.kind && (osc == null || fractionKey(other.osc!.delta) === fractionKey(osc.delta)))
  const put = (power: number, osc: Oscillation | null, coefficient: Fraction) => {
    if (isZero(coefficient)) return
    const i = index(power, osc)
    result[i] = add(result[i], coefficient)
  }
  if (phi.power > 0) put(phi.power - 1, phi.osc, fraction(phi.power))
  put(phi.power, phi.osc, phi.rate)
  if (phi.osc?.kind === "C") put(phi.power, { kind: "S", delta: phi.osc.delta }, phi.osc.delta)
  if (phi.osc?.kind === "S") put(phi.power, { kind: "C", delta: phi.osc.delta }, ONE)
  return result
}

const fractionKey = (f: Fraction) => `${f.n}/${f.d}`

const scale = (m: Matrix, factor: Fraction): Matrix => m.map((row) => row.map((value) => mul(value, factor)))
const sum = (a: Matrix, b: Matrix): Matrix => a.map((row, i) => row.map((value, j) => add(value, b[i][j])))
const equalMatrices = (a: Matrix, b: Matrix) => a.every((row, i) => row.every((value, j) => isZero(sub(value, b[i][j]))))
const zeros = (n: number): Matrix => Array.from({ length: n }, () => Array.from({ length: n }, () => ZERO))

export type ExponentialResult =
  | {
      exact: true
      groups: RootGroup[]
      characteristic: Fraction[]
      basis: BasisFunction[]
      // e^{tA} = Σ φᵢ(t)·coefficients[i]
      coefficients: Matrix[]
      // Las derivadas en 0 de las φᵢ (filas j = 0…n−1): el sistema que fija las Cᵢ.
      wronskian: Matrix
      // Φ′ = AΦ y Φ(0) = I, comprobados de forma exacta.
      verified: boolean
      // Φ′(t) en la misma base (= A·Cᵢ).
      derivative: Matrix[]
    }
  | { exact: false; groups: RootGroup[]; characteristic: Fraction[] }

export function matrixExponential(a: Matrix): ExponentialResult {
  const n = a.length
  const characteristic = characteristicPolynomial(a)
  const groups = rootGroups(characteristic)
  const basis = basisFromGroups(groups)
  if (!basis || basis.length !== n) return { exact: false, groups, characteristic }

  const wronskian: Matrix = Array.from({ length: n }, (_, j) => basis.map((phi) => derivativeAtZero(phi, j)))
  const inv = inverse(wronskian).inverse
  if (!inv) return { exact: false, groups, characteristic }
  const powers: Matrix[] = [identity(n)]
  for (let j = 1; j < n; j++) powers.push(multiply(powers[j - 1], a))
  // Σᵢ W[j][i]·Cᵢ = Aʲ  ⇒  Cᵢ = Σⱼ W⁻¹[i][j]·Aʲ
  const coefficients = basis.map((_, i) => powers.reduce((total, aj, j) => sum(total, scale(aj, inv[i][j])), zeros(n)))

  // Φ′ = Σ φᵢ′Cᵢ: se reescribe en la base y se compara con A·Cᵢ.
  const derivative = basis.map(() => zeros(n))
  basis.forEach((phi, i) => derivativeInBasis(phi, basis).forEach((c, k) => (derivative[k] = sum(derivative[k], scale(coefficients[i], c)))))
  const atZero = coefficients.reduce((total, c, i) => sum(total, scale(c, wronskian[0][i])), zeros(n))
  const verified = derivative.every((d, i) => equalMatrices(d, multiply(a, coefficients[i]))) && equalMatrices(atZero, identity(n))

  return { exact: true, groups, characteristic, basis, coefficients, wronskian, verified, derivative }
}

// e^{tA} en decimales por escalado y cuadrado con Taylor: para comprobar y para el caso sin forma cerrada.
export function expmNumeric(a: number[][], t: number): number[][] {
  const n = a.length
  const m = a.map((row) => row.map((value) => value * t))
  const norm = Math.max(...m.map((row) => row.reduce((total, value) => total + Math.abs(value), 0)))
  const squarings = Math.max(0, Math.ceil(Math.log2(norm || 1)) + 2)
  const scaled = m.map((row) => row.map((value) => value / 2 ** squarings))
  const product = (x: number[][], y: number[][]) => x.map((row) => y[0].map((_, j) => row.reduce((total, value, k) => total + value * y[k][j], 0)))
  let term: number[][] = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
  let result = term.map((row) => [...row])
  for (let k = 1; k <= 24; k++) {
    term = product(term, scaled).map((row) => row.map((value) => value / k))
    result = result.map((row, i) => row.map((value, j) => value + term[i][j]))
  }
  for (let s = 0; s < squarings; s++) result = product(result, result)
  return result
}

export function evaluateExponential(basis: BasisFunction[], coefficients: Matrix[], t: number): number[][] {
  const values = basis.map((phi) => evaluateBasis(phi, t))
  const n = coefficients[0].length
  return Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => coefficients.reduce((total, m, i) => total + toNumber(m[r][c]) * values[i], 0)))
}

export function determinant(m: number[][]): number {
  const a = m.map((row) => [...row])
  const n = a.length
  let det = 1
  for (let c = 0; c < n; c++) {
    let p = c
    for (let i = c + 1; i < n; i++) if (Math.abs(a[i][c]) > Math.abs(a[p][c])) p = i
    if (a[p][c] === 0) return 0
    if (p !== c) {
      ;[a[p], a[c]] = [a[c], a[p]]
      det = -det
    }
    det *= a[c][c]
    for (let i = c + 1; i < n; i++) {
      const f = a[i][c] / a[c][c]
      for (let j = c; j < n; j++) a[i][j] -= f * a[c][j]
    }
  }
  return det
}

// --- LaTeX ---------------------------------------------------------------------------------------

// «e^{2t}», «e^{-\frac{1}{2}t}»; vacío si el exponente es 0.
export function exponentialTex(rate: Fraction, variable = "t"): string {
  if (isZero(rate)) return ""
  const magnitude = sign(rate) < 0 ? neg(rate) : rate
  return `e^{${sign(rate) < 0 ? "-" : ""}${isOne(magnitude) ? "" : fractionTex(magnitude)}${variable}}`
}

// Frecuencia √|δ| como «2t», «\sqrt{3}\,t».
function argumentTex(delta: Fraction, variable: string): string {
  const { coefficient, radicand } = quadraticRoot(delta)
  if (radicand === BigInt(1)) return `${isOne(coefficient) ? "" : fractionTex(coefficient)}${variable}`
  return `${rootTex(coefficient, radicand)}\\,${variable}`
}

export const powerTex = (k: number, variable = "t") => (k === 0 ? "" : k === 1 ? variable : `${variable}^{${k}}`)

type Term = { negative: boolean; number: string; power: string; trig: string }

// Un término c·tᵏ·g(t) (sin la exponencial): signo aparte y magnitud con la raíz en el numerador si la hay.
function termParts(coefficient: Fraction, phi: BasisFunction, variable: string): Term {
  let c = coefficient
  let radicand = BigInt(1)
  let trig = ""
  if (phi.osc) {
    const positive = sign(phi.osc.delta) > 0
    const arg = argumentTex(phi.osc.delta, variable)
    if (phi.osc.kind === "C") trig = `${positive ? "\\cosh" : "\\cos"}(${arg})`
    else {
      // sen(βt)/β con β = m√r: el coeficiente pasa a c/(m·r)·√r.
      const root = quadraticRoot(phi.osc.delta)
      radicand = root.radicand
      c = div(c, mul(root.coefficient, fraction(radicand)))
      trig = `${positive ? "\\sinh" : "\\sin"}(${arg})`
    }
  }
  const negative = sign(c) < 0
  const magnitude = negative ? neg(c) : c
  let number: string
  if (radicand === BigInt(1)) number = isOne(magnitude) ? "" : fractionTex(magnitude)
  else {
    const top = magnitude.n === BigInt(1) ? `\\sqrt{${radicand}}` : `${magnitude.n}\\sqrt{${radicand}}`
    number = magnitude.d === BigInt(1) ? top : `\\frac{${top}}{${magnitude.d}}`
  }
  return { negative, number, power: powerTex(phi.power, variable), trig }
}

// Número, potencia, exponencial y función trigonométrica, en ese orden; «1» si no queda nada.
const termTex = (term: Term, exp = "") => `${term.number}${term.power}${exp}${term.trig}` || "1"

// Σ cᵢφᵢ(t) agrupando por exponencial: «e^{2t}(1+t)», «e^{-t}\cos(2t)-2e^{-t}\sin(2t)».
export function combinationTex(coefficients: Fraction[], basis: BasisFunction[], variable = "t"): string {
  const groups = new Map<string, { rate: Fraction; terms: Term[] }>()
  coefficients.forEach((c, i) => {
    if (isZero(c)) return
    const key = fractionKey(basis[i].rate)
    const group = groups.get(key) ?? { rate: basis[i].rate, terms: [] }
    group.terms.push(termParts(c, basis[i], variable))
    groups.set(key, group)
  })
  if (groups.size === 0) return "0"
  const parts: { negative: boolean; tex: string }[] = []
  for (const { rate, terms } of groups.values()) {
    const exp = exponentialTex(rate, variable)
    if (!exp) parts.push(...terms.map((term) => ({ negative: term.negative, tex: termTex(term) })))
    else if (terms.length === 1) parts.push({ negative: terms[0].negative, tex: termTex(terms[0], exp) })
    else {
      const inner = terms.map((term, i) => `${term.negative ? "-" : i ? "+" : ""}${termTex(term)}`).join("")
      parts.push({ negative: false, tex: `${exp}\\left(${inner}\\right)` })
    }
  }
  return parts.map((part, i) => `${part.negative ? "-" : i ? "+" : ""}${part.tex}`).join("")
}

export function functionMatrixTex(coefficients: Matrix[], basis: BasisFunction[], variable = "t"): string {
  const n = coefficients[0].length
  const rows = Array.from({ length: n }, (_, r) => Array.from({ length: n }, (_, c) => combinationTex(coefficients.map((m) => m[r][c]), basis, variable)).join(" & "))
  return `\\begin{pmatrix}${rows.join("\\\\[4pt]")}\\end{pmatrix}`
}

export function basisTex(phi: BasisFunction, variable = "t"): string {
  return combinationTex([ONE], [phi], variable)
}
