// Códigos de Hamming Hq(r) y sus extendidos binarios, y códigos de Golay.

import { codeField } from "./field.ts"
import { addWords, cosetLeaders, encode, linearCode, timesVector, subWords, type LinearCode, type Matrix } from "./linear.ts"
import { weight, type Word } from "./words.ts"

export const hammingLength = (q: number, r: number) => (q ** r - 1) / (q - 1)

// Columnas: los vectores no nulos cuya primera componente no nula es 1, en orden lexicográfico.
export function hammingMatrix(q: number, r: number): Matrix {
  const columns: Word[] = []
  for (let code = 1; code < q ** r; code++) {
    const column = Array.from({ length: r }, (_, i) => Math.floor(code / q ** (r - 1 - i)) % q)
    if (column.find((c) => c !== 0) === 1) columns.push(column)
  }
  return Array.from({ length: r }, (_, row) => columns.map((c) => c[row]))
}

// Con dígito de paridad al final: una columna de ceros y una fila de unos.
export const extendControl = (H: Matrix): Matrix => [...H.map((row) => [...row, 0]), Array.from({ length: H[0].length + 1 }, () => 1)]

export type HammingDecoding = {
  syndrome: Word
  // Posición del error (desde 0) y su valor; null si no hay.
  position: number | null
  value: number
  word: Word | null
  // Solo en los extendidos: se detectan dos errores y no se corrigen.
  detected: boolean
}

export function decodeHamming(q: number, H: Matrix, received: Word, extended: boolean): HammingDecoding {
  const F = codeField(q)
  const syndrome = timesVector(q, H, received)
  if (!weight(syndrome)) return { syndrome, position: null, value: 0, word: received, detected: false }
  for (let i = 0; i < received.length; i++) {
    const column = H.map((row) => row[i])
    const first = column.findIndex((c) => c !== 0)
    const value = F.div(syndrome[first], column[first])
    if (!value || !column.every((c, r) => F.mul(value, c) === syndrome[r])) continue
    const word = [...received]
    word[i] = F.sub(word[i], value)
    return { syndrome, position: i, value, word, detected: false }
  }
  return { syndrome, position: null, value: 0, word: null, detected: extended }
}

// ---------------------------------------------------------------------------------------------------------------
// Golay

export const GOLAY = [
  { value: "24", label: "G₂₄ binario extendido", q: 2, n: 24, k: 12, d: 8 },
  { value: "23", label: "G₂₃ binario perfecto", q: 2, n: 23, k: 12, d: 7 },
  { value: "12", label: "G₁₂ ternario extendido", q: 3, n: 12, k: 6, d: 6 },
  { value: "11", label: "G₁₁ ternario perfecto", q: 3, n: 11, k: 6, d: 5 },
] as const
export type GolayId = (typeof GOLAY)[number]["value"]

const digits = (text: string) => [...text].map(Number)
const identity = (k: number): Matrix => Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (i === j ? 1 : 0)))

// La mitad derecha de G₂₄: una fila 0 1…1 y, debajo, un 1 seguido de los desplazamientos de 11011100010.
const CIRCULANT = "11011100010"
export const A24: Matrix = [digits("0".padEnd(12, "1")), ...Array.from({ length: 11 }, (_, i) => digits(`1${CIRCULANT.slice(i)}${CIRCULANT.slice(0, i)}`))]
export const A12: Matrix = ["011111", "101221", "110122", "121012", "122101", "112210"].map(digits)

export function golayGenerator(id: GolayId): Matrix {
  const A = id === "24" || id === "23" ? A24 : A12
  const G = identity(A.length).map((row, i) => [...row, ...A[i]])
  return id === "24" || id === "12" ? G : G.map((row) => row.slice(0, -1))
}

const codes = new Map<GolayId, LinearCode>()
export function golayCode(id: GolayId): LinearCode {
  const known = codes.get(id)
  if (known) return known
  const { q, n } = GOLAY.find((g) => g.value === id)!
  const code = linearCode(q, n, golayGenerator(id), "G")
  codes.set(id, code)
  return code
}

export type G24Step = { action: string; syndrome: Word; weight: number; limit: number; accepted: boolean }
export type G24Decoding = { steps: G24Step[]; error: Word | null; word: Word | null }

// Los dos síndromes de G₂₄ = (I | A), con A simétrica: s_H = l·A + r y s_G = l + r·A. Si el error (de peso ≤ 3) está
// en una mitad, uno de ellos es el propio error; si no, se cambia una posición de una mitad y queda en la otra.
export function decodeG24(received: Word): G24Decoding {
  const half = 12
  const times = (x: Word) => encode(2, A24, x)
  const sH = (y: Word) => addWords(2, times(y.slice(0, half)), y.slice(half))
  const sG = (y: Word) => addWords(2, y.slice(0, half), times(y.slice(half)))
  const zeros = Array.from({ length: half }, () => 0)
  const steps: G24Step[] = []
  const attempt = (action: string, syndrome: Word, limit: number, error: () => Word): Word | null => {
    const accepted = weight(syndrome) <= limit
    steps.push({ action, syndrome, weight: weight(syndrome), limit, accepted })
    return accepted ? error() : null
  }
  const done = (error: Word): G24Decoding => ({ steps, error, word: addWords(2, received, error) })
  const left = sG(received)
  let error = attempt("Síndrome de G: ¿error en la mitad izquierda?", left, 3, () => [...left, ...zeros])
  if (error) return done(error)
  const right = sH(received)
  error = attempt("Síndrome de H: ¿error en la mitad derecha?", right, 3, () => [...zeros, ...right])
  if (error) return done(error)
  for (let i = 0; i < half; i++) {
    const unit = zeros.map((_, j) => (j === i ? 1 : 0))
    const onLeft = sG(addWords(2, received, [...zeros, ...unit]))
    error = attempt(`Síndrome de G cambiando la posición ${half + i + 1}`, onLeft, 2, () => [...onLeft, ...unit])
    if (error) return done(error)
    const onRight = sH(addWords(2, received, [...unit, ...zeros]))
    error = attempt(`Síndrome de H cambiando la posición ${i + 1}`, onRight, 2, () => [...unit, ...onRight])
    if (error) return done(error)
  }
  return { steps, error: null, word: null }
}

// G₂₃: se añade el dígito que hace impar el peso (así el error extendido tiene peso ≤ 3) y se descodifica en G₂₄.
export function decodeG23(received: Word): G24Decoding & { extended: Word } {
  const extended = [...received, weight(received) % 2 ? 0 : 1]
  const run = decodeG24(extended)
  return { ...run, extended, error: run.error?.slice(0, 23) ?? null, word: run.word?.slice(0, 23) ?? null }
}

export type TernaryDecoding = { syndrome: Word; error: Word | null; word: Word | null }

const leaders = new Map<GolayId, Map<string, Word>>()

// Los ternarios corrigen 2 errores: se busca en la tabla el líder del síndrome.
export function decodeTernary(id: "12" | "11", received: Word): TernaryDecoding {
  const { H, n } = golayCode(id)
  if (!leaders.has(id)) leaders.set(id, new Map(cosetLeaders(3, H, n)!.filter((c) => c.weight <= 2).map((c) => [c.syndrome.join(), c.leader])))
  const syndrome = timesVector(3, H, received)
  const error = leaders.get(id)!.get(syndrome.join()) ?? null
  return { syndrome, error, word: error && subWords(3, received, error) }
}
