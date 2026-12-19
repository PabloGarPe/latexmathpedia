// Polinomios sobre un cuerpo (ℚ con fracciones exactas, o ℤ/pℤ con p primo): división con resto, mcd con la
// identidad de Bézout, raíces, factorización por fuerza bruta en 𝔽ₚ[X], irreducibilidad en ℚ[X] (raíces racionales,
// Eisenstein y reducción módulo p) y el anillo cociente 𝔽ₚ[X]/(f). Todo es genérico sobre el cuerpo (`Field<T>`) y
// los coeficientes van de menor a mayor grado. (El `target` es ES2017, por eso `BigInt(…)` y no literales `0n`.)

import { add as qAdd, div as qDiv, equals as qEquals, fraction, fractionTex, fractionText, isOne, isZero as qIsZero, mul as qMul, neg as qNeg, ONE, parseFraction, sub as qSub, ZERO, type Fraction } from "./fraction.ts"
import { divisors, factorize, isPrime, modN } from "./zn.ts"

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export type Field<T> = {
  zero: T
  one: T
  add(a: T, b: T): T
  sub(a: T, b: T): T
  mul(a: T, b: T): T
  div(a: T, b: T): T
  neg(a: T): T
  isZero(a: T): boolean
  equals(a: T, b: T): boolean
  isNegative(a: T): boolean
  abs(a: T): T
  isOne(a: T): boolean
  tex(a: T): string
  text(a: T): string
  fromFraction(f: Fraction): T | null
}

export const rationals: Field<Fraction> = {
  zero: ZERO,
  one: ONE,
  add: qAdd,
  sub: qSub,
  mul: qMul,
  div: qDiv,
  neg: qNeg,
  isZero: qIsZero,
  equals: qEquals,
  isNegative: (a) => a.n < BigInt(0),
  abs: (a) => (a.n < BigInt(0) ? qNeg(a) : a),
  isOne,
  tex: fractionTex,
  text: fractionText,
  fromFraction: (f) => f,
}

export const MAX_P = 1009

export function modField(p: number): Field<number> {
  const inverse = (a: number) => {
    let result = 1
    let base = modN(a, p)
    for (let e = p - 2; e > 0; e = Math.floor(e / 2)) {
      if (e % 2) result = (result * base) % p
      base = (base * base) % p
    }
    return result
  }
  return {
    zero: 0,
    one: 1 % p,
    add: (a, b) => (a + b) % p,
    sub: (a, b) => modN(a - b, p),
    mul: (a, b) => (a * b) % p,
    div: (a, b) => (a * inverse(b)) % p,
    neg: (a) => modN(-a, p),
    isZero: (a) => a === 0,
    equals: (a, b) => a === b,
    isNegative: () => false,
    abs: (a) => a,
    isOne: (a) => a === 1,
    tex: String,
    text: String,
    fromFraction: (f) => {
      const den = Number(((f.d % BigInt(p)) + BigInt(p)) % BigInt(p))
      if (den === 0) return null
      const num = Number(((f.n % BigInt(p)) + BigInt(p)) % BigInt(p))
      return (num * inverse(den)) % p
    },
  }
}

export type Poly<T> = T[]

export function trimP<T>(F: Field<T>, a: Poly<T>): Poly<T> {
  let end = a.length
  while (end > 0 && F.isZero(a[end - 1])) end--
  return a.slice(0, end)
}

export const degP = <T>(F: Field<T>, a: Poly<T>) => trimP(F, a).length - 1

export function addP<T>(F: Field<T>, a: Poly<T>, b: Poly<T>): Poly<T> {
  return trimP(F, Array.from({ length: Math.max(a.length, b.length) }, (_, i) => F.add(a[i] ?? F.zero, b[i] ?? F.zero)))
}

export function subP<T>(F: Field<T>, a: Poly<T>, b: Poly<T>): Poly<T> {
  return trimP(F, Array.from({ length: Math.max(a.length, b.length) }, (_, i) => F.sub(a[i] ?? F.zero, b[i] ?? F.zero)))
}

