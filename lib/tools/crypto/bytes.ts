// Lectura y escritura de bytes (texto UTF-8, hexadecimal, bits) comunes a las herramientas de criptografía.

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export const toHex = (bytes: ArrayLike<number>) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")

// Hexadecimal en grupos de `size` bytes, para leerlo.
export const hexGroups = (bytes: ArrayLike<number>, size = 4) => toHex(bytes).match(new RegExp(`.{1,${size * 2}}`, "g"))?.join(" ") ?? ""

export const toBits = (value: number, length: number) => value.toString(2).padStart(length, "0")

export const bytesToBits = (bytes: ArrayLike<number>) => Array.from(bytes, (b) => toBits(b, 8)).join("")

export const utf8 = (text: string) => Array.from(new TextEncoder().encode(text))

// Texto legible de unos bytes: lo que no sea ASCII imprimible sale como «·» si no es UTF-8 válido.
export function readable(bytes: number[]): string {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(bytes))
    return text.replace(/[\u0000-\u001f\u007f]/g, "·")
  } catch {
    return bytes.map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : "·")).join("")
  }
}

export const xorBytes = (a: number[], b: number[]) => a.map((x, i) => x ^ (b[i] ?? 0))

export function parseHex(text: string, name: string, lengths?: number[], max = 512): Parsed<number[]> {
  const clean = text.replace(/0x|[\s:,-]/gi, "")
  if (!/^[0-9a-f]*$/i.test(clean)) return { ok: false, error: `${name} va en hexadecimal (0–9 y a–f).` }
  if (clean.length % 2) return { ok: false, error: `${name}: cada byte son dos cifras hexadecimales y sobra una.` }
  const bytes = clean.match(/../g)?.map((pair) => parseInt(pair, 16)) ?? []
  if (lengths && !lengths.includes(bytes.length)) {
    return { ok: false, error: `${name} tiene que medir ${lengths.join(", ").replace(/, (\d+)$/, " o $1")} bytes (${lengths.map((n) => n * 2).join(", ").replace(/, (\d+)$/, " o $1")} cifras) y mide ${bytes.length}.` }
  }
  if (!bytes.length) return { ok: false, error: `${name} no puede estar vacío.` }
  if (bytes.length > max) return { ok: false, error: `${name}: como mucho ${max} bytes.` }
  return { ok: true, value: bytes }
}

export function parseBits(text: string, name: string, max = 4096): Parsed<number[]> {
  const clean = text.replace(/[\s,;]/g, "")
  if (!clean) return { ok: false, error: `${name} no puede estar vacío.` }
  if (!/^[01]+$/.test(clean)) return { ok: false, error: `${name} solo puede llevar ceros y unos.` }
  if (clean.length > max) return { ok: false, error: `${name}: como mucho ${max} bits.` }
  return { ok: true, value: Array.from(clean, Number) }
}

// Cuántos bits distintos hay entre dos listas de bytes del mismo tamaño.
export const bitDistance = (a: ArrayLike<number>, b: ArrayLike<number>) =>
  Array.from(a).reduce((total, x, i) => total + toBits(x ^ b[i], 8).replace(/0/g, "").length, 0)
