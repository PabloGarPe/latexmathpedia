// Ideales de los anillos euclídeos ℤ, ℚ[X] y 𝔽ₚ[X]: todo ideal es principal, y la proposición «Ideales en ℤ y K[X]»
// traduce la aritmética de ideales a la de elementos: (a)+(b) = (mcd), (a)∩(b) = (mcm), (a)(b) = (ab). Además
// (I : J) = (a/mcd(a,b)), el radical √(a) (el producto de los irreducibles distintos), la inclusión (a) ⊆ (b) ⇔ b | a,
// los ideales comaximales (suma = anillo ⇔ mcd = 1, con la identidad de Bézout), la pertenencia y el tipo del ideal
// (primo, maximal) según el generador. Todo es genérico sobre un `Domain<T>` y los generadores se normalizan
// (positivos en ℤ, mónicos en K[X]). (El `target` es ES2017, por eso `BigInt(…)` y no literales `0n`.)

import type { Fraction } from "./fraction.ts"
import { divmodP, factorFp, irreducibilityQ, modField, mulP, parsePolynomial, polyTex, polyText, rationals, subP, trimP, type Field, type Parsed, type Poly } from "./poly-ring.ts"
import { factorize, isPrime } from "./zn.ts"
import { parseInteger } from "../discrete/modular.ts"

export type { Parsed }

const B0 = BigInt(0)
const B1 = BigInt(1)

export type Irreducible = "yes" | "no" | "unknown"

export type Domain<T> = {
  name: string
  tex: string
  zero: T
  one: T
  isZero(a: T): boolean
  equals(a: T, b: T): boolean
  mul(a: T, b: T): T
  sub(a: T, b: T): T
  // Con b ≠ 0: a = q·b + r con r = 0 o «menor» que b.
  divmod(a: T, b: T): { q: T; r: T }
  // Un asociado canónico (positivo, mónico) y la unidad c con a = c·normalize(a).
  normalize(a: T): T
  unitPart(a: T): T
  isUnit(a: T): boolean
  irreducible(a: T): Irreducible
  text(a: T): string
  tex_(a: T): string
  // Cuántos elementos tiene el cociente (como texto) y qué es.
  quotient(a: T): { size: string; description: string }
  parse(text: string, name: string): Parsed<T>
  // Separador de la lista de generadores.
  separator: RegExp
  // Raíz del ideal: el generador de √(a), o null si no se puede calcular (con el motivo).
  radical(a: T): { value: T } | { error: string }
}

// ---------------------------------------------------------------------------------------------------------------
// ℤ

export const MAX_RADICAL = 1e15

function integerRadical(n: bigint): { value: bigint } | { error: string } {
  const a = n < B0 ? -n : n
  if (a <= B1) return { value: a }
  if (a > BigInt(MAX_RADICAL)) return { error: `Para el radical hace falta factorizar: con más de ${MAX_RADICAL.toExponential(0).replace("e+", "·10^")} se queda sin calcular.` }
  return { value: factorize(Number(a)).reduce((product, { p }) => product * BigInt(p), B1) }
}

export const integerDomain: Domain<bigint> = {
  name: "ℤ",
  tex: "\\mathbb{Z}",
  zero: B0,
  one: B1,
  isZero: (a) => a === B0,
  equals: (a, b) => a === b,
  mul: (a, b) => a * b,
  sub: (a, b) => a - b,
  divmod: (a, b) => ({ q: a / b, r: a % b }),
  normalize: (a) => (a < B0 ? -a : a),
  unitPart: (a) => (a < B0 ? -B1 : B1),
  isUnit: (a) => a === B1 || a === -B1,
  irreducible: (a) => {
    const n = a < B0 ? -a : a
    if (n <= B1) return "no"
    if (n > BigInt(MAX_RADICAL)) return "unknown"
    return isPrime(Number(n)) ? "yes" : "no"
  },
  text: String,
  tex_: String,
  quotient: (a) => (a === B0 ? { size: "infinitos", description: "ℤ/(0) ≅ ℤ" } : { size: String(a < B0 ? -a : a), description: `ℤ/(${a < B0 ? -a : a}) = ℤ/${a < B0 ? -a : a}ℤ` }),
  parse: (text, name) => parseInteger(text, name),
  separator: /[,;]/,
  radical: integerRadical,
}

// ---------------------------------------------------------------------------------------------------------------
// K[X] con K = ℚ o ℤ/pℤ

function derivative<T>(F: Field<T>, a: Poly<T>): Poly<T> {
  return trimP(
    F,
    a.slice(1).map((c, i) => {
      let sum = F.zero
      for (let k = 0; k <= i; k++) sum = F.add(sum, c)
      return sum
    }),
  )
}

