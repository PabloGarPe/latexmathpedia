// Cambio de base (2, 8, 10 y 16) con parte fraccionaria, exacto con BigInt y con los pasos.

const B0 = BigInt(0)
const B1 = BigInt(1)

export type Base = 2 | 8 | 10 | 16
export const BASES: Base[] = [2, 8, 10, 16]
export const MAX_DIGITS = 64
const MAX_FRACTION_DIGITS = 48

const DIGITS = "0123456789ABCDEF"

// Valor exacto: entero + numerator/denominator, con 0 ≤ numerator < denominator.
export type Positional = { negative: boolean; integer: bigint; numerator: bigint; denominator: bigint; integerDigits: string; fractionDigits: string }

export function parseInBase(input: string, base: Base): { ok: true; value: Positional } | { ok: false; error: string } {
  let text = input.trim().replace(/[\s_]/g, "").replace(/−/g, "-").toUpperCase()
  const negative = text.startsWith("-")
  if (negative || text.startsWith("+")) text = text.slice(1)
  if ((base === 16 && text.startsWith("0X")) || (base === 2 && text.startsWith("0B")) || (base === 8 && text.startsWith("0O"))) text = text.slice(2)
  const parts = text.split(/[.,]/)
  if (parts.length > 2 || parts.join("") === "") return { ok: false, error: "Escribe un número, con coma o punto para la parte fraccionaria." }
  const [whole, decimals = ""] = parts
  if (whole.length > MAX_DIGITS || decimals.length > MAX_DIGITS) return { ok: false, error: `Como mucho ${MAX_DIGITS} cifras a cada lado.` }
  const wrong = [...whole, ...decimals].find((char) => !DIGITS.slice(0, base).includes(char))
  if (wrong) return { ok: false, error: `«${wrong}» no es una cifra en base ${base}.` }
  const big = BigInt(base)
  const read = (digits: string) => [...digits].reduce((value, char) => value * big + BigInt(DIGITS.indexOf(char)), B0)
  const integer = read(whole)
  const numerator = read(decimals)
  const denominator = big ** BigInt(decimals.length)
  return { ok: true, value: { negative: negative && (integer !== B0 || numerator !== B0), integer, numerator, denominator, integerDigits: whole || "0", fractionDigits: decimals } }
}

export type Conversion = {
  text: string
  // Divisiones sucesivas de la parte entera (el resultado se lee de abajo arriba).
  divisions: { dividend: string; quotient: string; remainder: string }[]
  // Multiplicaciones sucesivas de la parte fraccionaria: cifra que se obtiene y lo que queda.
  multiplications: { numerator: bigint; digit: string; rest: bigint }[]
  // Posición (desde 0) donde empieza el periodo; `null` si la expansión termina o se ha cortado.
  periodStart: number | null
  truncated: boolean
}

export function convertTo(value: Positional, base: Base): Conversion {
  const big = BigInt(base)
  const divisions: Conversion["divisions"] = []
  let rest = value.integer
  let integer = ""
  do {
    const quotient = rest / big
    const remainder = DIGITS[Number(rest % big)]
    divisions.push({ dividend: String(rest), quotient: String(quotient), remainder })
    integer = remainder + integer
    rest = quotient
  } while (rest > B0)

  const multiplications: Conversion["multiplications"] = []
  const seen = new Map<bigint, number>()
  let numerator = value.numerator
  let fraction = ""
  let periodStart: number | null = null
  while (numerator > B0 && fraction.length < MAX_FRACTION_DIGITS) {
    const repeated = seen.get(numerator)
    if (repeated != null) {
      periodStart = repeated
      break
    }
    seen.set(numerator, fraction.length)
    const product = numerator * big
    const digit = DIGITS[Number(product / value.denominator)]
    const next = product % value.denominator
    multiplications.push({ numerator, digit, rest: next })
    fraction += digit
    numerator = next
  }
  // El resto puede repetirse justo al llegar al límite.
  if (periodStart == null && numerator > B0) periodStart = seen.get(numerator) ?? null

  const truncated = numerator > B0 && periodStart == null
  const decimals = periodStart == null ? fraction : `${fraction.slice(0, periodStart)}(${fraction.slice(periodStart)})`
  return {
    text: `${value.negative ? "-" : ""}${integer}${decimals ? `,${decimals}` : ""}${truncated ? "…" : ""}`,
    divisions,
    multiplications,
    periodStart,
    truncated,
  }
}

export const gcdBig = (a: bigint, b: bigint): bigint => (b === B0 ? (a < B0 ? -a : a) : gcdBig(b, a % b))

// Suma posicional en LaTeX: «1·2³ + 0·2² + … + 1·2⁻¹».
export function expansionTex(value: Positional, base: Base): string {
  const terms: string[] = []
  const n = value.integerDigits.length
  ;[...value.integerDigits].forEach((char, i) => terms.push(`${DIGITS.indexOf(char)}\\cdot ${base}^{${n - 1 - i}}`))
  ;[...value.fractionDigits].forEach((char, i) => terms.push(`${DIGITS.indexOf(char)}\\cdot ${base}^{-${i + 1}}`))
  return terms.length > 12 ? `${terms.slice(0, 6).join("+")}+\\dots+${terms.slice(-4).join("+")}` : terms.join("+")
}

export const isOne = (value: bigint) => value === B1
