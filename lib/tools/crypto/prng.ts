// Generadores pseudoaleatorios de los apuntes: congruencia lineal, Blum-Blum-Shub, RC4 y ChaCha20.

import type { Bit } from "./lfsr.ts"

export type Recurrence = { states: number[]; bits: Bit[]; preperiod: number; period: number | null }

export const MAX_MODULUS = 1_000_000
const SEARCH = 2_000_000

// xᵢ₊₁ = g(xᵢ) mod N, quedándose con el bit menos significativo de cada xᵢ. Período por el algoritmo de Brent.
export function recurrence(g: (x: number) => number, seed: number, length: number): Recurrence {
  const states: number[] = []
  let x = seed
  for (let i = 0; i < length; i++) {
    x = g(x)
    states.push(x)
  }
  let power = 1
  let period = 1
  let slow = g(seed)
  let fast = g(slow)
  let steps = 0
  while (slow !== fast) {
    if (power === period) {
      slow = fast
      power *= 2
      period = 0
    }
    fast = g(fast)
    period++
    if (++steps > SEARCH) return { states, bits: states.map((s) => (s % 2) as Bit), preperiod: 0, period: null }
  }
  let a = g(seed)
  let b = a
  for (let i = 0; i < period; i++) b = g(b)
  let preperiod = 0
  while (a !== b) {
    a = g(a)
    b = g(b)
    preperiod++
  }
  return { states, bits: states.map((s) => (s % 2) as Bit), preperiod, period }
}

export const lcg = (a: number, c: number, n: number) => (x: number) => (a * x + c) % n
export const bbs = (n: number) => (x: number) => (x * x) % n

// Con tres salidas seguidas de una congruencia lineal de módulo primo conocido se despejan a y c.
export function crackLcg(x: [number, number, number], n: number, inverse: (a: number, n: number) => number | null): { a: number; c: number } | null {
  const mod = (v: number) => ((v % n) + n) % n
  const inv = inverse(mod(x[1] - x[0]), n)
  if (inv === null) return null
  const a = mod(mod(x[2] - x[1]) * inv)
  return { a, c: mod(x[1] - a * x[0]) }
}

export type Rc4 = { box: number[]; keystream: number[]; trace: { i: number; j: number; swapped: [number, number]; index: number; byte: number }[] }

export function rc4(key: number[], length: number): Rc4 {
  const S = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 0, j = 0; i < 256; i++) {
    j = (j + S[i] + key[i % key.length]) & 255
    ;[S[i], S[j]] = [S[j], S[i]]
  }
  const box = [...S]
  const keystream: number[] = []
  const trace: Rc4["trace"] = []
  for (let n = 0, i = 0, j = 0; n < length; n++) {
    i = (i + 1) & 255
    j = (j + S[i]) & 255
    ;[S[i], S[j]] = [S[j], S[i]]
    const index = (S[i] + S[j]) & 255
    keystream.push(S[index])
    if (trace.length < 32) trace.push({ i, j, swapped: [S[i], S[j]], index, byte: S[index] })
  }
  return { box, keystream, trace }
}

const rotl = (x: number, n: number) => ((x << n) | (x >>> (32 - n))) >>> 0
const words = (bytes: number[]) => Array.from({ length: bytes.length / 4 }, (_, i) => (bytes[4 * i] | (bytes[4 * i + 1] << 8) | (bytes[4 * i + 2] << 16) | (bytes[4 * i + 3] << 24)) >>> 0)

export type ChaChaBlock = { initial: number[]; mixed: number[]; output: number[]; keystream: number[] }

// Un bloque de ChaCha20 (RFC 8439): clave de 32 bytes, contador de 32 bits y nonce de 12 bytes.
export function chachaBlock(key: number[], counter: number, nonce: number[]): ChaChaBlock {
  const initial = [0x61707865, 0x3320646e, 0x79622d32, 0x6b206574, ...words(key), counter >>> 0, ...words(nonce)]
  const s = [...initial]
  const quarter = (a: number, b: number, c: number, d: number) => {
    s[a] = (s[a] + s[b]) >>> 0
    s[d] = rotl(s[d] ^ s[a], 16)
    s[c] = (s[c] + s[d]) >>> 0
    s[b] = rotl(s[b] ^ s[c], 12)
    s[a] = (s[a] + s[b]) >>> 0
    s[d] = rotl(s[d] ^ s[a], 8)
    s[c] = (s[c] + s[d]) >>> 0
    s[b] = rotl(s[b] ^ s[c], 7)
  }
  for (let round = 0; round < 10; round++) {
    for (let c = 0; c < 4; c++) quarter(c, c + 4, c + 8, c + 12)
    for (let c = 0; c < 4; c++) quarter(c, 4 + ((c + 1) % 4), 8 + ((c + 2) % 4), 12 + ((c + 3) % 4))
  }
  const output = s.map((x, i) => (x + initial[i]) >>> 0)
  return { initial, mixed: s, output, keystream: output.flatMap((w) => [w & 255, (w >>> 8) & 255, (w >>> 16) & 255, w >>> 24]) }
}

export function chacha20(key: number[], nonce: number[], length: number, counter = 1): number[] {
  return Array.from({ length: Math.ceil(length / 64) }, (_, i) => chachaBlock(key, counter + i, nonce).keystream).flat().slice(0, length)
}

export type StatTest = { label: string; count: number; expected: number; margin: number; passes: boolean }

// Los dos tests de los apuntes: los unos y los ceros distan menos de 10√n, y las parejas 00 distan menos de 10√n de n/4.
export function statisticalTests(bits: Bit[]): StatTest[] {
  const n = bits.length
  const margin = 10 * Math.sqrt(n)
  const ones = bits.filter(Boolean).length
  const pairs = bits.slice(1).filter((b, i) => !b && !bits[i]).length
  return [
    { label: "|unos − ceros| < 10√n", count: Math.abs(2 * ones - n), expected: 0, margin, passes: Math.abs(2 * ones - n) < margin },
    { label: "|parejas 00 − n/4| < 10√n", count: pairs, expected: n / 4, margin, passes: Math.abs(pairs - n / 4) < margin },
  ]
}