function polynomialDomain<T>(F: Field<T>, field: { name: string; tex: string; irreducible: (f: Poly<T>) => Irreducible; radical: (f: Poly<T>) => { value: Poly<T> } | { error: string }; sizeOf: (degree: number) => string }): Domain<Poly<T>> {
  const lead = (a: Poly<T>) => a[a.length - 1]
  return {
    name: `${field.name}[X]`,
    tex: `${field.tex}[X]`,
    zero: [],
    one: [F.one],
    isZero: (a) => trimP(F, a).length === 0,
    equals: (a, b) => {
      const x = trimP(F, a)
      const y = trimP(F, b)
      return x.length === y.length && x.every((c, i) => F.equals(c, y[i]))
    },
    mul: (a, b) => mulP(F, a, b),
    sub: (a, b) => subP(F, a, b),
    divmod: (a, b) => {
      const { quotient, remainder } = divmodP(F, a, b)
      return { q: quotient, r: remainder }
    },
    normalize: (a) => {
      const t = trimP(F, a)
      return t.length ? t.map((c) => F.div(c, lead(t))) : t
    },
    unitPart: (a) => {
      const t = trimP(F, a)
      return t.length ? [lead(t)] : [F.one]
    },
    isUnit: (a) => trimP(F, a).length === 1,
    irreducible: field.irreducible,
    text: (a) => polyText(F, a),
    tex_: (a) => polyTex(F, a),
    quotient: (a) => {
      const t = trimP(F, a)
      const degree = t.length - 1
      if (t.length === 0) return { size: "infinitos", description: `${field.name}[X]/(0) ≅ ${field.name}[X]` }
      return { size: degree === 0 ? "1" : field.sizeOf(degree), description: `${field.name}[X]/(f): dimensión ${degree} sobre ${field.name}` }
    },
    parse: (text, name) => parsePolynomial(F, text, name),
    separator: /;/,
    radical: field.radical,
  }
}

function squareFreePartQ(f: Poly<Fraction>): { value: Poly<Fraction> } | { error: string } {
  const F = rationals
  const t = trimP(F, f)
  if (t.length <= 1) return { value: normalizeMonic(F, t) }
  const g = polyGcd(F, t, derivative(F, t))
  const { quotient } = divmodP(F, t, g)
  return { value: normalizeMonic(F, quotient) }
}

function normalizeMonic<T>(F: Field<T>, a: Poly<T>): Poly<T> {
  const t = trimP(F, a)
  return t.length ? t.map((c) => F.div(c, t[t.length - 1])) : t
}

// mcd mónico por Euclides.
export function polyGcd<T>(F: Field<T>, a: Poly<T>, b: Poly<T>): Poly<T> {
  let x = trimP(F, a)
  let y = trimP(F, b)
  while (y.length) {
    ;[x, y] = [y, divmodP(F, x, y).remainder]
  }
  return normalizeMonic(F, x)
}

export const rationalDomain: Domain<Poly<Fraction>> = polynomialDomain(rationals, {
  name: "ℚ",
  tex: "\\mathbb{Q}",
  irreducible: (f) => {
    const verdict = irreducibilityQ(f).verdict
    return verdict === "irreducible" ? "yes" : verdict === "unknown" ? "unknown" : "no"
  },
  radical: squareFreePartQ,
  sizeOf: (degree) => `ℚ^${degree}`,
})

export const MAX_P = 1009

export function modularDomain(p: number): Domain<Poly<number>> {
  const F = modField(p)
  return polynomialDomain(F, {
    name: `𝔽${p}`,
    tex: `\\mathbb{F}_{${p}}`,
    irreducible: (f) => {
      const t = trimP(F, f)
      if (t.length <= 1) return "no"
      const result = factorFp(t, p)
      if (!result.ok) return "unknown"
      return result.value.factors.length === 1 && result.value.factors[0].multiplicity === 1 ? "yes" : "no"
    },
    radical: (f) => {
      const t = trimP(F, f)
      if (t.length <= 1) return { value: normalizeMonic(F, t) }
      const result = factorFp(t, p)
      if (!result.ok) return { error: result.error }
      return { value: result.value.factors.reduce((product, { poly }) => mulP(F, product, poly), [F.one]) }
    },
    sizeOf: (degree) => `${p}^${degree} = ${BigInt(p) ** BigInt(degree)}`,
  })
}

// ---------------------------------------------------------------------------------------------------------------
// Aritmética genérica

export type Bezout<T> = { gcd: T; u: T; v: T }

// u·a + v·b = mcd normalizado.
export function gcdExt<T>(D: Domain<T>, a: T, b: T): Bezout<T> {
  let [r0, r1] = [a, b]
  let [s0, s1] = [D.one, D.zero]
  let [t0, t1] = [D.zero, D.one]
  while (!D.isZero(r1)) {
    const { q, r } = D.divmod(r0, r1)
    ;[r0, r1] = [r1, r]
    ;[s0, s1] = [s1, D.sub(s0, D.mul(q, s1))]
    ;[t0, t1] = [t1, D.sub(t0, D.mul(q, t1))]
  }
  if (D.isZero(r0)) return { gcd: r0, u: D.zero, v: D.zero }
  const unit = D.unitPart(r0)
  const exact = (x: T) => D.divmod(x, unit).q
  return { gcd: exact(r0), u: exact(s0), v: exact(t0) }
}

