// Cuaterniones de Hamilton ℍ = {a + bi + cj + dk} con coeficientes racionales exactos (ℚ-álgebra, que contiene a
// ℤ1 + ℤi + ℤj + ℤk): suma, producto (no conmutativo), conjugado, norma, inverso q⁻¹ = q̄/‖q‖² y potencias.
// La tabla de la base es la de los apuntes: i² = j² = k² = −1, ij = k = −ji, jk = i = −kj, ki = j = −ik.
// (El `target` es ES2017, por eso `BigInt(…)` y no literales `0n`.)

import { add, fraction, fractionTex, fractionText, isOne, isZero, mul, neg, ONE, parseFraction, sub, ZERO, div, type Fraction } from "./fraction.ts"

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

// [a, b, c, d] = a + bi + cj + dk.
export type Quaternion = [Fraction, Fraction, Fraction, Fraction]

export const q = (a: number | bigint, b: number | bigint = 0, c: number | bigint = 0, d: number | bigint = 0): Quaternion => [fraction(a), fraction(b), fraction(c), fraction(d)]

export const QZERO: Quaternion = q(0)
export const QONE: Quaternion = q(1)

export const isQZero = (a: Quaternion) => a.every(isZero)
export const qEquals = (a: Quaternion, b: Quaternion) => a.every((x, i) => x.n === b[i].n && x.d === b[i].d)

export const qAdd = (a: Quaternion, b: Quaternion): Quaternion => [add(a[0], b[0]), add(a[1], b[1]), add(a[2], b[2]), add(a[3], b[3])]
export const qSub = (a: Quaternion, b: Quaternion): Quaternion => [sub(a[0], b[0]), sub(a[1], b[1]), sub(a[2], b[2]), sub(a[3], b[3])]
export const qNeg = (a: Quaternion): Quaternion => [neg(a[0]), neg(a[1]), neg(a[2]), neg(a[3])]
export const qScale = (a: Quaternion, s: Fraction): Quaternion => [mul(a[0], s), mul(a[1], s), mul(a[2], s), mul(a[3], s)]

// (a1 + b1 i + c1 j + d1 k)(a2 + b2 i + c2 j + d2 k): se expande por bilinealidad con la tabla de la base.
export function qMul(x: Quaternion, y: Quaternion): Quaternion {
  const [a1, b1, c1, d1] = x
  const [a2, b2, c2, d2] = y
  const m = mul
  return [
    sub(sub(sub(m(a1, a2), m(b1, b2)), m(c1, c2)), m(d1, d2)),
    add(sub(add(m(a1, b2), m(b1, a2)), m(d1, c2)), m(c1, d2)),
    add(add(sub(m(a1, c2), m(b1, d2)), m(c1, a2)), m(d1, b2)),
    sub(add(add(m(a1, d2), m(b1, c2)), m(d1, a2)), m(c1, b2)),
  ]
}

export const qConjugate = (a: Quaternion): Quaternion => [a[0], neg(a[1]), neg(a[2]), neg(a[3])]

// ‖q‖² = a² + b² + c² + d², un racional ≥ 0.
export const qNormSquared = (a: Quaternion): Fraction => a.reduce((sum, x) => add(sum, mul(x, x)), ZERO)

export function qInverse(a: Quaternion): Quaternion | null {
  const n = qNormSquared(a)
  return isZero(n) ? null : qScale(qConjugate(a), div(ONE, n))
}

export const MAX_POWER = 64

export function qPow(a: Quaternion, exponent: number): Quaternion | null {
  if (exponent < 0) {
    const inverse = qInverse(a)
    return inverse ? qPow(inverse, -exponent) : null
  }
  let result = QONE
  for (let i = 0; i < exponent; i++) result = qMul(result, a)
  return result
}

// ab − ba: es 0 si y solo si conmutan.
export const qCommutator = (a: Quaternion, b: Quaternion): Quaternion => qSub(qMul(a, b), qMul(b, a))

// ¿Está en ℤ1 + ℤi + ℤj + ℤk?
export const isIntegral = (a: Quaternion) => a.every((x) => x.d === BigInt(1))

// Parte real y parte imaginaria pura (la de i, j, k).
export const isPure = (a: Quaternion) => isZero(a[0])

// ---------------------------------------------------------------------------------------------------------------
// Texto

const UNITS = ["", "i", "j", "k"] as const

function formatQuaternion(a: Quaternion, coefficient: (x: Fraction) => string, tex: boolean): string {
  let out = ""
  a.forEach((x, k) => {
    if (isZero(x)) return
    const negative = x.n < BigInt(0)
    const magnitude = negative ? neg(x) : x
    const shown = k > 0 && isOne(magnitude) ? "" : coefficient(magnitude)
    // Una fracción delante de una unidad se pega bien en texto y en TeX: «1/2i», «\frac{1}{2}i».
    const term = tex || k === 0 || shown === "" || magnitude.d === BigInt(1) ? `${shown}${UNITS[k]}` : `(${shown})${UNITS[k]}`
    out += out === "" ? `${negative ? "-" : ""}${term}` : ` ${negative ? "-" : "+"} ${term}`
  })
  return out === "" ? "0" : out
}

export const quaternionText = (a: Quaternion) => formatQuaternion(a, fractionText, false)
export const quaternionTex = (a: Quaternion) => formatQuaternion(a, fractionTex, true)

// «1 + 2i - j + 3k», «1/2 + i/2», «(1/2)j», «2.5i», «k»: los términos son un coeficiente opcional y una unidad
// opcional (i, j, k); el de la parte real no lleva unidad. Se admiten términos repetidos y se suman.
export function parseQuaternion(text: string, name: string): Parsed<Quaternion> {
  const clean = text
    .replace(/[−–]/g, "-")
    .replace(/[·*\s]/g, "")
    .replace(/[IJK]/g, (c) => c.toLowerCase())
  if (clean === "") return { ok: false, error: `${name} no puede estar vacío.` }
  const terms = clean.split(/(?=[+-])/).filter((term) => term !== "")
  let result: Quaternion = QZERO
  for (const raw of terms) {
    const match = /^([+-]?)(\([^()]+\)|\d+(?:[.,]\d+)?(?:\/\d+)?)?([ijk])?(?:\/(\d+))?$/.exec(raw)
    if (!match || (match[2] === undefined && match[3] === undefined)) return { ok: false, error: `${name}: no entiendo el término «${raw}». Escribe, por ejemplo, 1 + 2i - j + 3k.` }
    const [, sign, coefficientText, unit, divisorText] = match
    let value: Fraction | null = ONE
    if (coefficientText !== undefined) value = parseFraction(coefficientText.replace(/^\(|\)$/g, ""))
    if (!value) return { ok: false, error: `${name}: «${coefficientText}» no es un número.` }
    if (divisorText !== undefined) {
      if (/^0+$/.test(divisorText)) return { ok: false, error: `${name}: no se puede dividir entre 0.` }
      value = div(value, fraction(BigInt(divisorText)))
    }
    if (sign === "-") value = neg(value)
    const slot = unit === undefined ? 0 : UNITS.indexOf(unit as "i" | "j" | "k")
    const next: Quaternion = [...result]
    next[slot] = add(next[slot], value)
    result = next
  }
  return { ok: true, value: result }
}

// Tabla del producto de la base {1, i, j, k}: fila · columna.
export const BASIS_TABLE: string[][] = [
  ["1", "i", "j", "k"],
  ["i", "-1", "k", "-j"],
  ["j", "-k", "-1", "i"],
  ["k", "j", "-i", "-1"],
]
