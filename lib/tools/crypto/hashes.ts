// Funciones resumen: MD5, SHA-1, SHA-2 y SHA-3 de `@noble/hashes`, la cadena de Merkle-Damgård de SHA-256 (función de
// compresión propia, para enseñar los valores intermedios), HMAC paso a paso y la paradoja del cumpleaños.

import { md5, sha1 } from "@noble/hashes/legacy.js"
import { sha224, sha256, sha384, sha512 } from "@noble/hashes/sha2.js"
import { sha3_256, sha3_512 } from "@noble/hashes/sha3.js"
import { xorBytes } from "./bytes.ts"

// `block`: bytes del bloque que procesa la función de compresión (el del relleno de HMAC).
export const HASHES = [
  { value: "md5", label: "MD5", bits: 128, block: 64, status: "Rota: hay colisiones desde 2004.", run: md5 },
  { value: "sha1", label: "SHA-1", bits: 160, block: 64, status: "Rota: colisión publicada en 2017.", run: sha1 },
  { value: "sha224", label: "SHA-224", bits: 224, block: 64, status: "SHA-2, recomendada.", run: sha224 },
  { value: "sha256", label: "SHA-256", bits: 256, block: 64, status: "SHA-2, recomendada.", run: sha256 },
  { value: "sha384", label: "SHA-384", bits: 384, block: 128, status: "SHA-2, recomendada.", run: sha384 },
  { value: "sha512", label: "SHA-512", bits: 512, block: 128, status: "SHA-2, recomendada.", run: sha512 },
  { value: "sha3-256", label: "SHA3-256", bits: 256, block: 136, status: "SHA-3 (Keccak), estándar desde 2015.", run: sha3_256 },
  { value: "sha3-512", label: "SHA3-512", bits: 512, block: 72, status: "SHA-3 (Keccak), estándar desde 2015.", run: sha3_512 },
] as const
export type HashId = (typeof HASHES)[number]["value"]

export const hashInfo = (id: string) => HASHES.find((h) => h.value === id) ?? HASHES[3]
export const digest = (id: HashId, bytes: number[]): number[] => Array.from(hashInfo(id).run(Uint8Array.from(bytes)))

export type Hmac = { key: number[]; hashedKey: boolean; inner: number[]; outer: number[]; innerDigest: number[]; tag: number[] }

// T = H(K ⊕ opad ‖ H(K ⊕ ipad ‖ M)), con K completada con ceros hasta el tamaño de bloque (o resumida si no cabe).
export function hmac(id: HashId, key: number[], message: number[]): Hmac {
  const { block } = hashInfo(id)
  const hashedKey = key.length > block
  const short = hashedKey ? digest(id, key) : key
  const full = [...short, ...Array.from({ length: block - short.length }, () => 0)]
  const inner = xorBytes(full, full.map(() => 0x36))
  const outer = xorBytes(full, full.map(() => 0x5c))
  const innerDigest = digest(id, [...inner, ...message])
  return { key: full, hashedKey, inner, outer, innerDigest, tag: digest(id, [...outer, ...innerDigest]) }
}

// ---------------------------------------------------------------------------------------------------------------
// Merkle-Damgård con SHA-256

const isPrime = (n: number) => {
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false
  return true
}
const PRIMES = Array.from({ length: 310 }, (_, i) => i + 2).filter(isPrime).slice(0, 64)

// Los 32 primeros bits de la parte decimal de ᵏ√p, exactos: ⌊ᵏ√(p·2³²ᵏ)⌋ mod 2³².
function fractionalRoot(p: number, k: number): number {
  const target = BigInt(p) << BigInt(32 * k)
  let low = BigInt(0)
  let high = BigInt(1) << BigInt(40)
  while (low < high) {
    const middle = (low + high + BigInt(1)) >> BigInt(1)
    if (middle ** BigInt(k) <= target) low = middle
    else high = middle - BigInt(1)
  }
  return Number(low & BigInt(0xffffffff))
}

const K = PRIMES.map((p) => fractionalRoot(p, 3))
export const SHA256_IV = PRIMES.slice(0, 8).map((p) => fractionalRoot(p, 2))

