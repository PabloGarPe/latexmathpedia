// IEEE 754 de 32 y 64 bits: codificar (con redondeo al par exacto, sin pasar por `number`) y decodificar.

import { fraction, gcd, parseFraction, type Fraction } from "../algebra/fraction.ts"

const B0 = BigInt(0)
const B1 = BigInt(1)
const B2 = BigInt(2)

export type Format = "simple" | "doble"
export const FORMATS = { simple: { exponent: 8, mantissa: 23, bias: 127 }, doble: { exponent: 11, mantissa: 52, bias: 1023 } } as const

export type Kind = "cero" | "subnormal" | "normal" | "infinito" | "NaN"

const pow2 = (n: number) => B1 << BigInt(n)

// Bits (cadena) del número más cercano a `value`.
function encodeFraction(value: Fraction, negative: boolean, format: Format): string {
  const { exponent: e, mantissa: m, bias } = FORMATS[format]
  const sign = negative ? "1" : "0"
  const n = value.n < B0 ? -value.n : value.n
  const d = value.d
  if (n === B0) return sign + "0".repeat(e + m)

  // Exponente k con 2^k ≤ n/d < 2^(k+1).
  let k = n.toString(2).length - d.toString(2).length
  const atLeast = (power: number) => (power >= 0 ? n >= d * pow2(power) : n * pow2(-power) >= d)
  if (!atLeast(k)) k--
  else if (atLeast(k + 1)) k++

  // Los subnormales comparten el exponente mínimo.
  let scale = Math.max(k, 1 - bias)
  const shift = m - scale
  const top = shift >= 0 ? n * pow2(shift) : n
  const bottom = shift >= 0 ? d : d * pow2(-shift)
  let significand = top / bottom
  const twice = (top % bottom) * B2
  if (twice > bottom || (twice === bottom && significand % B2 === B1)) significand++
  if (significand >= pow2(m + 1)) {
    significand >>= B1
    scale++
  }
  const normal = significand >= pow2(m)
  const stored = normal ? scale + bias : 0
  if (stored >= (1 << e) - 1) return sign + "1".repeat(e) + "0".repeat(m)
  const fractionBits = (normal ? significand - pow2(m) : significand).toString(2).padStart(m, "0")
  return sign + stored.toString(2).padStart(e, "0") + fractionBits
}

// Un número (decimal, fracción o 1e-3), «inf», «-inf» o «nan».
export function encode(input: string, format: Format): { ok: true; bits: string; exact: Fraction | null } | { ok: false; error: string } {
  const text = input.trim().toLowerCase().replace(/−/g, "-")
  const { exponent: e, mantissa: m } = FORMATS[format]
  if (/^[+-]?(inf|infinity|infinito|∞)$/.test(text)) return { ok: true, bits: (text.startsWith("-") ? "1" : "0") + "1".repeat(e) + "0".repeat(m), exact: null }
  if (text === "nan") return { ok: true, bits: "0" + "1".repeat(e) + "1" + "0".repeat(m - 1), exact: null }
  const value = parseFraction(text)
  if (!value) return { ok: false, error: "Escribe un número decimal (o una fracción), inf o nan." }
  // El signo del cero se conserva («-0»).
  return { ok: true, bits: encodeFraction(value, text.startsWith("-"), format), exact: value }
}

// Bits en binario o en hexadecimal (con o sin 0x).
export function parseBits(input: string, format: Format): { ok: true; bits: string } | { ok: false; error: string } {
  const { exponent: e, mantissa: m } = FORMATS[format]
  const size = 1 + e + m
  const text = input.replace(/[\s_|]/g, "").toLowerCase()
  if (text.length === size && /^[01]+$/.test(text)) return { ok: true, bits: text }
  const hex = text.replace(/^0x/, "")
  if (hex.length === size / 4 && /^[0-9a-f]+$/.test(hex)) return { ok: true, bits: BigInt(`0x${hex}`).toString(2).padStart(size, "0") }
  return { ok: false, error: `Hacen falta ${size} bits o ${size / 4} cifras hexadecimales.` }
}

export const toHex = (bits: string) => BigInt(`0b${bits}`).toString(16).toUpperCase().padStart(bits.length / 4, "0")

export function decode(bits: string, format: Format) {
  const { exponent: e, mantissa: m, bias } = FORMATS[format]
  const sign = bits[0] === "1" ? 1 : 0
  const exponentBits = bits.slice(1, 1 + e)
  const mantissaBits = bits.slice(1 + e)
  const stored = parseInt(exponentBits, 2)
  const mantissa = BigInt(`0b${mantissaBits}`)
  const maximum = (1 << e) - 1
  const kind: Kind = stored === maximum ? (mantissa === B0 ? "infinito" : "NaN") : stored === 0 ? (mantissa === B0 ? "cero" : "subnormal") : "normal"
  const exponent = stored === 0 ? 1 - bias : stored - bias

  let exact: Fraction | null = null
  if (kind !== "infinito" && kind !== "NaN") {
    const significand = kind === "normal" ? mantissa + pow2(m) : mantissa
    const shift = exponent - m
    const signed = sign ? -significand : significand
    exact = shift >= 0 ? fraction(signed * pow2(shift)) : fraction(signed, pow2(-shift))
  }
  return { sign, exponentBits, mantissaBits, stored, exponent, bias, kind, exact }
}

// Expansión decimal completa de una fracción cuyo denominador es potencia de 2 (siempre termina).
export function exactDecimal(value: Fraction): string {
  const negative = value.n < B0
  let n = negative ? -value.n : value.n
  let d = value.d
  const g = gcd(n, d)
  n /= g
  d /= g
  const twos = d.toString(2).length - 1
  const scaled = (n * BigInt(5) ** BigInt(twos)).toString().padStart(twos + 1, "0")
  const whole = scaled.slice(0, scaled.length - twos)
  const decimals = scaled.slice(scaled.length - twos).replace(/0+$/, "")
  return `${negative ? "-" : ""}${whole}${decimals ? `,${decimals}` : ""}`
}
