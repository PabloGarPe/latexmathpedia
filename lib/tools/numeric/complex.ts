// Números complejos en forma binómica y polar. Puro y sin dependencias del framework.
import { parseNumber } from "../parse-number.ts"

export type Complex = { re: number; im: number }
export const C = (re: number, im = 0): Complex => ({ re, im })

export const add = (a: Complex, b: Complex): Complex => C(a.re + b.re, a.im + b.im)
export const sub = (a: Complex, b: Complex): Complex => C(a.re - b.re, a.im - b.im)
export const mul = (a: Complex, b: Complex): Complex => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re)
export const conjugate = (a: Complex): Complex => C(a.re, -a.im)
export const modulus = (a: Complex): number => Math.hypot(a.re, a.im)
// Argumento principal en (−π, π]. El del cero no está definido: se devuelve 0.
export const argument = (a: Complex): number => (a.re === 0 && a.im === 0 ? 0 : Math.atan2(a.im, a.re))
export const isZero = (a: Complex): boolean => a.re === 0 && a.im === 0

export function div(a: Complex, b: Complex): Complex | null {
  const d = b.re * b.re + b.im * b.im
  if (d === 0) return null
  return C((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d)
}

export const fromPolar = (r: number, theta: number): Complex => C(r * Math.cos(theta), r * Math.sin(theta))

export const MAX_POWER = 60
export const MAX_ROOTS = 16

// zⁿ con n entero: multiplicación repetida por cuadrados (exacta con partes enteras pequeñas); con n < 0 se invierte.
export function power(a: Complex, n: number): Complex | null {
  if (!Number.isInteger(n) || Math.abs(n) > MAX_POWER) return null
  let base = a
  let exponent = Math.abs(n)
  let result = C(1)
  while (exponent > 0) {
    if (exponent & 1) result = mul(result, base)
    base = mul(base, base)
    exponent >>= 1
  }
  return n < 0 ? div(C(1), result) : result
}

// Las n raíces n-ésimas: r^(1/n)·cis((θ + 2πk)/n), con k = 0…n−1. Para z = 0 solo existe la raíz 0.
export function roots(a: Complex, n: number): Complex[] | null {
  if (!Number.isInteger(n) || n < 1 || n > MAX_ROOTS) return null
  if (isZero(a)) return [C(0)]
  const r = Math.pow(modulus(a), 1 / n)
  const theta = argument(a)
  return Array.from({ length: n }, (_, k) => fromPolar(r, (theta + 2 * Math.PI * k) / n))
}

// Quita el ruido de redondeo de las partes que deberían ser cero o enteras (1e-12 relativo al módulo).
export function clean(a: Complex): Complex {
  const scale = Math.max(1, modulus(a))
  const tidy = (x: number) => {
    if (Math.abs(x) < 1e-12 * scale) return 0
    const near = Math.round(x)
    return Math.abs(x - near) < 1e-12 * scale ? near : x
  }
  return C(tidy(a.re), tidy(a.im))
}

// Si θ es un múltiplo racional pequeño de π (denominador ≤ 12 o 24 de forma exacta), devuelve p/q de «θ = (p/q)π».
export function piMultiple(theta: number): { p: number; q: number } | null {
  if (theta === 0) return { p: 0, q: 1 }
  for (const q of [1, 2, 3, 4, 6, 8, 12, 5, 10, 24]) {
    const p = Math.round((theta / Math.PI) * q)
    if (p !== 0 && Math.abs(theta - (p * Math.PI) / q) < 1e-12) {
      const g = gcd(Math.abs(p), q)
      return { p: p / g, q: q / g }
    }
  }
  return null
}
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

export type ParsedComplex = { ok: true; value: Complex } | { ok: false; error: string }

// «3+4i», «-2i», «i», «1/2 - 3i», «2,5». Admite i o j y los términos en cualquier orden.
export function parseComplex(input: string, name = "z"): ParsedComplex {
  const text = input.replace(/\s+/g, "").replace(/−/g, "-").replace(/[jJ]/g, "i").replace(/I/g, "i")
  if (text === "") return { ok: false, error: `Escribe ${name}, por ejemplo 3+4i.` }
  const terms: string[] = []
  let current = ""
  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    const previous = text[index - 1]
    if ((char === "+" || char === "-") && index > 0 && previous !== "e" && previous !== "E" && previous !== "/") {
      terms.push(current)
      current = char
    } else current += char
  }
  terms.push(current)
  let re = 0
  let im = 0
  for (const term of terms) {
    if (term === "" || term === "+" || term === "-") return { ok: false, error: `No entiendo «${input.trim()}»: sobra un signo.` }
    if (term.endsWith("i")) {
      const body = term.slice(0, -1)
      const coefficient = body === "" || body === "+" ? 1 : body === "-" ? -1 : parseNumber(body)
      if (coefficient == null) return { ok: false, error: `No entiendo «${term}» en ${name}.` }
      im += coefficient
    } else {
      const value = parseNumber(term)
      if (value == null) return { ok: false, error: `No entiendo «${term}» en ${name}.` }
      re += value
    }
  }
  return { ok: true, value: C(re, im) }
}