export function mulP<T>(F: Field<T>, a: Poly<T>, b: Poly<T>): Poly<T> {
  if (!a.length || !b.length) return []
  const result: Poly<T> = Array.from({ length: a.length + b.length - 1 }, () => F.zero)
  a.forEach((x, i) => b.forEach((y, j) => (result[i + j] = F.add(result[i + j], F.mul(x, y)))))
  return trimP(F, result)
}

export const scaleP = <T>(F: Field<T>, a: Poly<T>, c: T): Poly<T> => trimP(F, a.map((x) => F.mul(x, c)))

export function divmodP<T>(F: Field<T>, dividend: Poly<T>, divisor: Poly<T>): { quotient: Poly<T>; remainder: Poly<T> } {
  const d = trimP(F, divisor)
  if (!d.length) throw new RangeError("División entre el polinomio cero")
  let remainder = trimP(F, dividend)
  const quotient: Poly<T> = Array.from({ length: Math.max(0, remainder.length - d.length + 1) }, () => F.zero)
  while (remainder.length >= d.length) {
    const shift = remainder.length - d.length
    const factor = F.div(remainder[remainder.length - 1], d[d.length - 1])
    quotient[shift] = factor
    remainder = trimP(F, remainder.map((c, i) => (i >= shift ? F.sub(c, F.mul(factor, d[i - shift])) : c)).slice(0, -1))
  }
  return { quotient: trimP(F, quotient), remainder }
}

export const monicP = <T>(F: Field<T>, a: Poly<T>): Poly<T> => {
  const t = trimP(F, a)
  return t.length ? t.map((c) => F.div(c, t[t.length - 1])) : t
}

export function evalP<T>(F: Field<T>, a: Poly<T>, x: T): T {
  return a.reduceRight((acc, c) => F.add(F.mul(acc, x), c), F.zero)
}

export type GcdRow<T> = { quotient: Poly<T> | null; remainder: Poly<T>; s: Poly<T>; t: Poly<T> }

export type PolyGcd<T> = {
  // Mónico (o cero si ambos lo son).
  gcd: Poly<T>
  // u·a + v·b = gcd.
  u: Poly<T>
  v: Poly<T>
  rows: GcdRow<T>[]
}

export function gcdExtP<T>(F: Field<T>, a: Poly<T>, b: Poly<T>): PolyGcd<T> {
  const rows: GcdRow<T>[] = [
    { quotient: null, remainder: trimP(F, a), s: [F.one], t: [] },
    { quotient: null, remainder: trimP(F, b), s: [], t: [F.one] },
  ]
  while (rows[rows.length - 1].remainder.length) {
    const previous = rows[rows.length - 2]
    const current = rows[rows.length - 1]
    const { quotient, remainder } = divmodP(F, previous.remainder, current.remainder)
    rows.push({
      quotient,
      remainder,
      s: subP(F, previous.s, mulP(F, quotient, current.s)),
      t: subP(F, previous.t, mulP(F, quotient, current.t)),
    })
  }
  const last = rows[rows.length - 2]
  if (!last.remainder.length) return { gcd: [], u: [], v: [], rows }
  const lead = last.remainder[last.remainder.length - 1]
  const inverse = F.div(F.one, lead)
  return { gcd: scaleP(F, last.remainder, inverse), u: scaleP(F, last.s, inverse), v: scaleP(F, last.t, inverse), rows }
}

// ---------------------------------------------------------------------------------------------------------------
// Texto y lectura

export function polyTex<T>(F: Field<T>, a: Poly<T>, variable = "x"): string {
  const p = trimP(F, a)
  if (!p.length) return "0"
  let out = ""
  for (let k = p.length - 1; k >= 0; k--) {
    const c = p[k]
    if (F.isZero(c)) continue
    const negative = F.isNegative(c)
    const magnitude = F.abs(c)
    const coefficient = k > 0 && F.isOne(magnitude) ? "" : F.tex(magnitude)
    const power = k === 0 ? "" : k === 1 ? variable : `${variable}^{${k}}`
    const term = `${coefficient}${power}`
    out += out === "" ? `${negative ? "-" : ""}${term}` : ` ${negative ? "-" : "+"} ${term}`
  }
  return out
}

