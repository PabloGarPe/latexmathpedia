import { toNumber } from "@/lib/tools/algebra/fraction"
import { parseMatrix, type Matrix } from "@/lib/tools/algebra/matrix"

// Lecturas comunes de las herramientas que parten de una matriz o de un sistema.

export const numbers = (matrix: Matrix) => matrix.map((row) => row.map(toNumber))

// La matriz ampliada [A | b] de un sistema: la última columna es b.
export function parseAugmented(text: string, maxUnknowns: number): { ok: true; a: Matrix; b: Matrix[number] } | { ok: false; error: string } {
  const parsed = parseMatrix(text, maxUnknowns + 1)
  if (!parsed.ok) return parsed
  if (parsed.value[0].length < 2) return { ok: false, error: "Cada fila lleva los coeficientes y, al final, el término independiente." }
  return { ok: true, a: parsed.value.map((row) => row.slice(0, -1)), b: parsed.value.map((row) => row[row.length - 1]) }
}

// «1 1 1» como vector de n componentes (vacío: el vector por defecto).
export function parseVector(text: string, n: number, fallback: number): { ok: true; value: number[] } | { ok: false; error: string } {
  const parts = text.split(/[\s;]+/).filter(Boolean)
  if (parts.length === 0) return { ok: true, value: new Array<number>(n).fill(fallback) }
  const parsed = parseMatrix(parts.join(" "), 100)
  if (!parsed.ok || parsed.value[0].length !== n) return { ok: false, error: `Hacen falta ${n} números separados por espacios.` }
  return { ok: true, value: parsed.value[0].map(toNumber) }
}
