// Localización AS⁻¹ de ℤ y de ℤ/nℤ respecto de un sistema multiplicativo S, dado por unos generadores
// (S = {1, s₁^{a₁}···s_k^{a_k}, …}) o como el complemento de un ideal primo (p), S = A \ (p).
//
// En ℤ: ℤS⁻¹ = {a/b : los primos de b dividen a algún sᵢ} = ℤ[1/N], y los ideales primos de la localización son los
// pℤS⁻¹ con p primo y p ∩ S = ∅ (p no divide a ningún sᵢ); con S = ℤ \ pℤ sale ℤ₍ₚ₎, que solo tiene los primos (0) y (p).
//
// En ℤ/nℤ: un primo p | n «sobrevive» si no divide a ningún generador (S ∩ (p) = ∅); si divide a alguno, ese sᵢ
// es nilpotente en la componente p-ésima y al invertirlo esa componente se anula. Por el teorema chino,
// ℤ/nℤ ≅ ∏ ℤ/p^e y AS⁻¹ ≅ ∏ de las componentes que sobreviven = ℤ/dℤ, con d = ∏ p^e. El homomorfismo
// f: A → AS⁻¹ es a ↦ a/1, con núcleo {a : ∃s ∈ S, sa = 0} = (d), y a/s = a'/s' ⇔ ∃t ∈ S: t(as' − a's) = 0.

import { factorize, type PrimePower } from "./zn.ts"

export const MAX_N = 100000
export const MAX_GENERATOR = 1e9
export const MAX_Z_DENOMINATOR = Number.MAX_SAFE_INTEGER

export type Generators = { kind: "generated"; elements: number[] } | { kind: "complement"; p: number }

// ---------------------------------------------------------------------------------------------------------------
// ℤ/nℤ

export type ZnLocalization = {
  n: number
  factors: PrimePower[]
  // Primos de n que sobreviven y los que mueren, con el generador que los mata.
  surviving: PrimePower[]
  dying: { prime: PrimePower; killedBy: number }[]
  // AS⁻¹ ≅ ℤ/dℤ, con d = ∏ p^e de los que sobreviven (d = 1: el anillo nulo).
  d: number
  // ker f = (d): los a con algún s·a = 0.
  kernelGenerator: number
  kernelSize: number
  // Cuántos elementos de S hay (si el conjunto generado es finito en ℤ/nℤ): los de la clausura multiplicativa.
  setSize: number
  zeroInS: boolean
  // Los ideales primos de AS⁻¹: los (p) con p | n que sobreviven.
  primes: number[]
}

// Los generadores se toman módulo n; el sistema multiplicativo es el conjunto de todos sus productos (con 1).
export function multiplicativeSet(n: number, elements: number[]): number[] {
  const seen = new Set<number>([1 % n])
  const queue = [1 % n]
  const generators = elements.map((s) => ((s % n) + n) % n)
  while (queue.length) {
    const current = queue.pop() as number
    for (const g of generators) {
      const next = (current * g) % n
      if (!seen.has(next)) {
        seen.add(next)
        queue.push(next)
      }
    }
  }
  return [...seen].sort((a, b) => a - b)
}

export function localizeZn(n: number, generators: Generators): ZnLocalization {
  const factors = factorize(n)
  const set = generators.kind === "generated" ? multiplicativeSet(n, generators.elements) : null
  const surviving: PrimePower[] = []
  const dying: { prime: PrimePower; killedBy: number }[] = []
  for (const factor of factors) {
    if (generators.kind === "complement") {
      // S = A \ (p): el único primo que sobrevive es p.
      if (factor.p === generators.p) surviving.push(factor)
      else dying.push({ prime: factor, killedBy: -1 })
      continue
    }
    const killer = generators.elements.find((s) => (((s % n) + n) % n) % factor.p === 0)
    if (killer === undefined) surviving.push(factor)
    else dying.push({ prime: factor, killedBy: killer })
  }
  const d = surviving.reduce((product, { p, e }) => product * p ** e, 1)
  return {
    n,
    factors,
    surviving,
    dying,
    d,
    kernelGenerator: d,
    kernelSize: n / d,
    setSize: set ? set.length : generators.kind === "complement" ? n - n / generators.p : n,
    zeroInS: set ? set.includes(0) : false,
    primes: surviving.map(({ p }) => p),
  }
}

