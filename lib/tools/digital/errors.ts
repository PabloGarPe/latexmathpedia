// Detección y corrección de errores: paridad, suma de comprobación de Internet (RFC 1071), CRC y Hamming.

export const MAX_BITS = 256

export function parseBitString(text: string, max = MAX_BITS): { ok: true; bits: string } | { ok: false; error: string } {
  const clean = text.replace(/[\s_]/g, "")
  if (clean === "") return { ok: false, error: "Escribe algún bit." }
  if (!/^[01]+$/.test(clean)) return { ok: false, error: "Solo ceros y unos." }
  if (clean.length > max) return { ok: false, error: `Como mucho ${max} bits.` }
  return { ok: true, bits: clean }
}

export function parseHexBytes(text: string, max = 4096): { ok: true; bytes: number[] } | { ok: false; error: string } {
  const clean = text.replace(/0x/gi, "").replace(/[\s,:_-]/g, "")
  if (clean === "") return { ok: false, error: "Escribe algún byte en hexadecimal." }
  if (!/^[0-9a-fA-F]+$/.test(clean) || clean.length % 2 !== 0) return { ok: false, error: "Bytes en hexadecimal: dos dígitos por byte." }
  if (clean.length / 2 > max) return { ok: false, error: `Como mucho ${max} bytes.` }
  const bytes: number[] = []
  for (let i = 0; i < clean.length; i += 2) bytes.push(parseInt(clean.slice(i, i + 2), 16))
  return { ok: true, bytes }
}

// ── Paridad ─────────────────────────────────────────────────────────────────

export type ParityKind = "par" | "impar"

export const countOnes = (bits: string) => bits.split("").filter((b) => b === "1").length

/** Bit que hay que añadir para que el total de unos sea par (paridad par) o impar. */
export const parityBit = (bits: string, kind: ParityKind): 0 | 1 => ((countOnes(bits) + (kind === "impar" ? 1 : 0)) % 2) as 0 | 1

export const parityHolds = (bitsWithParity: string, kind: ParityKind) => countOnes(bitsWithParity) % 2 === (kind === "par" ? 0 : 1)

// ── Suma de comprobación de Internet ────────────────────────────────────────

export type ChecksumStep = { word: number; partial: number; carry: boolean; folded: number }

export const hex16 = (value: number) => value.toString(16).toUpperCase().padStart(4, "0")

/** Suma en complemento a 1 de palabras de 16 bits; un byte final suelto se completa con ceros. */
export function internetChecksum(bytes: number[]) {
  const words: number[] = []
  for (let i = 0; i < bytes.length; i += 2) words.push(bytes[i] * 256 + (i + 1 < bytes.length ? bytes[i + 1] : 0))
  const steps: ChecksumStep[] = []
  let sum = 0
  for (const word of words) {
    let partial = sum + word
    const carry = partial > 0xffff
    if (carry) partial = (partial & 0xffff) + 1
    steps.push({ word, partial: sum + word, carry, folded: partial })
    sum = partial
  }
  return { words, steps, sum, checksum: 0xffff - sum, padded: bytes.length % 2 === 1 }
}

/** Una cabecera (o segmento) con su suma de comprobación incluida es correcta cuando suma 0xFFFF. */
export const checksumVerifies = (bytes: number[]) => internetChecksum(bytes).sum === 0xffff

// ── CRC ─────────────────────────────────────────────────────────────────────

export const MAX_CRC_DATA = 128

/** Generador como bits (`1011`) o como polinomio (`x^3+x+1`, `x3+x+1`). */
export function parseGenerator(text: string): { ok: true; bits: string } | { ok: false; error: string } {
  const clean = text.trim().toLowerCase().replace(/\s/g, "")
  if (clean === "") return { ok: false, error: "Escribe el generador." }
  if (/^[01]+$/.test(clean)) {
    if (clean.length < 2) return { ok: false, error: "El generador necesita al menos grado 1." }
    if (clean[0] !== "1") return { ok: false, error: "El bit más significativo del generador debe ser 1." }
    if (clean.length > 33) return { ok: false, error: "Como mucho grado 32." }
    return { ok: true, bits: clean }
  }
  const terms = clean.replace(/-/g, "+").split("+").filter(Boolean)
  const exponents = new Set<number>()
  for (const term of terms) {
    const m = /^x(?:\^?(\d+))?$/.exec(term) ?? (term === "1" ? ["1", undefined] : null)
    if (!m) return { ok: false, error: "Escribe bits (1011) o un polinomio como x^3+x+1." }
    exponents.add(term === "1" ? 0 : m[1] === undefined ? 1 : Number(m[1]))
  }
  const degree = Math.max(...exponents)
  if (degree < 1 || degree > 32) return { ok: false, error: "El grado del generador debe estar entre 1 y 32." }
  return { ok: true, bits: Array.from({ length: degree + 1 }, (_, i) => (exponents.has(degree - i) ? "1" : "0")).join("") }
}

export const polynomialText = (bits: string) => {
  const degree = bits.length - 1
  const terms = bits
    .split("")
    .map((b, i) => (b === "1" ? degree - i : -1))
    .filter((e) => e >= 0)
    .map((e) => (e === 0 ? "1" : e === 1 ? "x" : `x^{${e}}`))
  return terms.join(" + ")
}

export type CrcStep = { index: number; window: string; xor: boolean; result: string }