export const gcd = <T>(D: Domain<T>, a: T, b: T) => gcdExt(D, a, b).gcd

function exactDiv<T>(D: Domain<T>, a: T, b: T): T {
  return D.divmod(a, b).q
}

export function divides<T>(D: Domain<T>, d: T, x: T): boolean {
  if (D.isZero(d)) return D.isZero(x)
  return D.isZero(D.divmod(x, d).r)
}

export function lcm<T>(D: Domain<T>, a: T, b: T): T {
  if (D.isZero(a) || D.isZero(b)) return D.zero
  return D.normalize(exactDiv(D, D.mul(a, b), gcd(D, a, b)))
}

// Generador del ideal (a₁, …, aₙ) con los pasos del mcd uno a uno.
export function generatorOf<T>(D: Domain<T>, generators: T[]): { generator: T; steps: { from: T; with: T; result: T }[] } {
  let current = D.zero
  const steps: { from: T; with: T; result: T }[] = []
  for (const g of generators) {
    const next = gcd(D, current, g)
    steps.push({ from: current, with: g, result: next })
    current = next
  }
  return { generator: D.normalize(current), steps }
}

export type Classification = { kind: "total" | "zero" | "maximal" | "none" | "unknown"; label: string }

// Tipo de (g): propio, primo, maximal. En ℤ y K[X] (dominios de ideales principales) el ideal no nulo (g) es
// primo si y solo si es maximal si y solo si g es irreducible; (0) es primo pero no maximal.
export function classify<T>(D: Domain<T>, g: T): Classification {
  if (D.isZero(g)) return { kind: "zero", label: "primo, no maximal (el anillo es un dominio de integridad, pero no un cuerpo)" }
  if (D.isUnit(g)) return { kind: "total", label: "es todo el anillo (no es propio, así que ni primo ni maximal)" }
  const verdict = D.irreducible(g)
  if (verdict === "yes") return { kind: "maximal", label: "primo y maximal (el cociente es un cuerpo)" }
  if (verdict === "no") return { kind: "none", label: "ni primo ni maximal (el cociente tiene divisores de cero)" }
  return { kind: "unknown", label: "no concluyente (no se ha podido decidir si el generador es irreducible)" }
}

export type Inclusion = "equal" | "i-in-j" | "j-in-i" | "none"

export type IdealOperations<T> = {
  a: T
  b: T
  sum: Bezout<T>
  intersection: T
  product: T
  colonIJ: T
  colonJI: T
  radicalI: { value: T } | { error: string }
  radicalJ: { value: T } | { error: string }
  inclusion: Inclusion
  comaximal: boolean
}

// I = (a), J = (b) (a y b ya normalizados).
export function idealOperations<T>(D: Domain<T>, a: T, b: T): IdealOperations<T> {
  const sum = gcdExt(D, a, b)
  const wholeRing = D.one
  const colon = (x: T, y: T) => {
    // (x : y) = (x/mcd(x, y)): si x = y = 0, todo el anillo.
    if (D.isZero(x) && D.isZero(y)) return wholeRing
    return D.normalize(exactDiv(D, x, gcd(D, x, y)))
  }
  const iInJ = divides(D, b, a)
  const jInI = divides(D, a, b)
  return {
    a,
    b,
    sum,
    intersection: lcm(D, a, b),
    product: D.normalize(D.mul(a, b)),
    colonIJ: colon(a, b),
    colonJI: colon(b, a),
    radicalI: D.radical(a),
    radicalJ: D.radical(b),
    inclusion: iInJ && jInI ? "equal" : iInJ ? "i-in-j" : jInI ? "j-in-i" : "none",
    comaximal: D.isUnit(sum.gcd),
  }
}

// x ∈ (g) ⇔ g | x; el cociente x/g.
export function membership<T>(D: Domain<T>, g: T, x: T): { member: boolean; cofactor: T | null } {
  if (!divides(D, g, x)) return { member: false, cofactor: null }
  return { member: true, cofactor: D.isZero(g) ? D.zero : exactDiv(D, x, g) }
}

export const MAX_GENERATORS = 8

export function parseGenerators<T>(D: Domain<T>, text: string, name: string): Parsed<T[]> {
  const pieces = text
    .split(D.separator)
    .map((piece) => piece.trim())
    .filter((piece) => piece !== "")
  if (!pieces.length) return { ok: false, error: `${name} necesita al menos un generador.` }
  if (pieces.length > MAX_GENERATORS) return { ok: false, error: `${name}: como mucho ${MAX_GENERATORS} generadores.` }
  const values: T[] = []
  for (const piece of pieces) {
    const parsed = D.parse(piece, name)
    if (!parsed.ok) return parsed
    values.push(parsed.value)
  }
  return { ok: true, value: values }
}

