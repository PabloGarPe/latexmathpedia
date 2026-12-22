// Logaritmo discreto en ℤ/pℤ*: fuerza bruta, paso enano-paso gigante, ρ de Pollard y Pohlig-Hellman. Y los protocolos
// que se apoyan en él: Diffie-Hellman (con intermediario) y ElGamal.

import { gcd, mod, modInverse } from "../discrete/modular.ts"
import { factorBig, isqrt, powMod } from "./primes.ts"

const B0 = BigInt(0)
const B1 = BigInt(1)

export const MAX_DLOG_MODULUS = BigInt(10) ** BigInt(10)
export const MAX_BRUTE = 500_000

export function inverse(a: bigint, m: bigint): bigint | null {
  const result = modInverse(mod(a, m), m)
  return result.ok ? result.value.inverse : null
}

// Orden de g módulo p, con la factorización de p − 1.
export function orderBig(g: bigint, p: bigint, factors: { p: bigint; e: number }[]): bigint {
  let order = p - B1
  for (const { p: q } of factors) while (order % q === B0 && powMod(g, order / q, p) === B1) order /= q
  return order
}

export type Problem = { p: bigint; g: bigint; h: bigint; order: bigint; factors: { p: bigint; e: number }[] }

// Prepara el problema. h está en ⟨g⟩ si y solo si h^ord(g) = 1, porque el grupo es cíclico.
export function dlogProblem(p: bigint, g: bigint, h: bigint): { problem: Problem; solvable: boolean } | null {
  const all = factorBig(p - B1)
  if (!all) return null
  const order = orderBig(g, p, all)
  const factors = all.flatMap(({ p: q }) => {
    let e = 0
    for (let n = order; n % q === B0; n /= q) e++
    return e ? [{ p: q, e }] : []
  })
  return { problem: { p, g: mod(g, p), h: mod(h, p), order, factors }, solvable: powMod(h, order, p) === B1 }
}

export type Brute = { x: bigint | null; powers: bigint[]; steps: number }

export function bruteForce({ p, g, h, order }: Problem): Brute {
  const powers: bigint[] = []
  let value = B1
  for (let i = 0; i < MAX_BRUTE && BigInt(i) < order; i++) {
    if (powers.length < 60) powers.push(value)
    if (value === h) return { x: BigInt(i), powers, steps: i }
    value = (value * g) % p
  }
  return { x: null, powers, steps: MAX_BRUTE }
}

export type BabyGiant = { x: bigint | null; m: number; baby: { j: number; value: bigint }[]; factor: bigint; giant: { i: number; value: bigint }[]; match: { i: number; j: number } | null; steps: number }

// x = i·m + j con m = ⌈√n⌉: tabla de gʲ y luego h·(g⁻ᵐ)ⁱ hasta dar con uno de la tabla.
export function babyGiant({ p, g, h, order }: Problem): BabyGiant {
  const root = isqrt(order)
  const m = Number(root * root === order ? root : root + B1)
  const table = new Map<bigint, number>()
  const baby: BabyGiant["baby"] = []
  let value = B1
  for (let j = 0; j < m; j++) {
    if (!table.has(value)) table.set(value, j)
    if (baby.length < 60) baby.push({ j, value })
    value = (value * g) % p
  }
  const factor = inverse(value, p)!
  const giant: BabyGiant["giant"] = []
  let y = h
  for (let i = 0; i < m; i++) {
    if (giant.length < 60) giant.push({ i, value: y })
    const j = table.get(y)
    if (j !== undefined) {
      if (giant[giant.length - 1].i !== i) giant.push({ i, value: y })
      return { x: BigInt(i) * BigInt(m) + BigInt(j), m, baby, factor, giant, match: { i, j }, steps: m + i + 1 }
    }
    y = (y * factor) % p
  }
  return { x: null, m, baby, factor, giant, match: null, steps: 2 * m }
}

export type RhoLogRow = { i: number; x: bigint; a: bigint; b: bigint; X: bigint; A: bigint; B: bigint }
export type RhoLog = { x: bigint | null; rows: RhoLogRow[]; steps: number; congruence: { left: bigint; right: bigint; d: bigint } | null }

