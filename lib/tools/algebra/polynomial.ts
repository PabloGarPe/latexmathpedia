// Polinomios con coeficientes exactos (de menor a mayor grado) y sus raíces: lo que hace falta para el
// polinomio característico y las multiplicidades.

import { add, div, fraction, isZero, mul, neg, ONE, sub, toNumber, ZERO, type Fraction } from "./fraction.ts"

export type Polynomial = Fraction[]
export type Complex = { re: number; im: number }

export function trim(p: Polynomial): Polynomial {
  let end = p.length
  while (end > 0 && isZero(p[end - 1])) end--
  return p.slice(0, end)
}

export const degree = (p: Polynomial) => trim(p).length - 1

export const derivative = (p: Polynomial): Polynomial => p.slice(1).map((c, i) => mul(c, fraction(i + 1)))

export function subtract(a: Polynomial, b: Polynomial): Polynomial {
  return trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => sub(a[i] ?? ZERO, b[i] ?? ZERO)))
}

export function multiplyPolynomials(a: Polynomial, b: Polynomial): Polynomial {
  const result: Polynomial = Array.from({ length: a.length + b.length - 1 }, () => ZERO)
  a.forEach((x, i) => b.forEach((y, j) => (result[i + j] = add(result[i + j], mul(x, y)))))
  return result
}

export function divmod(dividend: Polynomial, divisor: Polynomial): { quotient: Polynomial; remainder: Polynomial } {
  const d = trim(divisor)
  let remainder = trim(dividend)
  const quotient: Polynomial = Array.from({ length: Math.max(0, remainder.length - d.length + 1) }, () => ZERO)
  while (remainder.length >= d.length) {
    const shift = remainder.length - d.length
    const factor = div(remainder[remainder.length - 1], d[d.length - 1])
    quotient[shift] = factor
    remainder = trim(remainder.map((c, i) => (i >= shift ? sub(c, mul(factor, d[i - shift])) : c)).slice(0, -1))
  }
  return { quotient, remainder }
}

const monic = (p: Polynomial): Polynomial => (p.length ? p.map((c) => div(c, p[p.length - 1])) : p)

export function polynomialGcd(a: Polynomial, b: Polynomial): Polynomial {
  let x = trim(a)
  let y = trim(b)
  while (y.length) [x, y] = [y, monic(divmod(x, y).remainder)]
  return monic(x)
}

// Descomposición libre de cuadrados (Yun): p = ∏ factorᵐ, con factores sin raíces repetidas. Da las
// multiplicidades exactas sin comparar decimales.
export function squareFree(p: Polynomial): { factor: Polynomial; multiplicity: number }[] {
  const result: { factor: Polynomial; multiplicity: number }[] = []
  const prime = derivative(p)
  const common = polynomialGcd(p, prime)
  let b = divmod(p, common).quotient
  let c = divmod(prime, common).quotient
  let d = subtract(c, derivative(b))
  for (let multiplicity = 1; degree(b) > 0; multiplicity++) {
    const factor = polynomialGcd(b, d)
    if (degree(factor) > 0) result.push({ factor, multiplicity })
    b = divmod(b, factor).quotient
    c = divmod(d, factor).quotient
    d = subtract(c, derivative(b))
  }
  return result
}

export const evaluateExact = (p: Polynomial, x: Fraction): Fraction => p.reduceRight((value, c) => add(mul(value, x), c), ZERO)

const times = (a: Complex, b: Complex): Complex => ({ re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re })
const minus = (a: Complex, b: Complex): Complex => ({ re: a.re - b.re, im: a.im - b.im })
export function quotient(a: Complex, b: Complex): Complex {
  const norm = b.re * b.re + b.im * b.im
  return { re: (a.re * b.re + a.im * b.im) / norm, im: (a.im * b.re - a.re * b.im) / norm }
}

const evaluate = (p: number[], z: Complex) => p.reduceRight<Complex>((value, c) => {
  const next = times(value, z)
  return { re: next.re + c, im: next.im }
}, { re: 0, im: 0 })

// Todas las raíces (complejas) de un polinomio sin raíces repetidas, por Durand-Kerner y un repaso de
// Newton.
export function numericRoots(p: Polynomial): Complex[] {
  const coefficients = monic(trim(p)).map(toNumber)
  const n = coefficients.length - 1
  if (n < 1) return []
  const radius = 1 + Math.max(...coefficients.slice(0, n).map(Math.abs))
  let roots: Complex[] = Array.from({ length: n }, (_, k) => {
    const angle = (2 * Math.PI * k) / n + 0.4
    return { re: (radius / 2) * Math.cos(angle), im: (radius / 2) * Math.sin(angle) }
  })
  for (let iteration = 0; iteration < 2000; iteration++) {
    let change = 0
    roots = roots.map((z, i) => {
      const denominator = roots.reduce<Complex>((value, other, j) => (i === j ? value : times(value, minus(z, other))), { re: 1, im: 0 })
      const step = quotient(evaluate(coefficients, z), denominator)
      change = Math.max(change, Math.hypot(step.re, step.im) / (1 + Math.hypot(z.re, z.im)))
      return minus(z, step)
    })
    if (change < 1e-15) break
  }
  const prime = coefficients.slice(1).map((c, i) => c * (i + 1))
  return roots.map((start) => {
    let z = start
    for (let i = 0; i < 4; i++) {
      const slope = evaluate(prime, z)
      if (slope.re === 0 && slope.im === 0) break
      z = minus(z, quotient(evaluate(coefficients, z), slope))
    }
    return Math.abs(z.im) <= 1e-9 * (1 + Math.abs(z.re)) ? { re: z.re, im: 0 } : z
  })
}

// Si el número real `value` es una raíz racional de p, la devuelve exacta: se prueban las reducidas de su
// fracción continua evaluando p sin redondeos.
export function rationalRootNear(p: Polynomial, value: number): Fraction | null {
  let x = value
  let [h0, h1] = [0, 1]
  let [k0, k1] = [1, 0]
  for (let i = 0; i < 20; i++) {
    const a = Math.floor(x)
    ;[h0, h1] = [h1, a * h1 + h0]
    ;[k0, k1] = [k1, a * k1 + k0]
    if (!Number.isSafeInteger(h1) || !Number.isSafeInteger(k1)) return null
    const candidate = fraction(h1, k1)
    if (isZero(evaluateExact(p, candidate))) return candidate
    if (x === a) return null
    x = 1 / (x - a)
    // Justo por debajo de un entero (2,9999999…): la siguiente reducida lo recoge.
    if (!Number.isFinite(x)) return null
  }
  return null
}

export const linearFactor = (root: Fraction): Polynomial => [neg(root), ONE]