export function polyText<T>(F: Field<T>, a: Poly<T>, variable = "x"): string {
  const p = trimP(F, a)
  if (!p.length) return "0"
  let out = ""
  for (let k = p.length - 1; k >= 0; k--) {
    const c = p[k]
    if (F.isZero(c)) continue
    const negative = F.isNegative(c)
    const magnitude = F.abs(c)
    const coefficient = k > 0 && F.isOne(magnitude) ? "" : F.text(magnitude)
    const power = k === 0 ? "" : k === 1 ? variable : `${variable}^${k}`
    const term = `${coefficient}${power}`
    out += out === "" ? `${negative ? "-" : ""}${term}` : ` ${negative ? "-" : "+"} ${term}`
  }
  return out
}

export const MAX_DEGREE = 24

const SUPERSCRIPTS: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" }

// «x^4 - 3x^2 + 1/2», «2x³ + x − 5», «X^2+1»: términos con coeficiente entero, decimal o fraccionario.
export function parsePolynomial<T>(F: Field<T>, text: string, name: string): Parsed<Poly<T>> {
  const clean = text
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (run) => "^" + [...run].map((c) => SUPERSCRIPTS[c]).join(""))
    .replace(/[−–]/g, "-")
    .replace(/[·*\s]/g, "")
    .replace(/X/g, "x")
  if (clean === "") return { ok: false, error: `${name} no puede estar vacío.` }
  const terms = clean.split(/(?=[+-])/).filter((term) => term !== "")
  const coefficients = new Map<number, T>()
  for (const raw of terms) {
    const match = /^([+-]?)(?:\(?(\d+(?:[.,]\d+)?(?:\/\d+)?)\)?)?(?:(x)(?:\^(\d+))?)?$/.exec(raw)
    if (!match || (match[2] === undefined && match[3] === undefined)) return { ok: false, error: `${name}: no entiendo el término «${raw}». Escribe, por ejemplo, x^3 - 2x + 1.` }
    const [, sign, coefficientText, hasX, exponentText] = match
    const exponent = hasX ? (exponentText === undefined ? 1 : Number(exponentText)) : 0
    if (exponent > MAX_DEGREE) return { ok: false, error: `${name}: el grado máximo es ${MAX_DEGREE}.` }
    const base = coefficientText === undefined ? ONE : parseFraction(coefficientText)
    if (!base) return { ok: false, error: `${name}: «${coefficientText}» no es un número.` }
    const signed = sign === "-" ? qNeg(base) : base
    const value = F.fromFraction(signed)
    if (value === null) return { ok: false, error: `${name}: el coeficiente ${fractionText(signed)} no se puede reducir módulo p (el denominador es múltiplo de p).` }
    coefficients.set(exponent, F.add(coefficients.get(exponent) ?? F.zero, value))
  }
  const top = Math.max(...coefficients.keys())
  return { ok: true, value: trimP(F, Array.from({ length: top + 1 }, (_, k) => coefficients.get(k) ?? F.zero)) }
}

// ---------------------------------------------------------------------------------------------------------------
// ℤ/pℤ: raíces, factorización por fuerza bruta y anillo cociente

export type FpFactor = { poly: Poly<number>; multiplicity: number }

export type FpFactorization = { lead: number; factors: FpFactor[] }

// Divisores de prueba (todos los mónicos de grado 1..⌊n/2⌋): p¹ + … + p^⌊n/2⌋.
export const FACTOR_BUDGET = 60000

export function factorizationCost(p: number, n: number): number {
  let total = 0
  for (let d = 1; 2 * d <= n; d++) total += p ** d
  return total
}

function* monicPolynomials(p: number, d: number): Generator<Poly<number>> {
  const digits = Array.from({ length: d }, () => 0)
  for (;;) {
    yield [...digits, 1]
    let i = 0
    while (i < d && digits[i] === p - 1) digits[i++] = 0
    if (i === d) return
    digits[i]++
  }
}