// El conjunto S para el complemento de (p) en ℤ/nℤ: los elementos que p no divide.
export const complementSet = (n: number, p: number) => Array.from({ length: n }, (_, a) => a).filter((a) => a % p !== 0)

export type FractionEquality = { equal: boolean; witness: number | null; cross: number }

// a/s = a'/s' en AS⁻¹ ⇔ ∃t ∈ S: t(as' − a's) = 0 en ℤ/nℤ. Se busca el t en el conjunto S (que ya es finito).
export function fractionsEqual(n: number, set: number[], a: number, s: number, a2: number, s2: number): FractionEquality {
  const cross = ((((a * s2 - a2 * s) % n) + n) % n)
  const witness = set.find((t) => (t * cross) % n === 0)
  return { equal: witness !== undefined, witness: witness ?? null, cross }
}

// El núcleo de f por definición: los a con algún s·a = 0, para contrastar con (d).
export function kernelOfLocalization(n: number, set: number[]): number[] {
  return Array.from({ length: n }, (_, a) => a).filter((a) => set.some((s) => (s * a) % n === 0))
}

// ---------------------------------------------------------------------------------------------------------------
// ℤ

export type ZLocalization = {
  kind: "generated" | "complement"
  // Primos que se pueden poner en el denominador (los que dividen a algún generador), o todos menos p.
  denominatorPrimes: number[]
  // Primos de la localización: p ∉ denominatorPrimes (si no, p entra en S y (p) deja de ser primo).
  // Se listan hasta `limit`.
  survivingPrimes: number[]
  dyingPrimes: number[]
  // Para S generado por s₁…sₖ: N = rad(s₁···sₖ), de modo que ℤS⁻¹ = ℤ[1/N].
  radical: number | null
  // Ideales primos del anillo: (0) y los (p) que sobreviven.
  limit: number
}

const PRIME_LIMIT = 60

function primesUpTo(limit: number): number[] {
  const result: number[] = []
  for (let k = 2; k <= limit; k++) if (factorize(k).length === 1 && factorize(k)[0].e === 1) result.push(k)
  return result
}

export function localizeZ(generators: Generators): ZLocalization {
  const primes = primesUpTo(PRIME_LIMIT)
  if (generators.kind === "complement") {
    return { kind: "complement", denominatorPrimes: primes.filter((p) => p !== generators.p), survivingPrimes: [generators.p], dyingPrimes: primes.filter((p) => p !== generators.p), radical: null, limit: PRIME_LIMIT }
  }
  const denominator = new Set<number>()
  for (const s of generators.elements) for (const { p } of factorize(Math.abs(s))) denominator.add(p)
  const sorted = [...denominator].sort((a, b) => a - b)
  return {
    kind: "generated",
    denominatorPrimes: sorted,
    survivingPrimes: primes.filter((p) => !denominator.has(p)),
    dyingPrimes: primes.filter((p) => denominator.has(p)),
    radical: sorted.reduce((product, p) => product * p, 1),
    limit: PRIME_LIMIT,
  }
}

// ¿a/b ∈ ℤS⁻¹? Se reduce la fracción y el denominador solo puede llevar primos de `allowed`
// (o, para ℤ₍ₚ₎, cualquier primo menos p).
export function fractionInLocalization(a: bigint, b: bigint, generators: Generators): { inside: boolean; reduced: { n: bigint; d: bigint }; offending: number[] } {
  const zero = BigInt(0)
  let n = a
  let d = b < zero ? -b : b
  if (b < zero) n = -n
  const g = bigGcd(n < zero ? -n : n, d)
  if (g > BigInt(1)) {
    n /= g
    d /= g
  }
  const dNumber = d <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(d) : null
  if (dNumber === null) return { inside: false, reduced: { n, d }, offending: [] }
  const primes = factorize(dNumber).map(({ p }) => p)
  const allowed = generators.kind === "complement" ? (p: number) => p !== generators.p : (p: number) => generators.elements.some((s) => s % p === 0)
  const offending = primes.filter((p) => !allowed(p))
  return { inside: offending.length === 0, reduced: { n, d }, offending }
}

function bigGcd(a: bigint, b: bigint): bigint {
  while (b !== BigInt(0)) [a, b] = [b, a % b]
  return a
}

