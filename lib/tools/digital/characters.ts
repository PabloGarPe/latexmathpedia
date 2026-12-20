// Códigos de caracteres: ASCII (7 bits), ISO 8859-1 y Unicode con UTF-8 y UTF-16 (LE y BE).

export const MAX_CHARACTERS = 64

const CONTROL_NAMES: Record<number, string> = {
  0: "NUL (nulo)", 7: "BEL (campana)", 8: "BS (retroceso)", 9: "HT (tabulador)", 10: "LF (salto de línea)", 13: "CR (retorno de carro)", 27: "ESC (escape)", 127: "DEL (borrar)",
}

export const hexByte = (value: number) => value.toString(16).toUpperCase().padStart(2, "0")
export const unicodeLabel = (code: number) => `U+${code.toString(16).toUpperCase().padStart(4, "0")}`

export function utf8Bytes(code: number): number[] {
  if (code < 0x80) return [code]
  if (code < 0x800) return [0xc0 | (code >> 6), 0x80 | (code & 0x3f)]
  if (code < 0x10000) return [0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f)]
  return [0xf0 | (code >> 18), 0x80 | ((code >> 12) & 0x3f), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f)]
}

/** Unidades de 16 bits: una, o dos (par sustituto) por encima de U+FFFF. */
export function utf16Units(code: number): number[] {
  if (code < 0x10000) return [code]
  const v = code - 0x10000
  return [0xd800 + (v >> 10), 0xdc00 + (v & 0x3ff)]
}

export const utf16Bytes = (code: number, order: "LE" | "BE"): number[] =>
  utf16Units(code).flatMap((unit) => (order === "BE" ? [unit >> 8, unit & 255] : [unit & 255, unit >> 8]))

export type CharacterRow = {
  character: string
  code: number
  kind: "control" | "imprimible" | "otro"
  ascii: number | null
  iso: number | null
  utf8: number[]
  utf16le: number[]
  utf16be: number[]
  name: string | null
  /** Un carácter ASCII de letra: su bit 5 (valor 32) distingue mayúsculas de minúsculas. */
  letterCase: "mayúscula" | "minúscula" | null
}

export function describeCharacter(character: string): CharacterRow {
  const code = character.codePointAt(0) as number
  const ascii = code < 128 ? code : null
  const control = code < 32 || code === 127
  const letterCase = ascii != null && /[A-Za-z]/.test(character) ? (ascii & 32 ? "minúscula" : "mayúscula") : null
  return {
    character,
    code,
    kind: control ? "control" : ascii != null ? "imprimible" : "otro",
    ascii,
    iso: code < 256 ? code : null,
    utf8: utf8Bytes(code),
    utf16le: utf16Bytes(code, "LE"),
    utf16be: utf16Bytes(code, "BE"),
    name: control ? (CONTROL_NAMES[code] ?? (code < 32 ? `Control ${code}` : null)) : null,
    letterCase,
  }
}

export function parseCharacters(text: string): { ok: true; rows: CharacterRow[] } | { ok: false; error: string } {
  // `U+20AC`, `20AC` o `0x20AC` se leen como puntos de código; lo demás, como texto.
  const trimmed = text.trim()
  if (trimmed === "") return { ok: false, error: "Escribe algún carácter." }
  const codes = trimmed.split(/\s+/)
  if (codes.length > 0 && codes.every((token) => /^(?:u\+|0x)[0-9a-f]{1,6}$/i.test(token))) {
    const rows: CharacterRow[] = []
    for (const token of codes) {
      const code = parseInt(token.replace(/^(?:u\+|0x)/i, ""), 16)
      if (code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return { ok: false, error: `${token} no es un carácter Unicode válido.` }
      rows.push(describeCharacter(String.fromCodePoint(code)))
    }
    return rows.length > MAX_CHARACTERS ? { ok: false, error: `Como mucho ${MAX_CHARACTERS} caracteres.` } : { ok: true, rows }
  }
  const characters = Array.from(text)
  if (characters.length > MAX_CHARACTERS) return { ok: false, error: `Como mucho ${MAX_CHARACTERS} caracteres.` }
  return { ok: true, rows: characters.map(describeCharacter) }
}