// Se prueban los divisores mónicos de menor a mayor grado: el primero que divide es irreducible, se saca todas
// las veces que quepa y se sigue. Lo que quede al final, si tiene grado ≥ 1, es irreducible.
export function factorFp(f: Poly<number>, p: number): Parsed<FpFactorization> {
  const F = modField(p)
  const poly = trimP(F, f)
  if (!poly.length) return { ok: false, error: "El polinomio cero no se factoriza." }
  const n = poly.length - 1
  if (factorizationCost(p, n) > FACTOR_BUDGET) {
    return { ok: false, error: `Con p = ${p} y grado ${n} la fuerza bruta prueba demasiados divisores: baja el grado o el primo.` }
  }
  const lead = poly[n]
  let rest = monicP(F, poly)
  const factors: FpFactor[] = []
  const found = (g: Poly<number>) => {
    const existing = factors.find((item) => item.poly.length === g.length && item.poly.every((c, i) => c === g[i]))
    if (existing) existing.multiplicity++
    else factors.push({ poly: g, multiplicity: 1 })
  }
  for (let d = 1; 2 * d <= rest.length - 1; d++) {
    for (const candidate of monicPolynomials(p, d)) {
      for (;;) {
        if (2 * d > rest.length - 1) break
        const { quotient, remainder } = divmodP(F, rest, candidate)
        if (remainder.length) break
        found(candidate)
        rest = quotient
      }
    }
  }
  if (rest.length > 1) found(rest)
  factors.sort((a, b) => a.poly.length - b.poly.length || compareLow(a.poly, b.poly))
  return { ok: true, value: { lead, factors } }
}

function compareLow(a: number[], b: number[]) {
  for (let i = a.length - 1; i >= 0; i--) if (a[i] !== b[i]) return a[i] - b[i]
  return 0
}

export type FpRoot = { root: number; multiplicity: number }

// Raíces en ℤ/pℤ por sustitución (p ≤ MAX_P) y su multiplicidad (cuántas veces cabe x − r).
export function rootsFp(f: Poly<number>, p: number): { roots: FpRoot[]; values: number[] } {
  const F = modField(p)
  const poly = trimP(F, f)
  const values = Array.from({ length: p }, (_, x) => evalP(F, poly, x))
  const roots: FpRoot[] = []
  for (let x = 0; x < p; x++) {
    if (values[x] !== 0 || !poly.length) continue
    let rest = poly
    let multiplicity = 0
    for (;;) {
      const { quotient, remainder } = divmodP(F, rest, [modN(-x, p), 1])
      if (remainder.length || rest.length < 2) break
      rest = quotient
      multiplicity++
    }
    roots.push({ root: x, multiplicity })
  }
  return { roots, values }
}

export const MAX_QUOTIENT_ELEMENTS = 600

export type QuotientElement = { poly: Poly<number>; inverse: Poly<number> | null; gcd: Poly<number> }

// 𝔽ₚ[X]/(f): los pⁿ restos de grado < n y, para cada uno, su inverso (si mcd(r, f) = 1) por Euclides extendido.
export function quotientRing(f: Poly<number>, p: number): Parsed<{ n: number; elements: QuotientElement[]; units: number; isField: boolean; irreducible: boolean }> {
  const F = modField(p)
  const modulus = monicP(F, trimP(F, f))
  const n = modulus.length - 1
  if (n < 1) return { ok: false, error: "El polinomio tiene que ser de grado al menos 1." }
  if (p ** n > MAX_QUOTIENT_ELEMENTS) return { ok: false, error: `El anillo tiene ${p ** n} elementos: el máximo es ${MAX_QUOTIENT_ELEMENTS}.` }
  const elements: QuotientElement[] = []
  for (let index = 0; index < p ** n; index++) {
    const poly = trimP(F, Array.from({ length: n }, (_, i) => Math.floor(index / p ** i) % p))
    const euclid = gcdExtP(F, poly, modulus)
    const invertible = euclid.gcd.length === 1
    elements.push({ poly, gcd: euclid.gcd, inverse: invertible ? divmodP(F, euclid.u, modulus).remainder : null })
  }
  const units = elements.filter((e) => e.inverse !== null).length
  const factorization = factorFp(modulus, p)
  const irreducible = factorization.ok && factorization.value.factors.length === 1 && factorization.value.factors[0].multiplicity === 1
  return { ok: true, value: { n, elements, units, isField: units === p ** n - 1, irreducible } }
}

