// Cálculos de las animaciones de Análisis III (#668): cortar una función en vertical y en horizontal, tapar conjuntos
// con cajas, áreas que se escapan y series de Fourier.
import { PLANE_SHAPES, type PlaneShape } from "../tools/analysis/lebesgue.ts"

// --- Riemann y Lebesgue sobre la misma función ---
export const WAVE = { from: 0, to: 4, top: 2.7 }
export const wave = (x: number) => 1.35 + 0.8 * Math.sin(1.6 * x) + 0.4 * Math.sin(3.7 * x + 0.6)
const primitive = (x: number) => 1.35 * x - 0.5 * Math.cos(1.6 * x) - (0.4 / 3.7) * Math.cos(3.7 * x + 0.6)
export const WAVE_AREA = primitive(WAVE.to) - primitive(WAVE.from)

// Un trozo: los intervalos de x que ocupa y el valor que se le da, que nunca pasa de la función.
export type Slice = { runs: [number, number][]; value: number; measure: number }
const FINE = 1600
export function verticalSlices(count: number): Slice[] {
  const width = (WAVE.to - WAVE.from) / count
  return Array.from({ length: count }, (_, i) => {
    const from = WAVE.from + i * width
    const samples = Math.ceil(FINE / count)
    const value = Math.min(...Array.from({ length: samples + 1 }, (_, k) => wave(from + (width * k) / samples)))
    return { runs: [[from, from + width]], value, measure: width }
  })
}
export function horizontalSlices(count: number): Slice[] {
  const height = WAVE.top / count
  const slices: Slice[] = Array.from({ length: count }, (_, i) => ({ runs: [], value: i * height, measure: 0 }))
  const cell = (WAVE.to - WAVE.from) / FINE
  let last = -1
  for (let i = 0; i < FINE; i++) {
    const [low, high] = [WAVE.from + i * cell, WAVE.from + (i + 1) * cell]
    const level = Math.min(Math.floor(wave((low + high) / 2) / height), count - 1)
    const slice = slices[level]
    if (level === last) slice.runs[slice.runs.length - 1][1] = high
    else slice.runs.push([low, high])
    slice.measure += cell
    last = level
  }
  return slices
}
export const sliceSum = (slices: Slice[]) => slices.reduce((sum, { value, measure }) => sum + value * measure, 0)

// --- Tapar los racionales de [0, 1] ---
export function rationals(count: number): { p: number; q: number }[] {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a)
  const found = [{ p: 0, q: 1 }, { p: 1, q: 1 }]
  for (let q = 2; found.length < count; q++) for (let p = 1; p < q && found.length < count; p++) if (gcd(p, q) === 1) found.push({ p, q })
  return found.slice(0, count)
}

// Los cuadrados de la rejilla de lado 2⁻ⁿ que tocan el conjunto: lo tapan por fuera.
export type Shape = Exclude<PlaneShape, "rombo">
const near = (a: number, b: number) => (a * b <= 0 ? 0 : Math.min(a * a, b * b))
const far = (a: number, b: number) => Math.max(a * a, b * b)
const TOUCHES: Record<Shape, (x0: number, y0: number, x1: number, y1: number) => boolean> = {
  disco: (x0, y0, x1, y1) => near(x0, x1) + near(y0, y1) < 1,
  corona: (x0, y0, x1, y1) => near(x0, x1) + near(y0, y1) < 1 && far(x0, x1) + far(y0, y1) > 0.25,
  triangulo: (x0, y0, x1, y1) => y1 > 0 && x0 < 1 && y0 < Math.min(x1, 1),
}
export function outerSquares(shape: Shape, order: number): { order: number; i: number; j: number }[] {
  const [low, high] = PLANE_SHAPES[shape].box.map((value) => value * 2 ** order)
  const side = 2 ** -order
  const found = []
  for (let i = low; i < high; i++) for (let j = low; j < high; j++) if (TOUCHES[shape](i * side, j * side, (i + 1) * side, (j + 1) * side)) found.push({ order, i, j })
  return found
}

// --- Tres maneras de perder el área ---
export type Block = { from: number; to: number; height: number }
export const ESCAPES = [
  { id: "lejos", text: "Se va lejos", block: (n: number): Block => ({ from: n - 1, to: n, height: 1 }) },
  { id: "estrecha", text: "Se estrecha", block: (n: number): Block => ({ from: 0, to: 1 / n, height: n }) },
  { id: "aplana", text: "Se aplana", block: (n: number): Block => ({ from: 0, to: n, height: 1 / n }) },
]
// Un techo integrable, de área 2.
export const roof = (x: number) => 2 / (1 + x) ** 2
const roofArea = (from: number, to: number) => 2 / (1 + from) - 2 / (1 + to)
// Lo que queda del bloque debajo del techo.
export function clippedArea({ from, to, height }: Block): number {
  const crossing = Math.min(Math.max(Math.sqrt(2 / height) - 1, from), to)
  return height * (crossing - from) + roofArea(crossing, to)
}
// El techo más bajo que tapa los n primeros bloques, como escalones, y su área.
export function lowestRoof(id: string, n: number): Block[] {
  if (id === "lejos") return [{ from: 0, to: n, height: 1 }]
  if (id === "aplana") return Array.from({ length: n }, (_, i) => ({ from: i, to: i + 1, height: 1 / (i + 1) }))
  return Array.from({ length: n }, (_, i) => ({ from: i === 0 ? 0 : 1 / (n - i + 1), to: 1 / (n - i), height: n - i }))
}
export const blocksArea = (blocks: Block[]) => blocks.reduce((sum, { from, to, height }) => sum + (to - from) * height, 0)

// Funciones que crecen con n, el área de cada una y la del límite.
export const GROWING = [
  { id: "arriba", text: "Hacia arriba", x: [0, 1] as [number, number], top: 8.5, limit: (x: number) => 1 / Math.sqrt(x), at: (n: number) => (x: number) => Math.min(1 / Math.sqrt(x), n), area: (n: number) => 2 - 1 / n, total: 2 },
  { id: "derecha", text: "Hacia la derecha", x: [0, 6] as [number, number], top: 1.25, limit: (x: number) => Math.exp(-x), at: (n: number) => (x: number) => (x <= n / 2 ? Math.exp(-x) : 0), area: (n: number) => 1 - Math.exp(-n / 2), total: 1 },
  { id: "infinito", text: "Con área infinita", x: [0, 17] as [number, number], top: 1.25, limit: (x: number) => 1 / (1 + x), at: (n: number) => (x: number) => (x <= 2 * n ? 1 / (1 + x) : 0), area: (n: number) => Math.log(1 + 2 * n), total: Infinity },
]

// --- Serie de Fourier del escalón: 0 en [0, π) y 1 en [π, 2π) ---
export const step = (x: number) => ((((x / Math.PI) % 2) + 2) % 2 < 1 ? 0 : 1)
// Radio del círculo que da k vueltas: solo cuentan los k impares.
export const radius = (k: number) => 2 / (Math.PI * k)
export function fourierStep(n: number, x: number, fejer = false): number {
  let sum = 0.5
  for (let k = 1; k <= n; k += 2) sum -= (fejer ? 1 - k / (n + 1) : 1) * radius(k) * Math.sin(k * x)
  return sum
}
// Cuánto se pasa de 1, mirando a la derecha del salto.
export function overshoot(n: number, fejer = false): number {
  let best = -Infinity
  for (let i = 1; i <= 2400; i++) best = Math.max(best, fourierStep(n, Math.PI + (Math.PI / 2) * (i / 2400), fejer))
  return Math.max(best - 1, 0)
}
