// Representación de enteros con signo en n bits y suma en complemento a 2.

const B0 = BigInt(0)
const B1 = BigInt(1)
const B2 = BigInt(2)

export type Representation = "magnitud" | "c1" | "c2" | "exceso"

export const MAX_BITS = 64

export function range(representation: Representation, bits: number, excess: bigint): [bigint, bigint] {
  const half = B2 ** BigInt(bits - 1)
  if (representation === "c2") return [-half, half - B1]
  if (representation === "exceso") return [-excess, B2 ** BigInt(bits) - B1 - excess]
  return [-(half - B1), half - B1]
}

const binary = (value: bigint, bits: number) => value.toString(2).padStart(bits, "0")
const invert = (text: string) => [...text].map((bit) => (bit === "0" ? "1" : "0")).join("")

// Los bits de `value`, o `null` si no cabe (desbordamiento).
export function encode(value: bigint, representation: Representation, bits: number, excess: bigint): string | null {
  const [min, max] = range(representation, bits, excess)
  if (value < min || value > max) return null
  if (representation === "exceso") return binary(value + excess, bits)
  if (value >= B0) return binary(value, bits)
  if (representation === "magnitud") return "1" + binary(-value, bits - 1)
  if (representation === "c1") return invert(binary(-value, bits))
  return binary(B2 ** BigInt(bits) + value, bits)
}

// El entero que representan esos bits.
export function decode(text: string, representation: Representation, excess: bigint): bigint {
  const unsigned = BigInt(`0b${text}`)
  if (representation === "exceso") return unsigned - excess
  if (text[0] === "0") return unsigned
  if (representation === "magnitud") return -BigInt(`0b0${text.slice(1)}`)
  if (representation === "c1") return -BigInt(`0b${invert(text)}`)
  return unsigned - B2 ** BigInt(text.length)
}

// Suma de dos palabras de n bits en complemento a 2: hay desbordamiento si el acarreo que entra en el bit
// de signo es distinto del que sale.
export function addTwosComplement(a: string, b: string) {
  const bits = a.length
  let carry = 0
  let carryIn = 0
  const carries: number[] = new Array(bits).fill(0)
  let sum = ""
  for (let i = bits - 1; i >= 0; i--) {
    carries[i] = carry
    if (i === 0) carryIn = carry
    const total = Number(a[i]) + Number(b[i]) + carry
    sum = String(total % 2) + sum
    carry = total > 1 ? 1 : 0
  }
  return { sum, carries: carries.join(""), carryIn, carryOut: carry, overflow: carryIn !== carry, value: decode(sum, "c2", B0) }
}
