import { add as addF, div as divF, equals, fraction, isZero, mul as mulF, neg as negF, parseFraction, toNumber, ZERO, type Fraction } from "../algebra/fraction.ts"
import type { Node } from "../numeric/expression.ts"

// Números de la forma Σ r_k·π^k con r_k racional (k puede ser negativo): los extremos, los saltos y los
// coeficientes de Fourier de una función polinómica a trozos se quedan dentro, y así salen exactos.

export type PiNumber = { power: number; value: Fraction }[]

export const PI_ZERO: PiNumber = []
export const rational = (value: Fraction): PiNumber => (isZero(value) ? [] : [{ power: 0, value }])
export const integer = (n: number) => rational(fraction(n))

function normalize(terms: PiNumber): PiNumber {
  const byPower = new Map<number, Fraction>()
  for (const { power, value } of terms) byPower.set(power, addF(byPower.get(power) ?? ZERO, value))
  return [...byPower].filter(([, value]) => !isZero(value)).map(([power, value]) => ({ power, value })).sort((a, b) => b.power - a.power)
}

export const addPi = (a: PiNumber, b: PiNumber) => normalize([...a, ...b])
export const negPi = (a: PiNumber): PiNumber => a.map(({ power, value }) => ({ power, value: negF(value) }))
export const subPi = (a: PiNumber, b: PiNumber) => addPi(a, negPi(b))
export const mulPi = (a: PiNumber, b: PiNumber) => normalize(a.flatMap((x) => b.map((y) => ({ power: x.power + y.power, value: mulF(x.value, y.value) }))))
// Solo se puede dividir entre un monomio r·π^k; si no, `null`.
export function divPi(a: PiNumber, b: PiNumber): PiNumber | null {
  if (b.length !== 1) return null
  return a.map(({ power, value }) => ({ power: power - b[0].power, value: divF(value, b[0].value) }))
}
export const piToNumber = (a: PiNumber) => a.reduce((sum, { power, value }) => sum + toNumber(value) * Math.PI ** power, 0)
export const samePi = (a: PiNumber, b: PiNumber) => a.length === b.length && a.every((term, i) => term.power === b[i].power && equals(term.value, b[i].value))
// El racional si no lleva π.
export const asRational = (a: PiNumber): Fraction | null => (a.length === 0 ? ZERO : a.length === 1 && a[0].power === 0 ? a[0].value : null)

// Polinomio en x con coeficientes de ese tipo; el índice es el grado.
export type PiPolynomial = PiNumber[]

const trim = (p: PiPolynomial): PiPolynomial => {
  const copy = [...p]
  while (copy.length > 0 && copy[copy.length - 1].length === 0) copy.pop()
  return copy
}
const addPoly = (a: PiPolynomial, b: PiPolynomial) => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => addPi(a[i] ?? PI_ZERO, b[i] ?? PI_ZERO)))
const negPoly = (a: PiPolynomial) => a.map(negPi)
export function mulPoly(a: PiPolynomial, b: PiPolynomial): PiPolynomial {
  const result: PiPolynomial = Array.from({ length: Math.max(a.length + b.length - 1, 0) }, () => PI_ZERO)
  a.forEach((x, i) => b.forEach((y, j) => (result[i + j] = addPi(result[i + j], mulPi(x, y)))))
  return trim(result)
}
export const derivative = (p: PiPolynomial): PiPolynomial => p.slice(1).map((coefficient, i) => mulPi(coefficient, integer(i + 1)))
export const antiderivative = (p: PiPolynomial): PiPolynomial => [PI_ZERO, ...p.map((coefficient, i) => mulPi(coefficient, rational(fraction(1, i + 1))))]
export function evaluatePoly(p: PiPolynomial, x: PiNumber): PiNumber {
  return p.reduceRight((sum, coefficient) => addPi(mulPi(sum, x), coefficient), PI_ZERO)
}

const MAX_DEGREE = 8

// El polinomio de x que hay en un árbol de `expression.ts`, o `null` si no lo es (sen x, e, √2…).
export function polynomialOf(node: Node): PiPolynomial | null {
  switch (node.type) {
    case "num": {
      const value = parseFraction(String(node.value))
      return value ? trim([rational(value)]) : null
    }
    case "const": return node.name === "pi" ? [[{ power: 1, value: fraction(1) }]] : null
    case "var": return [PI_ZERO, integer(1)]
    case "neg": {
      const arg = polynomialOf(node.arg)
      return arg && negPoly(arg)
    }
    case "call": return null
    case "bin": {
      const left = polynomialOf(node.left)
      const right = polynomialOf(node.right)
      if (!left || !right) return null
      if (node.op === "+") return addPoly(left, right)
      if (node.op === "-") return addPoly(left, negPoly(right))
      if (node.op === "*") return left.length + right.length - 2 > MAX_DEGREE ? null : mulPoly(left, right)
      if (right.length > 1) return null
      if (node.op === "/") {
        if (right.length === 0) return null
        const parts = left.map((coefficient) => divPi(coefficient, right[0]))
        return parts.some((part) => part === null) ? null : (parts as PiPolynomial)
      }
      const exponent = right.length === 0 ? ZERO : asRational(right[0])
      if (!exponent || exponent.d !== BigInt(1)) return null
      const n = Number(exponent.n)
      if (n < 0 || n > MAX_DEGREE || n * Math.max(left.length - 1, 0) > MAX_DEGREE) return null
      let result: PiPolynomial = [integer(1)]
      for (let i = 0; i < n; i++) result = mulPoly(result, left)
      return result
    }
  }
}

export const constantOf = (node: Node): PiNumber | null => {
  const p = polynomialOf(node)
  return p && p.length <= 1 ? (p[0] ?? PI_ZERO) : null
}

// Un monomio r·π^k·(resto del denominador), con el signo aparte: «\frac{2}{\pi n}».
export function monomialTex(value: Fraction, power: number, below = "", above = ""): { negative: boolean; tex: string } {
  const negative = value.n < BigInt(0)
  const n = negative ? -value.n : value.n
  const pi = (k: number) => (k === 1 ? "\\pi" : `\\pi^{${k}}`)
  const top = `${n === BigInt(1) && (power > 0 || above !== "") ? "" : n}${power > 0 ? pi(power) : ""}`
  const bottom = `${value.d === BigInt(1) ? "" : value.d}${power < 0 ? pi(-power) : ""}${below ? `${value.d !== BigInt(1) || power < 0 ? "\\," : ""}${below}` : ""}`
  if (bottom === "") return { negative, tex: `${top}${above}` }
  return above !== "" && top === "" ? { negative, tex: `\\frac{${above}}{${bottom}}` } : { negative, tex: `\\frac{${top}${above}}{${bottom}}` }
}

export const joinTex = (terms: { negative: boolean; tex: string }[]) =>
  terms.length === 0 ? "0" : terms.map((term, i) => `${term.negative ? "-" : i > 0 ? "+" : ""}${term.tex}`).join("")

export const piTex = (a: PiNumber) => joinTex(a.map(({ power, value }) => monomialTex(value, power)))
