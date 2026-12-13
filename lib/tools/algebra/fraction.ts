// Racionales exactos con BigInt, para las herramientas de álgebra: nada de redondeos en Gauss-Jordan.
// (El `target` es ES2017, por eso `BigInt(…)` en vez de literales `0n`.)

export type Fraction = { n: bigint; d: bigint }

const B0 = BigInt(0)
const B1 = BigInt(1)

const abs = (value: bigint) => (value < B0 ? -value : value)

export function gcd(a: bigint, b: bigint): bigint {
  a = abs(a)
  b = abs(b)
  while (b !== B0) [a, b] = [b, a % b]
  return a
}

// Siempre reducida y con denominador positivo.
export function fraction(n: bigint | number, d: bigint | number = B1): Fraction {
  let num = BigInt(n)
  let den = BigInt(d)
  if (den === B0) throw new RangeError("División entre cero")
  if (den < B0) {
    num = -num
    den = -den
  }
  const g = gcd(num, den)
  return g > B1 ? { n: num / g, d: den / g } : { n: num, d: den }
}

export const ZERO = fraction(0)
export const ONE = fraction(1)

export const add = (a: Fraction, b: Fraction) => fraction(a.n * b.d + b.n * a.d, a.d * b.d)
export const sub = (a: Fraction, b: Fraction) => fraction(a.n * b.d - b.n * a.d, a.d * b.d)
export const mul = (a: Fraction, b: Fraction) => fraction(a.n * b.n, a.d * b.d)
export const div = (a: Fraction, b: Fraction) => fraction(a.n * b.d, a.d * b.n)
export const neg = (a: Fraction): Fraction => ({ n: -a.n, d: a.d })
export const isZero = (a: Fraction) => a.n === B0
export const isOne = (a: Fraction) => a.n === a.d
export const equals = (a: Fraction, b: Fraction) => a.n === b.n && a.d === b.d
export const sign = (a: Fraction) => (a.n > B0 ? 1 : a.n < B0 ? -1 : 0)

export function toNumber(a: Fraction): number {
  let { n, d } = a
  // Con cifras enormes, Number(n) / Number(d) daría ∞/∞: se recortan a la vez.
  const excess = Math.max(abs(n).toString(2).length, d.toString(2).length) - 1000
  if (excess > 0) {
    n >>= BigInt(excess)
    d >>= BigInt(excess)
  }
  return Number(n) / Number(d)
}

const PLAIN = /^([+-]?)(\d*)(?:[.,](\d*))?(?:[eE]([+-]?\d{1,3}))?$/

function parsePlain(text: string): Fraction | null {
  const match = PLAIN.exec(text)
  if (!match) return null
  const [, signText, whole, decimals = "", exponentText = "0"] = match
  if (whole + decimals === "" || whole.length + decimals.length > 30) return null
  const exponent = Number(exponentText) - decimals.length
  // Hasta donde llega un `double` (y algo más).
  if (Math.abs(exponent) > 400) return null
  let n = BigInt(whole + decimals)
  if (signText === "-") n = -n
  const scale = BigInt("1" + "0".repeat(Math.abs(exponent)))
  return exponent >= 0 ? fraction(n * scale) : fraction(n, scale)
}

// «3», «-2,5», «1/3», «1e-3»: el decimal se convierte en fracción exacta. `null` si no es un número.
export function parseFraction(input: string): Fraction | null {
  const parts = input.trim().replace(/−/g, "-").split("/")
  if (parts.length > 2) return null
  const numerator = parsePlain(parts[0].trim())
  if (parts.length === 1) return numerator
  const denominator = parsePlain(parts[1].trim())
  return numerator && denominator && !isZero(denominator) ? div(numerator, denominator) : null
}

export const fractionText = (a: Fraction) => (a.d === B1 ? String(a.n) : `${a.n}/${a.d}`)

export function fractionTex(a: Fraction): string {
  if (a.d === B1) return String(a.n)
  return `${a.n < B0 ? "-" : ""}\\frac{${abs(a.n)}}{${a.d}}`
}
