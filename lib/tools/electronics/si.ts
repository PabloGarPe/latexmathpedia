// Valores con prefijos del SI («4k7», «2,2k», «10m», «100n») y su escritura en notación de ingeniería.
// Los valores de los circuitos resistivos son racionales exactos; el resto de la electrónica va en `number`.

import { fraction, parseFraction, toNumber, type Fraction } from "../algebra/fraction.ts"

// `m` es mili y `M` mega (como en los apuntes y en las hojas de características); «meg» también vale.
const PREFIXES: [string, number][] = [
  ["meg", 6], ["G", 9], ["M", 6], ["k", 3], ["K", 3], ["m", -3], ["u", -6], ["µ", -6], ["μ", -6], ["n", -9], ["p", -12],
]

// Quita la unidad final (Ω, V, A, ohm…) si la hay.
const UNIT = /(?:ohms?|Ω|ω|V|A|F|H|Hz|s|W)$/

// «4k7» (el prefijo hace de coma), «2,2k», «1e3», «1/3 k»… `null` si no se entiende.
export function parseSIFraction(input: string): Fraction | null {
  let text = input.trim().replace(/\s+/g, "").replace(/−/g, "-")
  if (text === "") return null
  text = text.replace(UNIT, "")
  for (const [prefix, exponent] of PREFIXES) {
    const at = text.indexOf(prefix)
    if (at <= 0) continue
    const before = text.slice(0, at)
    const after = text.slice(at + prefix.length)
    // «4k7» = 4,7·10³; «4k» = 4·10³.
    if (!/^[+-]?\d*[.,]?\d*$/.test(before) || (after !== "" && !/^\d+$/.test(after))) continue
    const base = parseFraction(after === "" ? before : `${before}.${after}`)
    if (!base) return null
    const scale = fraction(BigInt("1" + "0".repeat(Math.abs(exponent))))
    return exponent >= 0 ? fraction(base.n * scale.n, base.d) : fraction(base.n, base.d * scale.n)
  }
  return parseFraction(text)
}

export function parseSI(input: string): number | null {
  const value = parseSIFraction(input)
  return value ? toNumber(value) : null
}

const ENGINEERING: [number, string][] = [
  [1e9, "G"], [1e6, "M"], [1e3, "k"], [1, ""], [1e-3, "m"], [1e-6, "µ"], [1e-9, "n"], [1e-12, "p"], [1e-15, "f"],
]

// 4 cifras significativas con coma decimal y sin ceros sobrantes: 9300 → «9,3 k», 0,0033333 → «3,333 m».
export function formatSI(value: number, unit = "", digits = 4): string {
  if (!Number.isFinite(value)) return value > 0 ? `∞ ${unit}`.trim() : value < 0 ? `−∞ ${unit}`.trim() : "—"
  if (value === 0) return `0 ${unit}`.trim()
  const magnitude = Math.abs(value)
  const [scale, prefix] = ENGINEERING.find(([factor]) => magnitude >= factor * 0.9999999) ?? ENGINEERING[ENGINEERING.length - 1]
  const scaled = value / scale
  const text = String(Number(scaled.toPrecision(digits))).replace(".", ",").replace("-", "−")
  return `${text} ${prefix}${unit}`.trim()
}

export const formatSIFraction = (value: Fraction, unit = "") => formatSI(toNumber(value), unit)

// Valor decimal sin prefijo, para los TeX de los pasos: 0,0033333 → «3{,}333\cdot10^{-3}».
export function texValue(value: number, digits = 4): string {
  if (value === 0) return "0"
  const exponent = Math.floor(Math.log10(Math.abs(value)))
  if (exponent >= -2 && exponent <= 4) return String(Number(value.toPrecision(digits))).replace(".", "{,}").replace("-", "-")
  const mantissa = Number((value / 10 ** exponent).toPrecision(digits))
  return `${String(mantissa).replace(".", "{,}")}\\cdot 10^{${exponent}}`
}
