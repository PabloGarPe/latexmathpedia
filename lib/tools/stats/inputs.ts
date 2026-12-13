import { parseNumber } from "../parse-number.ts"

// Validación de los campos numéricos de las herramientas: del texto a un valor o a un mensaje en español.

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

export function parseReal(text: string, name: string): Parsed<number> {
  const value = parseNumber(text)
  return value == null ? { ok: false, error: `${name} tiene que ser un número.` } : { ok: true, value }
}

export function parsePositive(text: string, name: string): Parsed<number> {
  const value = parseReal(text, name)
  return value.ok && value.value <= 0 ? { ok: false, error: `${name} tiene que ser mayor que 0.` } : value
}

export function parseNonNegative(text: string, name: string): Parsed<number> {
  const value = parseReal(text, name)
  return value.ok && value.value < 0 ? { ok: false, error: `${name} no puede ser negativo.` } : value
}

// Entero entre `min` y `max` (tamaño de muestra, grados de libertad…).
export function parseIntegerIn(text: string, name: string, min: number, max: number): Parsed<number> {
  const value = parseReal(text, name)
  if (!value.ok) return value
  if (!Number.isInteger(value.value)) return { ok: false, error: `${name} tiene que ser un número entero.` }
  if (value.value < min) return { ok: false, error: `${name} tiene que ser al menos ${min}.` }
  if (value.value > max) return { ok: false, error: `${name} no puede ser mayor que ${max}.` }
  return value
}

// Nivel de confianza o de significación en porcentaje (95) o en tanto por uno (0,95): devuelve el
// tanto por uno. Entre 0 y 100 sin incluirlos; «1» se lee como 1 %, no como el 100 %.
export function parseConfidence(text: string): Parsed<number> {
  const value = parseReal(text, "El nivel de confianza")
  if (!value.ok) return value
  const level = value.value > 0 && value.value < 1 ? value.value : value.value / 100
  if (!(level > 0 && level < 1)) {
    return { ok: false, error: "El nivel de confianza va entre 0 y 100 %, sin incluirlos (por ejemplo 95)." }
  }
  return { ok: true, value: level }
}

// Probabilidad (nivel de significación α) entre 0 y 1, sin incluirlos.
export function parseOpenProbability(text: string, name: string): Parsed<number> {
  const value = parseReal(text, name)
  if (!value.ok) return value
  if (!(value.value > 0 && value.value < 1)) return { ok: false, error: `${name} es una probabilidad: entre 0 y 1, sin incluirlos.` }
  return value
}
