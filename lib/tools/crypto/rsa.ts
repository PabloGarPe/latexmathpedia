// RSA de libro de texto: claves, descifrado con el teorema chino, mensajes fijos y claves privadas parejas. Y la firma:
// de libro (con sus falsificaciones), con función resumen y con el relleno PKCS #1 v1.5.

import { gcd, mod } from "../discrete/modular.ts"
import { inverse } from "./dlog.ts"
import { digest } from "./hashes.ts"
import { bitLength, isProbablePrime, powMod } from "./primes.ts"
import type { Parsed } from "./bytes.ts"

const B0 = BigInt(0)
const B1 = BigInt(1)

export type RsaKeys = {
  p: bigint
  q: bigint
  e: bigint
  N: bigint
  phi: bigint
  d: bigint
  // Lo que se guarda para descifrar con el teorema chino.
  dp: bigint
  dq: bigint
  qInverse: bigint
  // γ = mcm(p − 1, q − 1) y el menor exponente que descifra.
  gamma: bigint
  dGamma: bigint
}

export function rsaKeys(p: bigint, q: bigint, e: bigint): Parsed<RsaKeys> {
  if (!isProbablePrime(p)) return { ok: false, error: `p = ${short(p)} no es primo.` }
  if (!isProbablePrime(q)) return { ok: false, error: `q = ${short(q)} no es primo.` }
  if (p === BigInt(2) || q === BigInt(2)) return { ok: false, error: "p y q tienen que ser impares." }
  if (p === q) return { ok: false, error: "p y q tienen que ser distintos." }
  const phi = (p - B1) * (q - B1)
  if (e < B1 || e >= phi) return { ok: false, error: "e tiene que estar entre 1 y φ(N)." }
  const d = gcd(e, phi) === B1 ? inverse(e, phi) : null
  if (d === null) return { ok: false, error: `e no es primo con φ(N): mcd = ${gcd(e, phi)}. Prueba con otro.` }
  const gamma = phi / gcd(p - B1, q - B1)
  return { ok: true, value: { p, q, e, N: p * q, phi, d, dp: d % (p - B1), dq: d % (q - B1), qInverse: inverse(q, p)!, gamma, dGamma: gamma === B1 ? B0 : inverse(e, gamma)! } }
}

export const short = (n: bigint) => {
  const text = String(n)
  return text.length > 24 ? `${text.slice(0, 10)}…${text.slice(-6)} (${text.length} cifras)` : text
}

export type CrtDecryption = { cp: bigint; cq: bigint; mp: bigint; mq: bigint; pInverse: bigint; m: bigint }

// M = M_p·q·inv(q, p) + M_q·p·inv(p, q) mod N, con los exponentes reducidos módulo p − 1 y q − 1.
export function decryptCrt(c: bigint, { p, q, N, dp, dq, qInverse }: RsaKeys): CrtDecryption {
  const cp = c % p
  const cq = c % q
  const mp = powMod(cp, dp, p)
  const mq = powMod(cq, dq, q)
  const pInverse = inverse(p, q)!
  return { cp, cq, mp, mq, pInverse, m: mod(mp * q * qInverse + mq * p * pInverse, N) }
}

// Mensajes que se cifran en sí mismos: (1 + mcd(e − 1, p − 1))·(1 + mcd(e − 1, q − 1)).
export const fixedCount = ({ e, p, q }: RsaKeys) => (B1 + gcd(e - B1, p - B1)) * (B1 + gcd(e - B1, q - B1))

export const MAX_LISTED = 20_000

export function fixedMessages({ N, e }: RsaKeys): number[] | null {
  if (N > BigInt(MAX_LISTED)) return null
  return Array.from({ length: Number(N) }, (_, m) => m).filter((m) => powMod(BigInt(m), e, N) === BigInt(m))
}

// Todos los exponentes menores que N que descifran: d_γ, d_γ + γ, d_γ + 2γ… Se listan como mucho `limit`.
export function pairedKeys({ N, gamma, dGamma }: RsaKeys, limit = 30): { total: bigint; first: bigint[] } {
  const total = (N - B1 - dGamma) / gamma + B1
  return { total, first: Array.from({ length: Number(total < BigInt(limit) ? total : BigInt(limit)) }, (_, i) => dGamma + BigInt(i) * gamma) }
}

// ---------------------------------------------------------------------------------------------------------------
// Firma

export function bigToBytes(value: bigint, length: number): number[] {
  const hex = value.toString(16).padStart(2 * length, "0")
  return hex.match(/../g)!.map((pair) => parseInt(pair, 16))
}
export const bytesToBig = (bytes: number[]) => BigInt(`0x${bytes.map((b) => b.toString(16).padStart(2, "0")).join("") || "0"}`)

export const modulusBytes = (N: bigint) => Math.ceil(bitLength(N) / 8)

// Resumen SHA-256 como número menor que N: con módulos pequeños se queda el resto (solo para jugar).
export const hashToNumber = (message: number[], N: bigint) => bytesToBig(digest("sha256", message)) % N

// Identificador ASN.1 de SHA-256 que va delante del resumen.
const SHA256_PREFIX = [0x30, 0x31, 0x30, 0x0d, 0x06, 0x09, 0x60, 0x86, 0x48, 0x01, 0x65, 0x03, 0x04, 0x02, 0x01, 0x05, 0x00, 0x04, 0x20]
export const MIN_PKCS_BYTES = 3 + 8 + SHA256_PREFIX.length + 32

export type Pkcs1 = { filler: number; prefix: number[]; hash: number[]; encoded: number[] }

// 00 01 FF…FF 00 ‖ identificador ‖ H(M), del tamaño del módulo.
export function pkcs1Encode(message: number[], length: number): Pkcs1 | null {
  if (length < MIN_PKCS_BYTES) return null
  const hash = digest("sha256", message)
  const filler = length - 3 - SHA256_PREFIX.length - hash.length
  return { filler, prefix: SHA256_PREFIX, hash, encoded: [0, 1, ...Array.from({ length: filler }, () => 0xff), 0, ...SHA256_PREFIX, ...hash] }
}