// ---------------------------------------------------------------------------------------------------------------
// ℚ[X]: irreducibilidad

const B0 = BigInt(0)
const B1 = BigInt(1)
const absBig = (a: bigint) => (a < B0 ? -a : a)
const gcdBig = (a: bigint, b: bigint): bigint => {
  a = absBig(a)
  b = absBig(b)
  while (b !== B0) [a, b] = [b, a % b]
  return a
}

const SAFE = BigInt("1000000000000")

// Parte entera primitiva: se multiplica por el mcm de los denominadores y se divide entre el contenido, con
// coeficiente director positivo. Es irreducible en ℚ[X] si y solo si lo es en ℤ[X] (lema de Gauss).
export function primitivePart(f: Poly<Fraction>): bigint[] {
  let lcm = B1
  for (const c of f) lcm = (lcm / gcdBig(lcm, c.d)) * c.d
  const integers = f.map((c) => (c.n * lcm) / c.d)
  let content = B0
  for (const c of integers) content = gcdBig(content, c)
  if (content === B0) return integers
  const sign = integers[integers.length - 1] < B0 ? -B1 : B1
  return integers.map((c) => (sign * c) / content)
}

function smallDivisors(a: bigint): number[] | null {
  const m = absBig(a)
  if (m === B0 || m > SAFE) return null
  return divisors(Number(m))
}

function primeFactorsBig(a: bigint): number[] {
  const m = absBig(a)
  if (m < BigInt(2)) return []
  if (m <= SAFE) return factorize(Number(m)).map((f) => f.p)
  // Demasiado grande para factorizarlo entero: solo los primos pequeños.
  return Array.from({ length: 1000 }, (_, i) => i + 2).filter((q) => isPrime(q) && m % BigInt(q) === B0)
}

const MAX_CANDIDATES = 40000

export type RationalRoot = { root: Fraction; multiplicity: number }

// Raíces racionales por el teorema de las raíces racionales: ±a/b con a | c₀ y b | cₙ (después de sacar xᵏ).
export function rationalRoots(f: Poly<Fraction>): Parsed<{ roots: RationalRoot[]; cofactor: Poly<Fraction>; candidates: number }> {
  const F = rationals
  let rest = trimP(F, f)
  if (rest.length < 2) return { ok: true, value: { roots: [], cofactor: rest, candidates: 0 } }
  const roots: RationalRoot[] = []
  let zeros = 0
  while (rest.length > 1 && F.isZero(rest[0])) {
    rest = rest.slice(1)
    zeros++
  }
  if (zeros) roots.push({ root: ZERO, multiplicity: zeros })
  if (rest.length < 2) return { ok: true, value: { roots, cofactor: rest, candidates: 0 } }
  const integers = primitivePart(rest)
  const constant = integers[0]
  const lead = integers[integers.length - 1]
  const numerators = smallDivisors(constant)
  const denominators = smallDivisors(lead)
  if (!numerators || !denominators || numerators.length * denominators.length * 2 > MAX_CANDIDATES) {
    return { ok: false, error: "Los coeficientes extremos tienen demasiados divisores para probar todos los candidatos." }
  }
  let candidates = 0
  const tried = new Set<string>()
  for (const a of numerators) {
    for (const b of denominators) {
      if (gcdBig(BigInt(a), BigInt(b)) !== B1) continue
      for (const sign of [1, -1]) {
        const candidate = fraction(BigInt(sign * a), BigInt(b))
        const key = fractionText(candidate)
        if (tried.has(key)) continue
        tried.add(key)
        candidates++
        if (!F.isZero(evalP(F, rest, candidate))) continue
        let multiplicity = 0
        for (;;) {
          const { quotient, remainder } = divmodP(F, rest, [F.neg(candidate), F.one])
          if (remainder.length || rest.length < 2) break
          rest = quotient
          multiplicity++
        }
        roots.push({ root: candidate, multiplicity })
      }
    }
  }
  roots.sort((x, y) => {
    const difference = qSub(x.root, y.root).n
    return difference < B0 ? -1 : difference > B0 ? 1 : 0
  })
  return { ok: true, value: { roots, cofactor: rest, candidates } }
}

