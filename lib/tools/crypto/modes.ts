// Modos de operación sobre AES (ECB, CBC, CTR y OFB), relleno, propagación de errores, MAC a partir de un cifrado en
// bloque (CBC-MAC, ECBC-MAC, cascada y NMAC) con su falsificación por extensión, y cifrado autenticado.

import { aesCipher } from "./aes.ts"
import { xorBytes } from "./bytes.ts"

export const BLOCK = 16

export const MODES = [
  { value: "ecb", label: "ECB (libro de códigos)" },
  { value: "cbc", label: "CBC (encadenado)" },
  { value: "ctr", label: "CTR (contador)" },
  { value: "ofb", label: "OFB (realimentación de la salida)" },
] as const
export type ModeId = (typeof MODES)[number]["value"]

export const splitBlocks = (bytes: number[]) => Array.from({ length: Math.ceil(bytes.length / BLOCK) }, (_, i) => bytes.slice(i * BLOCK, (i + 1) * BLOCK))

// Relleno de los apuntes (PKCS #7): s bytes de valor s; si el último bloque está completo se añade otro entero.
export function pad(bytes: number[]): number[] {
  const s = BLOCK - (bytes.length % BLOCK)
  return [...bytes, ...Array.from({ length: s }, () => s)]
}

export function unpad(bytes: number[]): number[] | null {
  const s = bytes[bytes.length - 1]
  if (!bytes.length || bytes.length % BLOCK || s < 1 || s > BLOCK || bytes.slice(-s).some((b) => b !== s)) return null
  return bytes.slice(0, -s)
}

// IV + i como entero de 128 bits.
export function counterBlock(iv: number[], i: number): number[] {
  const block = [...iv]
  let carry = i
  for (let k = BLOCK - 1; k >= 0 && carry; k--) {
    carry += block[k]
    block[k] = carry & 255
    carry = Math.floor(carry / 256)
  }
  return block
}

export type ModeRow = { plain: number[]; cipherInput: number[]; cipherOutput: number[]; cipher: number[] }

export const needsPadding = (mode: ModeId) => mode === "ecb" || mode === "cbc"

export function encryptMode(mode: ModeId, message: number[], key: number[], iv: number[]): { rows: ModeRow[]; cipher: number[] } {
  const { encrypt } = aesCipher(key)
  let previous = iv
  const rows = splitBlocks(needsPadding(mode) ? pad(message) : message).map((plain, i): ModeRow => {
    const input = mode === "ecb" ? plain : mode === "cbc" ? xorBytes(plain, previous) : mode === "ctr" ? counterBlock(iv, i) : previous
    const output = encrypt(input)
    const cipher = needsPadding(mode) ? output : xorBytes(plain, output)
    previous = mode === "ofb" ? output : cipher
    return { plain, cipherInput: input, cipherOutput: output, cipher }
  })
  return { rows, cipher: rows.flatMap((r) => r.cipher) }
}

// Descifra sin quitar el relleno (para poder enseñar un relleno estropeado).
export function decryptMode(mode: ModeId, cipher: number[], key: number[], iv: number[]): number[] {
  const { encrypt, decrypt } = aesCipher(key)
  let previous = iv
  return splitBlocks(cipher).flatMap((block, i) => {
    if (mode === "ecb") return decrypt(block)
    if (mode === "cbc") {
      const plain = xorBytes(decrypt(block), previous)
      previous = block
      return plain
    }
    const stream = encrypt(mode === "ctr" ? counterBlock(iv, i) : previous)
    previous = stream
    return xorBytes(block, stream)
  })
}

export const flipBit = (bytes: number[], bit: number) => bytes.map((b, i) => (i === Math.floor(bit / 8) ? b ^ (128 >> (bit % 8)) : b))

// Dibujo de 16×16 casillas (una por bloque) para ver que ECB deja la silueta: cada casilla es un bloque de un color.
export const PICTURE = [
  "................", ".....######.....", "...##########...", "..############..", "..###..##..###..", ".####..##..####.", ".##############.", ".##############.",
  ".##.########.##.", ".###.######.###.", "..###......###..", "..############..", "...##########...", ".....######.....", "................", "................",
]

export function encryptPicture(mode: ModeId, key: number[], iv: number[]): number[] {
  const bytes = PICTURE.flatMap((row) => [...row].flatMap((c) => Array.from({ length: BLOCK }, () => (c === "#" ? 0x33 : 0xee))))
  return encryptMode(mode, bytes, key, iv).rows.slice(0, 256).map((row) => row.cipher[0])
}

// ---------------------------------------------------------------------------------------------------------------
// MAC

export const MACS = [
  { value: "cbc", label: "CBC «a secas»" },
  { value: "ecbc", label: "ECBC-MAC (dos claves)" },
  { value: "cascada", label: "Cascada" },
  { value: "nmac", label: "NMAC (dos claves)" },
] as const
export type MacId = (typeof MACS)[number]["value"]

