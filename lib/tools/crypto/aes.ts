// AES-128, 192 y 256 con el estado tras cada transformación, y la S-caja calculada (inverso en 𝔽₂₅₆ y aplicación afín).
// El estado son 16 bytes por columnas: la casilla (fila r, columna c) es el byte r + 4c.

import { toBits } from "./bytes.ts"

const POLY = 0x11b

export function gmul(a: number, b: number): number {
  let result = 0
  for (let i = 0; i < 8; i++) {
    if (b & 1) result ^= a
    b >>= 1
    a <<= 1
    if (a & 0x100) a ^= POLY
  }
  return result
}

export function ginv(a: number): number {
  if (!a) return 0
  let result = 1
  // a²⁵⁴ = a⁻¹ en el grupo multiplicativo de orden 255.
  for (let i = 0; i < 254; i++) result = gmul(result, a)
  return result
}

const rotl8 = (x: number, n: number) => ((x << n) | (x >> (8 - n))) & 255

export function sboxSteps(byte: number): { inverse: number; affine: number } {
  const b = ginv(byte)
  return { inverse: b, affine: b ^ rotl8(b, 1) ^ rotl8(b, 2) ^ rotl8(b, 3) ^ rotl8(b, 4) ^ 0x63 }
}

export const SBOX = Array.from({ length: 256 }, (_, x) => sboxSteps(x).affine)
const INV_SBOX = SBOX.reduce<number[]>((inverse, y, x) => {
  inverse[y] = x
  return inverse
}, [])

export type KeyWord = { index: number; previous: number[]; transformed: number[] | null; rcon: number | null; word: number[] }

export function expandKey(key: number[]): { words: KeyWord[]; roundKeys: number[][]; rounds: number } {
  const nk = key.length / 4
  const rounds = nk + 6
  const words: KeyWord[] = Array.from({ length: nk }, (_, i) => ({ index: i, previous: [], transformed: null, rcon: null, word: key.slice(4 * i, 4 * i + 4) }))
  let constant = 1
  for (let i = nk; i < 4 * (rounds + 1); i++) {
    const previous = words[i - 1].word
    let transformed: number[] | null = null
    let rcon: number | null = null
    if (i % nk === 0) {
      transformed = [...previous.slice(1), previous[0]].map((b) => SBOX[b])
      transformed[0] ^= constant
      rcon = constant
      constant = gmul(constant, 2)
    } else if (nk > 6 && i % nk === 4) transformed = previous.map((b) => SBOX[b])
    words.push({ index: i, previous, transformed, rcon, word: words[i - nk].word.map((b, j) => b ^ (transformed ?? previous)[j]) })
  }
  return { words, rounds, roundKeys: Array.from({ length: rounds + 1 }, (_, r) => words.slice(4 * r, 4 * r + 4).flatMap((w) => w.word)) }
}

const shiftRows = (s: number[], direction: 1 | -1) => s.map((_, i) => s[(i % 4) + 4 * (((Math.floor(i / 4) + direction * (i % 4)) % 4 + 4) % 4)])
const mixColumns = (s: number[], row: number[]) => s.map((_, i) => [0, 1, 2, 3].reduce((t, k) => t ^ gmul(s[4 * Math.floor(i / 4) + k], row[(k - (i % 4) + 4) % 4]), 0))
const addKey = (s: number[], k: number[]) => s.map((b, i) => b ^ k[i])

export type AesStep = { round: number; name: string; state: number[]; key?: number[] }

export function aesTrace(block: number[], key: number[], decrypt = false): { steps: AesStep[]; output: number[]; rounds: number } {
  const { roundKeys, rounds } = expandKey(key)
  const steps: AesStep[] = [{ round: 0, name: decrypt ? "Texto cifrado" : "Texto en claro", state: block }]
  let state = block
  const push = (round: number, name: string, next: number[], used?: number[]) => {
    state = next
    steps.push({ round, name, state, key: used })
  }
  if (!decrypt) {
    push(0, "AddRoundKey", addKey(state, roundKeys[0]), roundKeys[0])
    for (let r = 1; r <= rounds; r++) {
      push(r, "SubBytes", state.map((b) => SBOX[b]))
      push(r, "ShiftRows", shiftRows(state, 1))
      if (r < rounds) push(r, "MixColumns", mixColumns(state, [2, 3, 1, 1]))
      push(r, "AddRoundKey", addKey(state, roundKeys[r]), roundKeys[r])
    }
  } else {
    push(0, "AddRoundKey", addKey(state, roundKeys[rounds]), roundKeys[rounds])
    for (let r = 1; r <= rounds; r++) {
      push(r, "InvShiftRows", shiftRows(state, -1))
      push(r, "InvSubBytes", state.map((b) => INV_SBOX[b]))
      push(r, "AddRoundKey", addKey(state, roundKeys[rounds - r]), roundKeys[rounds - r])
      if (r < rounds) push(r, "InvMixColumns", mixColumns(state, [14, 11, 13, 9]))
    }
  }
  return { steps, output: state, rounds }
}

// Cifrado de muchos bloques con la misma clave, sin guardar la traza.
export function aesCipher(key: number[]): { encrypt: (block: number[]) => number[]; decrypt: (block: number[]) => number[] } {
  const { roundKeys, rounds } = expandKey(key)
  return {
    encrypt(block) {
      let s = addKey(block, roundKeys[0])
      for (let r = 1; r <= rounds; r++) {
        s = shiftRows(s.map((b) => SBOX[b]), 1)
        if (r < rounds) s = mixColumns(s, [2, 3, 1, 1])
        s = addKey(s, roundKeys[r])
      }
      return s
    },
    decrypt(block) {
      let s = addKey(block, roundKeys[rounds])
      for (let r = 1; r <= rounds; r++) {
        s = addKey(shiftRows(s, -1).map((b) => INV_SBOX[b]), roundKeys[rounds - r])
        if (r < rounds) s = mixColumns(s, [14, 11, 13, 9])
      }
      return s
    },
  }
}

// Un byte como polinomio de 𝔽₂₅₆.
export const bytePolynomial = (byte: number) => Array.from(toBits(byte, 8)).flatMap((b, i) => (b === "1" ? [i === 7 ? "1" : i === 6 ? "x" : `x^{${7 - i}}`] : [])).join("+") || "0"