const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n))

export function compress(state: number[], block: number[]): number[] {
  const w = Array.from({ length: 16 }, (_, i) => (block[4 * i] << 24) | (block[4 * i + 1] << 16) | (block[4 * i + 2] << 8) | block[4 * i + 3])
  for (let i = 16; i < 64; i++) {
    const a = w[i - 15]
    const b = w[i - 2]
    w[i] = (w[i - 16] + (rotr(a, 7) ^ rotr(a, 18) ^ (a >>> 3)) + w[i - 7] + (rotr(b, 17) ^ rotr(b, 19) ^ (b >>> 10))) | 0
  }
  let [a, b, c, d, e, f, g, h] = state
  for (let i = 0; i < 64; i++) {
    const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0
    const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0
    ;[h, g, f, e, d, c, b, a] = [g, f, e, (d + t1) | 0, c, b, a, (t1 + t2) | 0]
  }
  return [a, b, c, d, e, f, g, h].map((x, i) => (x + state[i]) >>> 0)
}

const wordBytes = (state: number[]) => state.flatMap((w) => [w >>> 24, (w >>> 16) & 255, (w >>> 8) & 255, w & 255])

// Relleno 100…0 ‖ longitud: un bit 1, ceros y la longitud del mensaje en bits (64 bits).
export function merklePad(message: number[]): number[] {
  const result = [...message, 0x80]
  while (result.length % 64 !== 56) result.push(0)
  const bits = message.length * 8
  return [...result, 0, 0, 0, Math.floor(bits / 2 ** 32), (bits >>> 24) & 255, (bits >>> 16) & 255, (bits >>> 8) & 255, bits & 255]
}

export function merkleDamgard(message: number[]): { iv: number[]; blocks: { block: number[]; state: number[] }[] } {
  const padded = merklePad(message)
  let state = SHA256_IV
  const blocks = Array.from({ length: padded.length / 64 }, (_, i) => {
    const block = padded.slice(64 * i, 64 * i + 64)
    state = compress(state, block)
    return { block, state: wordBytes(state) }
  })
  return { iv: wordBytes(SHA256_IV), blocks }
}

// ---------------------------------------------------------------------------------------------------------------
// Paradoja del cumpleaños

// P(alguna coincidencia) al elegir w valores entre B: 1 − ∏(1 − i/B), con logaritmos para no perder precisión.
export function collisionProbability(w: number, B: number): number {
  if (w > B) return 1
  if (w > 200_000) return -Math.expm1(-(w * (w - 1)) / (2 * B))
  let log = 0
  for (let i = 1; i < w; i++) log += Math.log1p(-i / B)
  return -Math.expm1(log)
}

// Cuántos valores hacen falta para llegar a la probabilidad p.
export function valuesNeeded(p: number, B: number): number {
  let low = 1
  let high = 2
  while (collisionProbability(high, B) < p) high *= 2
  while (low < high) {
    const middle = Math.floor((low + high) / 2)
    if (collisionProbability(middle, B) >= p) high = middle
    else low = middle + 1
  }
  return low
}

export const MAX_ATTACK_BITS = 28

export type Collision = { first: string; second: string; prefix: string; tries: number; digests: [number[], number[]] }

// Ataque genérico a los `bits` primeros bits de SHA-256: mensajes numerados hasta que dos coinciden.
export function findCollision(bits: number, prefix: string): Collision {
  const seen = new Map<number, number>()
  const text = (i: number) => `${prefix}${i}`
  const hash = (i: number) => digest("sha256", Array.from(new TextEncoder().encode(text(i))))
  for (let i = 0; ; i++) {
    const h = hash(i)
    const short = (((h[0] << 24) | (h[1] << 16) | (h[2] << 8) | h[3]) >>> 0) >>> (32 - bits)
    const before = seen.get(short)
    if (before !== undefined) return { first: text(before), second: text(i), prefix: short.toString(2).padStart(bits, "0"), tries: i + 1, digests: [hash(before), h] }
    seen.set(short, i)
  }
}