const ZERO = Array.from({ length: BLOCK }, () => 0)

// Relleno 100…0 de los apuntes: siempre se añade, para que dos mensajes distintos no acaben iguales.
export function padOneZeros(bytes: number[]): number[] {
  const result = [...bytes, 0x80]
  while (result.length % BLOCK) result.push(0)
  return result
}

// La marca de unos bloques ya rellenos. En CBC y ECBC el vector inicial es fijo (ceros).
export function macBlocks(id: MacId, blocks: number[][], key: number[], key2: number[]): { chain: number[][]; tag: number[] } {
  const chain: number[][] = []
  let state = id === "cbc" || id === "ecbc" ? ZERO : key
  for (const block of blocks) {
    state = id === "cbc" || id === "ecbc" ? aesCipher(key).encrypt(xorBytes(state, block)) : aesCipher(state).encrypt(block)
    chain.push(state)
  }
  return { chain, tag: id === "ecbc" || id === "nmac" ? aesCipher(key2).encrypt(state) : state }
}

export type Forgery = { blocks: number[][]; claimed: number[]; real: number[]; valid: boolean; how: string }

// Falsificación por extensión a partir de (M, T), sin la clave. En CBC: M ‖ (M₁ ⊕ T) sigue teniendo marca T cuando M es
// de un bloque. En cascada: la marca de M ‖ W es E(T, W). Con la segunda clave ninguna de las dos funciona.
export function forge(id: MacId, blocks: number[][], tag: number[], extension: number[], key: number[], key2: number[]): Forgery {
  const cascade = id === "cascada" || id === "nmac"
  const forged = cascade ? [...blocks, extension] : [...blocks, xorBytes(blocks[0], tag), ...blocks.slice(1)]
  const claimed = cascade ? aesCipher(tag).encrypt(extension) : tag
  const real = macBlocks(id, forged, key, key2).tag
  return { blocks: forged, claimed, real, valid: claimed.every((b, i) => b === real[i]), how: cascade ? "T′ = E(T, W)" : "M ‖ (M₁ ⊕ T) ‖ M₂… con la misma marca T" }
}

// ---------------------------------------------------------------------------------------------------------------
// Cifrado autenticado

export const COMPOSITIONS = [
  { value: "etm", label: "Primero cifrar, luego MAC (encrypt-then-MAC)" },
  { value: "mte", label: "Primero MAC, luego cifrar (MAC-then-encrypt)" },
  { value: "eam", label: "Cifrar y MAC (encrypt-and-MAC)" },
  { value: "sin", label: "Sin autenticar (solo CBC)" },
] as const
export type CompositionId = (typeof COMPOSITIONS)[number]["value"]

export type Sealed = { iv: number[]; body: number[]; tag: number[] }

const mac = (bytes: number[], key: number[]) => macBlocks("ecbc", splitBlocks(padOneZeros(bytes)), key, key.map((b) => b ^ 0xff)).tag

export function seal(id: CompositionId, message: number[], ke: number[], km: number[], iv: number[]): Sealed {
  if (id === "mte") return { iv, body: encryptMode("cbc", [...message, ...mac(message, km)], ke, iv).cipher, tag: [] }
  const body = encryptMode("cbc", message, ke, iv).cipher
  return { iv, body, tag: id === "sin" ? [] : mac(id === "etm" ? [...iv, ...body] : message, km) }
}

const same = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => x === b[i])

export type Opened = { message: number[] | null; reason: string; decrypted: boolean }

export function open(id: CompositionId, sealed: Sealed, ke: number[], km: number[]): Opened {
  if (id === "etm" && !same(mac([...sealed.iv, ...sealed.body], km), sealed.tag)) return { message: null, reason: "La marca del cifrado no coincide: se rechaza sin descifrar.", decrypted: false }
  const plain = unpad(decryptMode("cbc", sealed.body, ke, sealed.iv))
  if (!plain) return { message: null, reason: "El relleno no es válido: se rechaza, pero ya se ha descifrado (y si ese error se distingue de los demás, filtra información).", decrypted: true }
  if (id === "sin") return { message: plain, reason: "Nada comprueba la integridad: se acepta lo que salga.", decrypted: true }
  if (id === "etm") return { message: plain, reason: "La marca coincide y se descifra.", decrypted: true }
  const message = id === "mte" ? plain.slice(0, -BLOCK) : plain
  const tag = id === "mte" ? plain.slice(-BLOCK) : sealed.tag
  if (plain.length < (id === "mte" ? BLOCK : 0) || !same(mac(message, km), tag)) return { message: null, reason: "Se descifra y la marca del mensaje no coincide: se rechaza.", decrypted: true }
  return { message, reason: "Se descifra y la marca del mensaje coincide.", decrypted: true }
}