// g(x) = f(x + shift), con coeficientes enteros: gⱼ = Σₖ≥ⱼ cₖ·C(k, j)·shiftᵏ⁻ʲ.
export function taylorShift(c: bigint[], shift: number): bigint[] {
  const s = BigInt(shift)
  const n = c.length - 1
  const binomial = (k: number, j: number) => {
    let value = B1
    for (let i = 1; i <= j; i++) value = (value * BigInt(k - j + i)) / BigInt(i)
    return value
  }
  return Array.from({ length: n + 1 }, (_, j) => {
    let total = B0
    for (let k = j; k <= n; k++) total += c[k] * binomial(k, j) * s ** BigInt(k - j)
    return total
  })
}

export type Eisenstein = { prime: number; shift: number }

// Criterio de Eisenstein en f(x + s) para s = 0, 1, −1, 2, −2…: un primo q que divide a todos los coeficientes
// salvo el director, no divide al director y q² no divide al término independiente.
export function eisenstein(c: bigint[]): Eisenstein | null {
  const n = c.length - 1
  for (const shift of [0, 1, -1, 2, -2, 3, -3]) {
    const g = taylorShift(c, shift)
    let common = B0
    for (let j = 0; j < n; j++) common = gcdBig(common, g[j])
    for (const q of primeFactorsBig(common)) {
      const Q = BigInt(q)
      if (g[n] % Q !== B0 && g[0] % (Q * Q) !== B0) return { prime: q, shift }
    }
  }
  return null
}

const REDUCTION_PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37]

export type Irreducibility = {
  degree: number
  verdict: "irreducible" | "reducible" | "unknown" | "constant"
  roots: RationalRoot[]
  rootsError: string | null
  candidates: number
  eisenstein: Eisenstein | null
  // Un primo p ∤ cₙ para el que f mod p es irreducible del mismo grado.
  reduction: number | null
  // Lo que queda al sacar las raíces racionales, con grado ≥ 2 y sin ellas: irreducible si grado ≤ 3.
  cofactor: Poly<Fraction>
  primitive: bigint[]
}

export function irreducibilityQ(f: Poly<Fraction>): Irreducibility {
  const F = rationals
  const poly = trimP(F, f)
  const degree = poly.length - 1
  const empty: Irreducibility = { degree, verdict: "constant", roots: [], rootsError: null, candidates: 0, eisenstein: null, reduction: null, cofactor: poly, primitive: [] }
  if (degree < 1) return empty
  const primitive = primitivePart(poly)
  if (degree === 1) return { ...empty, verdict: "irreducible", primitive }
  const rootResult = rationalRoots(poly)
  const roots = rootResult.ok ? rootResult.value.roots : []
  const cofactor = rootResult.ok ? rootResult.value.cofactor : poly
  const base: Irreducibility = { ...empty, primitive, roots, rootsError: rootResult.ok ? null : rootResult.error, candidates: rootResult.ok ? rootResult.value.candidates : 0, cofactor }
  if (roots.length) return { ...base, verdict: "reducible" }
  if (rootResult.ok && (degree === 2 || degree === 3)) return { ...base, verdict: "irreducible" }
  const e = eisenstein(primitive)
  if (e) return { ...base, verdict: "irreducible", eisenstein: e }
  const lead = primitive[primitive.length - 1]
  for (const p of REDUCTION_PRIMES) {
    if (lead % BigInt(p) === B0) continue
    const reduced = primitive.map((c) => Number(((c % BigInt(p)) + BigInt(p)) % BigInt(p)))
    const result = factorFp(reduced, p)
    if (result.ok && result.value.factors.length === 1 && result.value.factors[0].multiplicity === 1) return { ...base, verdict: "irreducible", reduction: p }
  }
  return { ...base, verdict: "unknown" }
}
