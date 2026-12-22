// DES y 3DES con la traza de cada ronda. Los bloques son listas de bits (el bit 1 de la norma es el índice 0).

import { bytesToBits, toBits } from "./bytes.ts"

type Bits = number[]

const IP = [58, 50, 42, 34, 26, 18, 10, 2, 60, 52, 44, 36, 28, 20, 12, 4, 62, 54, 46, 38, 30, 22, 14, 6, 64, 56, 48, 40, 32, 24, 16, 8, 57, 49, 41, 33, 25, 17, 9, 1, 59, 51, 43, 35, 27, 19, 11, 3, 61, 53, 45, 37, 29, 21, 13, 5, 63, 55, 47, 39, 31, 23, 15, 7]
const FP = IP.map((_, i) => IP.indexOf(i + 1) + 1)
const E = [32, 1, 2, 3, 4, 5, 4, 5, 6, 7, 8, 9, 8, 9, 10, 11, 12, 13, 12, 13, 14, 15, 16, 17, 16, 17, 18, 19, 20, 21, 20, 21, 22, 23, 24, 25, 24, 25, 26, 27, 28, 29, 28, 29, 30, 31, 32, 1]
const P = [16, 7, 20, 21, 29, 12, 28, 17, 1, 15, 23, 26, 5, 18, 31, 10, 2, 8, 24, 14, 32, 27, 3, 9, 19, 13, 30, 6, 22, 11, 4, 25]
const PC1 = [57, 49, 41, 33, 25, 17, 9, 1, 58, 50, 42, 34, 26, 18, 10, 2, 59, 51, 43, 35, 27, 19, 11, 3, 60, 52, 44, 36, 63, 55, 47, 39, 31, 23, 15, 7, 62, 54, 46, 38, 30, 22, 14, 6, 61, 53, 45, 37, 29, 21, 13, 5, 28, 20, 12, 4]
const PC2 = [14, 17, 11, 24, 1, 5, 3, 28, 15, 6, 21, 10, 23, 19, 12, 4, 26, 8, 16, 7, 27, 20, 13, 2, 41, 52, 31, 37, 47, 55, 30, 40, 51, 45, 33, 48, 44, 49, 39, 56, 34, 53, 46, 42, 50, 36, 29, 32]
const SHIFTS = [1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1]

// Cada S-caja: 4 filas (bits extremos) de 16 columnas (bits internos), en hexadecimal.
const S = [
  "e4d12fb83a6c5907 0f74e2d1a6cb9538 41e8d62bfc973a50 fc8249175b3ea06d",
  "f18e6b34972dc05a 3d47f28ec01a69b5 0e7ba4d158c6932f d8a13f42b67c05e9",
  "a09e63f51dc7b428 d709346a285ecbf1 d6498f30b12c5ae7 1ad069874fe3b52c",
  "7de3069a1285bc4f d8b56f03472c1ae9 a690cb7df13e5284 3f06a1d8945bc72e",
  "2c417ab6853fd0e9 eb2c47d150fa3986 421bad78f9c5630e b8c71e2d6f09a453",
  "c1af92680d34e75b af427c9561de0b38 9ef528c3704a1db6 432c95fabe17608d",
  "4b2ef08d3c975a61 d0b7491ae35c2f86 14bdc37eaf680592 6bd814a7950fe23c",
  "d2846fb1a93e50c7 1fd8a374c56b0e92 7b419ce206adf358 21e74a8dfc90356b",
].map((box) => box.split(" "))

export const permute = (bits: Bits, table: number[]) => table.map((i) => bits[i - 1])
const xor = (a: Bits, b: Bits) => a.map((x, i) => x ^ b[i])
const rotate = (bits: Bits, n: number) => [...bits.slice(n), ...bits.slice(0, n)]

export const bitsOf = (bytes: number[]): Bits => Array.from(bytesToBits(bytes), Number)
export const bytesOf = (bits: Bits) => Array.from({ length: bits.length / 8 }, (_, i) => parseInt(bits.slice(8 * i, 8 * i + 8).join(""), 2))
export const hexOf = (bits: Bits) => bits.join("").match(/.{4}/g)!.map((n) => parseInt(n, 2).toString(16)).join("")

// S-caja `box` (de 0 a 7) sobre 6 bits.
export function sbox(box: number, six: Bits): { row: number; column: number; value: number } {
  const row = six[0] * 2 + six[5]
  const column = parseInt(six.slice(1, 5).join(""), 2)
  return { row, column, value: parseInt(S[box][row][column], 16) }
}

export type RoundKey = { shift: number; c: Bits; d: Bits; key: Bits }

export function keySchedule(key: number[]): RoundKey[] {
  const kept = permute(bitsOf(key), PC1)
  let c = kept.slice(0, 28)
  let d = kept.slice(28)
  return SHIFTS.map((shift) => {
    c = rotate(c, shift)
    d = rotate(d, shift)
    return { shift, c, d, key: permute([...c, ...d], PC2) }
  })
}

export type DesRound = { left: Bits; right: Bits; key: Bits; expanded: Bits; mixed: Bits; boxes: { input: Bits; row: number; column: number; value: number }[]; f: Bits; nextLeft: Bits; nextRight: Bits }

export type DesTrace = { initial: Bits; rounds: DesRound[]; preOutput: Bits; output: number[] }

export function des(block: number[], key: number[], decrypt = false): DesTrace {
  const schedule = keySchedule(key).map((k) => k.key)
  if (decrypt) schedule.reverse()
  const initial = permute(bitsOf(block), IP)
  let left = initial.slice(0, 32)
  let right = initial.slice(32)
  const rounds = schedule.map((roundKey): DesRound => {
    const expanded = permute(right, E)
    const mixed = xor(expanded, roundKey)
    const boxes = Array.from({ length: 8 }, (_, i) => {
      const input = mixed.slice(6 * i, 6 * i + 6)
      return { input, ...sbox(i, input) }
    })
    const f = permute(Array.from(boxes.map((b) => toBits(b.value, 4)).join(""), Number), P)
    const round = { left, right, key: roundKey, expanded, mixed, boxes, f, nextLeft: right, nextRight: xor(left, f) }
    left = round.nextLeft
    right = round.nextRight
    return round
  })
  // Tras la última ronda las mitades no se cruzan: así el descifrado es el mismo circuito con las claves al revés.
  const preOutput = [...right, ...left]
  return { initial, rounds, preOutput, output: bytesOf(permute(preOutput, FP)) }
}

export type TripleStage = { label: string; key: number[]; output: number[] }

// 3DES en modo EDE con 16 bytes de clave (K₁ = K₃) o 24.
export function tripleDes(block: number[], key: number[], decrypt = false): TripleStage[] {
  const keys = [key.slice(0, 8), key.slice(8, 16), key.length === 24 ? key.slice(16) : key.slice(0, 8)]
  const order = decrypt ? [2, 1, 0] : [0, 1, 2]
  let data = block
  return order.map((i, step) => {
    const inverse = (step === 1) !== decrypt
    data = des(data, keys[i], inverse).output
    return { label: `${inverse ? "D" : "E"}(K${"₁₂₃"[i]}, ·)`, key: keys[i], output: data }
  })
}

// Bytes de la clave con paridad par (el DES pide impar en cada byte: el 8.º bit no se usa para cifrar).
export const badParity = (key: number[]) => key.flatMap((b, i) => (toBits(b, 8).replace(/0/g, "").length % 2 ? [] : [i]))