const xorBits = (a: string, b: string) => a.split("").map((x, i) => (x === b[i] ? "0" : "1")).join("")

/** División módulo 2 de los datos seguidos de r ceros entre el generador (la de los libros: sin valor inicial ni reflejo). */
export function crcDivision(data: string, generator: string) {
  const r = generator.length - 1
  const work = (data + "0".repeat(r)).split("")
  const steps: CrcStep[] = []
  for (let i = 0; i < data.length; i++) {
    const window = work.slice(i, i + r + 1).join("")
    if (work[i] === "1") {
      const result = xorBits(window, generator)
      for (let j = 0; j <= r; j++) work[i + j] = result[j]
      steps.push({ index: i, window, xor: true, result })
    } else {
      steps.push({ index: i, window, xor: false, result: window })
    }
  }
  const remainder = work.slice(data.length).join("")
  return { remainder, codeword: data + remainder, steps, r }
}

/** Resto de dividir una palabra recibida entre el generador: cero si no se detecta error. */
export const crcRemainder = (word: string, generator: string) => {
  const work = word.split("")
  const r = generator.length - 1
  for (let i = 0; i + r < work.length; i++) {
    if (work[i] === "1") for (let j = 0; j <= r; j++) work[i + j] = work[i + j] === generator[j] ? "0" : "1"
  }
  return work.slice(work.length - r).join("")
}

export const CRC_PRESETS: { id: string; label: string; generator: string }[] = [
  { id: "crc3", label: "CRC-3 · x³ + x + 1", generator: "1011" },
  { id: "crc4", label: "CRC-4 (ITU) · x⁴ + x + 1", generator: "10011" },
  { id: "crc8", label: "CRC-8 · x⁸ + x² + x + 1", generator: "100000111" },
  { id: "crc16", label: "CRC-16 (CCITT) · x¹⁶ + x¹² + x⁵ + 1", generator: "10001000000100001" },
  { id: "crc32", label: "CRC-32 (Ethernet) · 0x04C11DB7", generator: "100000100110000010001110110110111" },
]

const CRC32_TABLE = (() => {
  const table: number[] = []
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table.push(c >>> 0)
  }
  return table
})()

/** CRC-32 tal y como lo calcula Ethernet para la FCS (registro inicial a unos, bits reflejados y salida negada). */
export function crc32(bytes: number[]): number {
  let c = 0xffffffff
  for (const byte of bytes) c = CRC32_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/** La FCS se transmite con el byte menos significativo del CRC primero. */
export const fcsBytes = (crc: number) => [0, 8, 16, 24].map((shift) => (crc >>> shift) & 255)

// ── Hamming ─────────────────────────────────────────────────────────────────

export const isPowerOfTwo = (n: number) => n > 0 && (n & (n - 1)) === 0
export const MAX_HAMMING_DATA = 57

/** Bits de paridad que hacen falta para `data` bits de datos: 2ʳ ≥ data + r + 1. */
export function parityCount(data: number) {
  let r = 1
  while (2 ** r < data + r + 1) r++
  return r
}

export type HammingCheck = { parity: number; covers: number[]; ones: number; ok: boolean }

/** Paridad par; las posiciones se numeran desde 1 de izquierda a derecha y las potencias de 2 son los bits de paridad. */
export function hammingEncode(data: string) {
  const r = parityCount(data.length)
  const n = data.length + r
  const word: number[] = new Array(n + 1).fill(0)
  let next = 0
  for (let pos = 1; pos <= n; pos++) if (!isPowerOfTwo(pos)) word[pos] = Number(data[next++])
  const checks: HammingCheck[] = []
  for (let k = 0; k < r; k++) {
    const parity = 2 ** k
    const covers: number[] = []
    for (let pos = 1; pos <= n; pos++) if (pos & parity) covers.push(pos)
    const ones = covers.filter((pos) => pos !== parity).reduce((sum, pos) => sum + word[pos], 0)
    word[parity] = ones % 2
    checks.push({ parity, covers, ones, ok: true })
  }
  return { r, n, codeword: word.slice(1).join(""), checks }
}

export function hammingDecode(received: string) {
  const n = received.length
  const word = [0, ...received.split("").map(Number)]
  const r = Math.floor(Math.log2(n)) + 1
  const checks: HammingCheck[] = []
  let syndrome = 0
  for (let k = 0; 2 ** k <= n; k++) {
    const parity = 2 ** k
    const covers: number[] = []
    for (let pos = 1; pos <= n; pos++) if (pos & parity) covers.push(pos)
    const ones = covers.reduce((sum, pos) => sum + word[pos], 0)
    const ok = ones % 2 === 0
    if (!ok) syndrome += parity
    checks.push({ parity, covers, ones, ok })
  }
  const corrected = word.slice()
  const errorAt = syndrome >= 1 && syndrome <= n ? syndrome : 0
  if (errorAt) corrected[errorAt] ^= 1
  const data = corrected
    .slice(1)
    .filter((_, i) => !isPowerOfTwo(i + 1))
    .join("")
  return { n, r, checks, syndrome, errorAt, impossible: syndrome > n, corrected: corrected.slice(1).join(""), data }
}

export const flipBit = (word: string, position: number) => word.split("").map((b, i) => (i === position - 1 ? (b === "1" ? "0" : "1") : b)).join("")
