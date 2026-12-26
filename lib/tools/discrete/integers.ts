// Aritmética de los enteros: factorización en primos, divisores, funciones φ, σ y τ, mcd y mcm.
// Puro y sin dependencias del framework. Los números llegan como enteros seguros de JavaScript (≤ 10¹⁵).

export const MAX_INTEGER = 1e15
export const MAX_NUMBERS = 8

export type Factor = { prime: number; exponent: number }

// Factorización por divisiones sucesivas (2, 3 y los 6k ± 1): como mucho ~√n/3 pasos, unos 10⁷ para 10¹⁵.
export function factorize(n: number): Factor[] {
  if (!Number.isSafeInteger(n) || n < 1) throw new RangeError("Hace falta un entero positivo")
  const factors: Factor[] = []
  let rest = n
  const take = (prime: number) => {
    let exponent = 0
    while (rest % prime === 0) (rest /= prime, exponent++)
    if (exponent > 0) factors.push({ prime, exponent })
  }
  take(2)
  take(3)
  for (let candidate = 5; candidate * candidate <= rest; candidate += 6) {
    take(candidate)
    take(candidate + 2)
  }
  if (rest > 1) factors.push({ prime: rest, exponent: 1 })
  return factors
}

export const isPrime = (n: number): boolean => n >= 2 && factorize(n).length === 1 && factorize(n)[0].exponent === 1

// Valor del producto de los factores (BigInt, para no perder cifras en el mcm).
export function valueOf(factors: Factor[]): bigint {
  return factors.reduce((product, { prime, exponent }) => product * BigInt(prime) ** BigInt(exponent), BigInt(1))
}

// Cuántos divisores tiene: τ(n) = Π (eᵢ + 1).
export const divisorCount = (factors: Factor[]): number => factors.reduce((count, { exponent }) => count * (exponent + 1), 1)

// Suma de divisores: σ(n) = Π (pᵉ⁺¹ − 1)/(p − 1).
export function divisorSum(factors: Factor[]): bigint {
  return factors.reduce((sum, { prime, exponent }) => {
    const p = BigInt(prime)
    return sum * ((p ** BigInt(exponent + 1) - BigInt(1)) / (p - BigInt(1)))
  }, BigInt(1))
}

// Indicador de Euler: φ(n) = Π pᵉ⁻¹(p − 1).
export function totient(factors: Factor[]): bigint {
  return factors.reduce((phi, { prime, exponent }) => phi * BigInt(prime) ** BigInt(exponent - 1) * BigInt(prime - 1), BigInt(1))
}

// El radical: producto de los primos distintos.
export const radical = (factors: Factor[]): bigint => factors.reduce((product, { prime }) => product * BigInt(prime), BigInt(1))

// Todos los divisores en orden creciente; se corta en `limit` para no desbordar la memoria (τ llega a ~27 000 por debajo de 10¹⁵).
export function divisors(factors: Factor[], limit = 50000): number[] {
  let list = [1]
  for (const { prime, exponent } of factors) {
    const next: number[] = []
    for (const base of list) {
      let value = base
      for (let e = 0; e <= exponent; e++) (next.push(value), (value *= prime))
    }
    list = next
    if (list.length > limit) return list.slice(0, limit).sort((a, b) => a - b)
  }
  return list.sort((a, b) => a - b)
}

// mcd y mcm de varios números a partir de sus factorizaciones: mínimo y máximo de cada exponente.
export type GcdLcm = {
  primes: number[]
  // Exponente de cada primo en cada número (0 si no aparece).
  exponents: number[][]
  gcd: Factor[]
  lcm: Factor[]
}

export function gcdLcm(all: Factor[][]): GcdLcm {
  const primes = [...new Set(all.flatMap((factors) => factors.map((f) => f.prime)))].sort((a, b) => a - b)
  const exponents = all.map((factors) => primes.map((prime) => factors.find((f) => f.prime === prime)?.exponent ?? 0))
  const gcd: Factor[] = []
  const lcm: Factor[] = []
  primes.forEach((prime, column) => {
    const column_ = exponents.map((row) => row[column])
    const low = Math.min(...column_)
    const high = Math.max(...column_)
    if (low > 0) gcd.push({ prime, exponent: low })
    if (high > 0) lcm.push({ prime, exponent: high })
  })
  return { primes, exponents, gcd, lcm }
}

// Lectura de una lista de enteros positivos: «360 84; 1001».
export type IntegersResult = { ok: true; values: number[] } | { ok: false; error: string }
export function parseIntegers(text: string): IntegersResult {
  const tokens = text.split(/[\s;]+/).filter((token) => token !== "")
  if (tokens.length === 0) return { ok: false, error: "Escribe al menos un número entero positivo." }
  if (tokens.length > MAX_NUMBERS) return { ok: false, error: `Como mucho ${MAX_NUMBERS} números.` }
  const values: number[] = []
  for (const token of tokens) {
    if (!/^\d+$/.test(token)) return { ok: false, error: `«${token}» no es un entero positivo.` }
    const value = Number(token)
    if (value < 1) return { ok: false, error: "Los números tienen que ser mayores que 0." }
    if (value > MAX_INTEGER) return { ok: false, error: `«${token}» es demasiado grande: el máximo es 10¹⁵.` }
    values.push(value)
  }
  return { ok: true, values }
}
