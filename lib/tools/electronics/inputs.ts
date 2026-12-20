// Campos numéricos de las herramientas de electrónica: aceptan prefijos del SI (4k7, 2,2k, 10m, 100n).

import type { Parsed } from "../stats/inputs.ts"
import { parseSI } from "./si.ts"

export function siReal(text: string, name: string): Parsed<number> {
  const value = parseSI(text)
  return value == null || !Number.isFinite(value) ? { ok: false, error: `${name} tiene que ser un número (admite 4k7, 10m, 100n…).` } : { ok: true, value }
}

export function siPositive(text: string, name: string): Parsed<number> {
  const value = siReal(text, name)
  return value.ok && value.value <= 0 ? { ok: false, error: `${name} tiene que ser mayor que 0.` } : value
}

export function siNonNegative(text: string, name: string): Parsed<number> {
  const value = siReal(text, name)
  return value.ok && value.value < 0 ? { ok: false, error: `${name} no puede ser negativo.` } : value
}

// Lista separada por espacios, `;` o saltos de línea (la coma es decimal).
export function siList(text: string, name: string, max = 40): Parsed<number[]> {
  const tokens = text.split(/[\s;]+/).filter(Boolean)
  if (tokens.length === 0) return { ok: false, error: `Escribe ${name}.` }
  if (tokens.length > max) return { ok: false, error: `Como mucho ${max} valores.` }
  const values: number[] = []
  for (const token of tokens) {
    const value = parseSI(token)
    if (value == null) return { ok: false, error: `No entiendo «${token.slice(0, 20)}».` }
    values.push(value)
  }
  return { ok: true, value: values }
}

// Resultado de un conjunto de campos: el primer error o los valores.
export function firstError(...results: Parsed<unknown>[]): string | null {
  for (const result of results) if (!result.ok) return result.error
  return null
}
