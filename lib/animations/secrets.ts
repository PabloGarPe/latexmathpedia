// Cuentas de las curiosidades sobre errores y secretos (#742, #743): el QR tapado, los puntos de una recta y las
// potencias que son fáciles de hacer y difíciles de deshacer.
import { encodeQR, type ErrorCorrection } from "qr"
import { decodeQR } from "qr/decode.js"

export const QR_TEXT = "https://mathtexpedia.es/blog"
export const QR_SIZE = 33
// Bytes de mensaje de los 100 que caben en un QR de este tamaño (versión 4). El resto son repuestos.
export const QR_LEVELS = [
  { id: "low", name: "L", data: 80 },
  { id: "medium", name: "M", data: 64 },
  { id: "quartile", name: "Q", data: 48 },
  { id: "high", name: "H", data: 36 },
] as const satisfies { id: ErrorCorrection; name: string; data: number }[]
export type QrLevel = (typeof QR_LEVELS)[number]["id"]

const [BORDER, PIXELS] = [4, 4]
export const qrMatrix = (level: QrLevel): boolean[][] =>
  encodeQR(QR_TEXT, "raw", { ecc: level, version: 4, border: BORDER }).slice(BORDER, BORDER + QR_SIZE).map((row) => row.slice(BORDER, BORDER + QR_SIZE))

// Lo que lee un lector de verdad de esa imagen, con las casillas tapadas en blanco. `null` si no puede.
export function readQr(matrix: boolean[][], hidden: ReadonlySet<number>): string | null {
  const size = (QR_SIZE + 2 * BORDER) * PIXELS
  const data = new Uint8Array(size * size * 4).fill(255)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [row, column] = [Math.floor(y / PIXELS) - BORDER, Math.floor(x / PIXELS) - BORDER]
      if (matrix[row]?.[column] && !hidden.has(row * QR_SIZE + column)) data.set([0, 0, 0], (y * size + x) * 4)
    }
  }
  try {
    return decodeQR({ width: size, height: size, data })
  } catch {
    return null
  }
}

export const STICKER = 5
export const stickerCells = (cell: number) => {
  const clamp = (value: number) => Math.min(Math.max(value - 2, 0), QR_SIZE - STICKER)
  const [row, column] = [clamp(Math.floor(cell / QR_SIZE)), clamp(cell % QR_SIZE)]
  return Array.from({ length: STICKER * STICKER }, (_, i) => (row + Math.floor(i / STICKER)) * QR_SIZE + column + (i % STICKER))
}

export type QrPart = "corner" | "guide" | "format" | "data" | "spare"
export const inCorner = (row: number, column: number) => (row < 8 && (column < 8 || column >= QR_SIZE - 8)) || (row >= QR_SIZE - 8 && column < 8)
const fixedPart = (row: number, column: number): QrPart | null => {
  if (inCorner(row, column)) return "corner"
  if (row === 6 || column === 6) return "guide"
  if (Math.abs(row - 26) <= 2 && Math.abs(column - 26) <= 2) return "guide"
  if ((row === 8 && (column <= 8 || column >= QR_SIZE - 8)) || (column === 8 && (row <= 8 || row >= QR_SIZE - 8))) return "format"
  return null
}
// Para qué sirve cada casilla: el mensaje se escribe en zigzag desde abajo a la derecha, y detrás van los repuestos.
export function qrParts(level: QrLevel): QrPart[] {
  const bits = QR_LEVELS.find((one) => one.id === level)!.data * 8
  const parts = Array.from({ length: QR_SIZE ** 2 }, (_, i) => fixedPart(Math.floor(i / QR_SIZE), i % QR_SIZE))
  let written = 0
  let up = true
  for (let right = QR_SIZE - 1; right > 0; right -= 2) {
    if (right === 6) right--
    for (let k = 0; k < QR_SIZE; k++) {
      const row = up ? QR_SIZE - 1 - k : k
      for (const column of [right, right - 1]) {
        if (parts[row * QR_SIZE + column] === null) parts[row * QR_SIZE + column] = written++ < bits ? "data" : "spare"
      }
    }
    up = !up
  }
  return parts as QrPart[]
}

// Seis puntos de la recta que pasa por (1, a) y (2, b): el mensaje son los dos primeros y los demás van de repuesto.
export const POINTS = 6
const LIES = [5, -3, 4, -6, -4, -7]
export const pointHeights = ([a, b]: [number, number]) => Array.from({ length: POINTS }, (_, i) => a + (b - a) * i)
export const lie = (height: number, i: number) => height + LIES[i]

export type Recovered = { from: number; slope: number; on: number[] } | null
// La recta con más puntos encima. Con cuatro o más no hay duda si como mucho mienten dos.
export function bestThrough(points: { i: number; y: number }[], enough: number): Recovered {
  let best: Recovered = null
  for (const [k, p] of points.entries()) {
    for (const q of points.slice(k + 1)) {
      const slope = (q.y - p.y) / (q.i - p.i)
      const from = p.y - slope * p.i
      const on = points.filter(({ i, y }) => Math.abs(from + slope * i - y) < 1e-9).map(({ i }) => i)
      if (on.length > (best?.on.length ?? 0)) best = { from, slope, on }
    }
  }
  return best && best.on.length >= enough ? best : null
}

// Los colores, como mezcla a partes iguales de los botes. Es una comparación: la pintura de verdad no mezcla así.
export type Paint = [number, number, number]
export const COMMON: Paint = [250, 204, 21]
export const ANA_PAINTS: Paint[] = [[220, 38, 38], [147, 51, 234], [234, 88, 12]]
export const BRUNO_PAINTS: Paint[] = [[37, 99, 235], [13, 148, 136], [64, 64, 64]]
export const blend = (...paints: Paint[]): Paint => [0, 1, 2].map((k) => Math.round(paints.reduce((sum, paint) => sum + paint[k], 0) / paints.length)) as Paint

export const MODULI = { small: { p: 101, g: 2 }, large: { p: 1009, g: 11 } } as const
export type ModulusKey = keyof typeof MODULI
// g, g², g³… módulo p.
export function powers(g: number, p: number): number[] {
  const list = [g % p]
  while (list.length < p - 1) list.push((list[list.length - 1] * g) % p)
  return list
}
// Multiplicaciones para llegar a g^a elevando al cuadrado: las cifras binarias de a menos una, más sus unos menos uno.
export const quickSteps = (a: number) => {
  const binary = a.toString(2)
  return binary.length - 1 + (binary.replaceAll("0", "").length - 1)
}
