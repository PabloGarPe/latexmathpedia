// One time pad y secreto perfecto: el criptosistema C = M + K módulo n con distribuciones cualesquiera de M y de K
// (con n = 2 es el OTP de un bit), y qué pasa si la clave se usa dos veces.

import { parseNumber } from "../parse-number.ts"
import type { Parsed } from "./bytes.ts"

export type SecrecyTable = {
  n: number
  message: number[]
  key: number[]
  // joint[m][c] = P(M = m, C = c); cipher[c] = P(C = c); posterior[m][c] = P(M = m | C = c), null si P(C = c) = 0.
  joint: number[][]
  cipher: number[]
  posterior: (number | null)[][]
  perfect: boolean
  // La mayor diferencia entre lo que se sabía de M antes y después de ver C.
  leak: number
}

export const MAX_SPACE = 8

export function parseDistribution(text: string, name: string): Parsed<number[]> {
  const pieces = text.split(/[;\n]/).map((s) => s.trim()).filter(Boolean)
  const values = pieces.map(parseNumber)
  const wrong = values.findIndex((v) => v === null || v < 0)
  if (wrong >= 0) return { ok: false, error: `${name}: «${pieces[wrong]}» no es una probabilidad.` }
  if (values.length < 2 || values.length > MAX_SPACE) return { ok: false, error: `${name}: entre 2 y ${MAX_SPACE} probabilidades separadas por «;».` }
  const total = values.reduce<number>((a, b) => a + (b ?? 0), 0)
  if (Math.abs(total - 1) > 1e-9) return { ok: false, error: `${name}: las probabilidades suman ${String(Number(total.toFixed(6))).replace(".", ",")} y tienen que sumar 1.` }
  return { ok: true, value: values as number[] }
}

export function secrecy(message: number[], key: number[]): SecrecyTable {
  const n = message.length
  const joint = message.map((pm, m) => Array.from({ length: n }, (_, c) => pm * key[(c - m + n) % n]))
  const cipher = Array.from({ length: n }, (_, c) => joint.reduce((t, row) => t + row[c], 0))
  const posterior = joint.map((row) => row.map((p, c) => (cipher[c] > 0 ? p / cipher[c] : null)))
  const leak = Math.max(...posterior.flatMap((row, m) => row.map((p) => (p === null ? 0 : Math.abs(p - message[m])))))
  return { n, message, key, joint, cipher, posterior, perfect: leak < 1e-9, leak }
}