// ρ de Pollard: paseo x = gᵃhᵇ con tres reglas según x mod 3. Un choque da (b − B)·log h ≡ A − a (mod n).
export function rhoLog({ p, g, h, order: n }: Problem): RhoLog {
  const three = BigInt(3)
  type State = { x: bigint; a: bigint; b: bigint }
  const next = ({ x, a, b }: State, shift: bigint): State => {
    const zone = (x + shift) % three
    if (zone === B1) return { x: (x * h) % p, a, b: (b + B1) % n }
    if (zone === B0) return { x: (x * x) % p, a: (a * BigInt(2)) % n, b: (b * BigInt(2)) % n }
    return { x: (x * g) % p, a: (a + B1) % n, b }
  }
  let total = 0
  let last: RhoLog | null = null
  // Si un paseo choca sin dar información (b = B), se cambian el punto de partida y el reparto de las reglas.
  for (let start = 0; start < 40; start++) {
    const shift = BigInt(start % 3)
    const [a, b] = [BigInt(start) % n, BigInt((start * 7) % 11) % n]
    let slow: State = { x: (powMod(g, a, p) * powMod(h, b, p)) % p, a, b }
    let fast = slow
    const rows: RhoLogRow[] = []
    for (let i = 1; i <= 400_000; i++) {
      slow = next(slow, shift)
      fast = next(next(fast, shift), shift)
      total++
      if (rows.length < 40 || slow.x === fast.x) rows.push({ i, x: slow.x, a: slow.a, b: slow.b, X: fast.x, A: fast.a, B: fast.b })
      if (slow.x !== fast.x) continue
      const left = mod(slow.b - fast.b, n)
      const right = mod(fast.a - slow.a, n)
      const d = left === B0 ? n : gcd(left, n)
      last = { x: null, rows, steps: total, congruence: { left, right, d } }
      // Con d > 1 la congruencia tiene d soluciones: se prueban una a una.
      if (d <= BigInt(20_000) && right % d === B0 && left !== B0) {
        const step = n / d
        const base = step === B1 ? B0 : mod((right / d) * inverse(left / d, step)!, step)
        for (let k = B0; k < d; k += B1) {
          const x = base + k * step
          if (powMod(g, x, p) === h) return { ...last, x }
        }
      }
      break
    }
  }
  return last ?? { x: null, rows: [], steps: total, congruence: null }
}

export type PohligRow = { q: bigint; e: number; modulus: bigint; gamma: bigint; digits: bigint[]; residue: bigint }
export type PohligHellman = { x: bigint; rows: PohligRow[]; steps: number } | null

// Pohlig-Hellman: x módulo cada potencia de primo de n, cifra a cifra en base q, y el teorema chino.
export function pohligHellman({ p, g, h, order: n, factors }: Problem): PohligHellman {
  const rows: PohligRow[] = []
  let x = B0
  let modulus = B1
  let steps = 0
  for (const { p: q, e } of factors) {
    const power = q ** BigInt(e)
    const gi = powMod(g, n / power, p)
    const hi = powMod(h, n / power, p)
    const gamma = powMod(gi, power / q, p)
    const digits: bigint[] = []
    let residue = B0
    for (let k = 0; k < e; k++) {
      const target = powMod((hi * inverse(powMod(gi, residue, p), p)!) % p, power / q ** BigInt(k + 1), p)
      const solved = babyGiant({ p, g: gamma, h: target, order: q, factors: [] })
      if (solved.x === null) return null
      steps += solved.steps
      digits.push(solved.x)
      residue += solved.x * q ** BigInt(k)
    }
    rows.push({ q, e, modulus: power, gamma, digits, residue })
    // x + modulus·t ≡ residue (mod q^e).
    const t = power === B1 ? B0 : mod((residue - x) * inverse(modulus, power)!, power)
    x += modulus * t
    modulus *= power
  }
  return { x, rows, steps }
}

// ---------------------------------------------------------------------------------------------------------------
// Protocolos

export type DiffieHellman = { A: bigint; B: bigint; keyA: bigint; keyB: bigint }

export const diffieHellman = (p: bigint, g: bigint, a: bigint, b: bigint): DiffieHellman => {
  const A = powMod(g, a, p)
  const B = powMod(g, b, p)
  return { A, B, keyA: powMod(B, a, p), keyB: powMod(A, b, p) }
}

export type Middle = { toBob: bigint; toAlice: bigint; withAlice: bigint; withBob: bigint; alice: bigint; bob: bigint }

// Eva sustituye gᵃ por g^a′ (hacia Bernardo) y gᵇ por g^b′ (hacia Alicia).
export function manInTheMiddle(p: bigint, g: bigint, a: bigint, b: bigint, a2: bigint, b2: bigint): Middle {
  const [A, B, toBob, toAlice] = [a, b, a2, b2].map((x) => powMod(g, x, p))
  return { toBob, toAlice, alice: powMod(toAlice, a, p), withAlice: powMod(A, b2, p), bob: powMod(toBob, b, p), withBob: powMod(B, a2, p) }
}

export type ElGamal = { h: bigint; c1: bigint; mask: bigint; c2: bigint; maskInverse: bigint; decrypted: bigint }

export function elGamal(p: bigint, g: bigint, secret: bigint, ephemeral: bigint, message: bigint): ElGamal {
  const h = powMod(g, secret, p)
  const c1 = powMod(g, ephemeral, p)
  const mask = powMod(h, ephemeral, p)
  const c2 = (message * mask) % p
  const maskInverse = inverse(powMod(c1, secret, p), p)!
  return { h, c1, mask, c2, maskInverse, decrypted: (c2 * maskInverse) % p }
}
