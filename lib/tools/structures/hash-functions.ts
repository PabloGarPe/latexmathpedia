// Funciones hash de los apuntes de Estructura de Datos: para enteros (módulo, plegamiento y mitad del cuadrado)
// y para cadenas (suma ASCII, pesos de 27 limitados a k letras, pesos de 32 y regla de Horner).

export type HashResult = { value: number; steps: string[] }
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export const MAX_TABLE = 1_000_000
export const MAX_KEY_DIGITS = 18
export const MAX_STRING = 64

const digitsOf = (n: number) => String(n).length

export function modular(key: bigint, size: number): HashResult {
  const value = Number(key % BigInt(size))
  return { value, steps: [`${key} mod ${size} = ${value}`] }
}

// Parte la clave en trozos de `group` dígitos desde la izquierda (el último se queda con lo que sobre), los suma y toma el resto.
export function folding(key: bigint, size: number, group: number): HashResult {
  const text = key.toString()
  const parts: string[] = []
  for (let i = 0; i < text.length; i += group) parts.push(text.slice(i, i + group))
  const sum = parts.reduce((total, part) => total + BigInt(part), BigInt(0))
  const value = Number(sum % BigInt(size))
  return { value, steps: [`Partes de ${group} dígitos: ${parts.join(" + ")} = ${sum}`, `${sum} mod ${size} = ${value}`] }
}

// Eleva al cuadrado y se queda con tantos dígitos centrales como tiene la última posición de la tabla (size − 1).
export function middleSquare(key: bigint, size: number): HashResult {
  const square = (key * key).toString()
  const width = Math.min(digitsOf(size - 1), square.length)
  const start = Math.floor((square.length - width) / 2)
  const central = square.slice(start, start + width)
  const value = Number(BigInt(central) % BigInt(size))
  return { value, steps: [`${key}² = ${square}`, `Dígitos centrales (${width}): ${central}`, `${central} mod ${size} = ${value}`] }
}

export type StringMethod = "ascii" | "weights27" | "weights32" | "horner"

export const STRING_METHODS: { value: StringMethod; label: string }[] = [
  { value: "ascii", label: "Suma de códigos ASCII" },
  { value: "weights27", label: "Pesos de 27 (primeras k letras)" },
  { value: "weights32", label: "Pesos de 32 (toda la cadena)" },
  { value: "horner", label: "Regla de Horner (base 32)" },
]

export function stringHash(text: string, size: number, method: StringMethod, limit: number): HashResult {
  const codes = [...text].map((char) => char.codePointAt(0)!)
  const big = BigInt(size)
  const shown = (sum: bigint, extra: string[]) => {
    const value = Number(sum % big)
    return { value, steps: [...extra, `${sum} mod ${size} = ${value}`] } satisfies HashResult
  }
  const chars = [...text]
  if (method === "ascii") {
    const sum = codes.reduce((total, code) => total + BigInt(code), BigInt(0))
    return shown(sum, [`${chars.map((char, i) => `${char}=${codes[i]}`).join(", ")}`, `Suma = ${codes.join(" + ")} = ${sum}`])
  }
  if (method === "weights27") {
    const used = codes.slice(0, limit)
    const terms = used.map((code, i) => ({ code, weight: BigInt(27) ** BigInt(used.length - 1 - i), power: used.length - 1 - i }))
    const sum = terms.reduce((total, term) => total + BigInt(term.code) * term.weight, BigInt(0))
    return shown(sum, [`Se usan las primeras ${used.length} letras: ${chars.slice(0, limit).join("")}`, `Suma = ${terms.map((term) => `${term.code}·27^${term.power}`).join(" + ")} = ${sum}`])
  }
  if (method === "weights32") {
    const terms = codes.map((code, i) => ({ code, power: codes.length - 1 - i }))
    const sum = terms.reduce((total, term) => total + BigInt(term.code) * BigInt(32) ** BigInt(term.power), BigInt(0))
    return shown(sum, [`Suma = ${terms.map((term) => `${term.code}·32^${term.power}`).join(" + ")} = ${sum}`])
  }
  let accumulated = BigInt(0)
  const trail: string[] = []
  for (const code of codes) {
    accumulated = accumulated * BigInt(32) + BigInt(code)
    trail.push(String(accumulated))
  }
  return shown(accumulated, [`Horner: ${trail.join(" → ")}`])
}

export function parseKey(text: string): Parsed<bigint> {
  const clean = text.trim()
  if (!/^\d+$/.test(clean)) return { ok: false, error: "La clave tiene que ser un natural (solo cifras)." }
  if (clean.length > MAX_KEY_DIGITS) return { ok: false, error: `La clave no puede tener más de ${MAX_KEY_DIGITS} cifras.` }
  return { ok: true, value: BigInt(clean) }
}
