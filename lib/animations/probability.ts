// Cálculos de las animaciones de Probabilidad y Estadística (#671). El azar va con semilla, como en Inferencia: el
// servidor y el navegador pintan lo mismo.
import { seededRandom } from "../random.ts"
import { normalPdf } from "../tools/stats/normal.ts"
import { normals } from "./inference.ts"

// --- El cuadrado de la probabilidad ---
// Cada columna es un suceso de la partición: `weight` es P(Aᵢ), su anchura, y `hit` es P(B|Aᵢ), la altura de B.
export type Column = { weight: number; hit: number }
export type Piece = { x: number; width: number; height: number; share: number }
export const total = (columns: Column[]) => columns.reduce((sum, { weight, hit }) => sum + weight * hit, 0)
// Con t = 0, el cuadrado entero; con t = 1 solo queda B, ampliado hasta ocuparlo todo. `share` es P(Aᵢ|B).
export function conditioned(columns: Column[], t: number): Piece[] {
  const b = total(columns)
  let x = 0
  return columns.map(({ weight, hit }) => {
    const share = (weight * hit) / b
    const width = weight + (share - weight) * t
    const piece = { x, width, height: hit + (1 - hit) * t, share }
    x += width
    return piece
  })
}

// La urna de los apuntes: 3 rosas, 2 verdes y 1 amarilla, y se sacan dos sin devolverlas.
export const URN = [3, 2, 1]
export const urnColumns = (second: number): Column[] => {
  const size = URN.reduce((sum, count) => sum + count, 0)
  return URN.map((count, first) => ({ weight: count / size, hit: (URN[second] - (first === second ? 1 : 0)) / (size - 1) }))
}

// --- El dado: medias y sumas ---
export const DIE = { mu: 3.5, sigma: Math.sqrt(35 / 12) }
// Lo que lleva de más o de menos la suma en cada tirada: Sₙ − nμ, con n desde 1.
export function excess(seed: number, throws: number): number[] {
  const random = seededRandom(seed)
  let sum = 0
  return Array.from({ length: throws }, () => (sum += 1 + Math.floor(6 * random()) - DIE.mu))
}
export const manyExcess = (seed: number, paths: number, throws: number) => Array.from({ length: paths }, (_, i) => excess(seed + i, throws))
// La última tirada en la que la media se sale de la banda μ ± ε; 0 si no se sale nunca.
export const lastExit = (path: number[], epsilon: number) => path.findLastIndex((value, i) => Math.abs(value) / (i + 1) > epsilon) + 1

// --- Sumar copias de una variable con valores 1, 2, …, 6 ---
export type Law = { from: number; p: number[]; mean: number; sd: number }
export function sumLaw(weights: number[], copies: number): Law {
  const all = weights.reduce((sum, weight) => sum + weight, 0)
  const one = weights.map((weight) => weight / all)
  let p = [1]
  for (let k = 0; k < copies; k++) {
    const next = Array<number>(p.length + one.length - 1).fill(0)
    p.forEach((a, i) => one.forEach((b, j) => (next[i + j] += a * b)))
    p = next
  }
  const mean = p.reduce((sum, value, i) => sum + value * (copies + i), 0)
  return { from: copies, p, mean, sd: Math.sqrt(p.reduce((sum, value, i) => sum + value * (copies + i - mean) ** 2, 0)) }
}
// La mayor diferencia entre la función de distribución de la suma, tipificada, y la de la normal, con la corrección de medio punto.
export const gapToNormal = ({ from, p, mean, sd }: Law, cdf: (z: number) => number) => {
  let sum = 0
  return p.reduce((worst, value, i) => Math.max(worst, Math.abs((sum += value) - cdf((from + i + 0.5 - mean) / sd))), 0)
}

// --- Densidades conjuntas ---
// `edges` da los extremos de x en cada altura y; `f2` es la marginal de Y, que es el área del corte.
export type Density = {
  id: "rampa" | "triangulo" | "campana"
  text: string
  x: [number, number]
  y: [number, number]
  cut: [number, number]
  start: number
  peak: number
  edges: (y: number) => [number, number]
  f: (x: number, y: number) => number
  f1: (x: number) => number
  f2: (y: number) => number
}
export const RHO = 0.6
const SPREAD = Math.sqrt(1 - RHO * RHO)
export const binormal = (rho: number, x: number, y: number) => normalPdf(0, 1, x) * normalPdf(rho * x, Math.sqrt(1 - rho * rho), y)
export const DENSITIES: Density[] = [
  { id: "campana", text: "Normal con ρ = 0,6", x: [-3, 3], y: [-3, 3], cut: [-2.4, 2.4], start: -0.6, peak: 1 / (2 * Math.PI * SPREAD), edges: () => [-3, 3], f: (x, y) => binormal(RHO, x, y), f1: (x) => normalPdf(0, 1, x), f2: (y) => normalPdf(0, 1, y) },
  { id: "triangulo", text: "Triángulo", x: [-1, 1], y: [0, 1], cut: [0, 0.8], start: 0.3, peak: 1, edges: (y) => [y - 1, 1 - y], f: (x, y) => (y >= 0 && Math.abs(x) <= 1 - y + 1e-12 ? 1 : 0), f1: (x) => 1 - Math.abs(x), f2: (y) => 2 - 2 * y },
  { id: "rampa", text: "f(x, y) = 4xy", x: [0, 1], y: [0, 1], cut: [0.1, 1], start: 0.4, peak: 4, edges: () => [0, 1], f: (x, y) => 4 * x * y, f1: (x) => 2 * x, f2: (y) => 2 * y },
]

// Granos repartidos según la densidad.
export function grains(id: Density["id"], seed: number, count: number): [number, number][] {
  const random = seededRandom(seed)
  const z = normals(seed, 2 * count)
  return Array.from({ length: count }, (_, i): [number, number] => {
    if (id === "campana") return [z[2 * i], RHO * z[2 * i] + SPREAD * z[2 * i + 1]]
    const [u, v] = [random(), random()]
    if (id === "rampa") return [Math.sqrt(u), Math.sqrt(v)]
    const y = 1 - Math.sqrt(u)
    return [(2 * v - 1) * (1 - y), y]
  })
}
// El sitio de cada grano en su montón: en qué caja cae y cuántos tiene debajo. Los que salen del dibujo dan −1.
export function piles(values: number[], [low, high]: [number, number], bins: number): { bin: number; level: number }[] {
  const seen = Array<number>(bins).fill(0)
  return values.map((value) => {
    const bin = Math.floor(((value - low) / (high - low)) * bins)
    return bin < 0 || bin >= bins ? { bin: -1, level: 0 } : { bin, level: seen[bin]++ }
  })
}

// --- Cuatro convergencias sobre Ω = [0, 1] con la uniforme ---
// En cada n la variable vale `value` en un intervalo y 0 fuera.
export type Block = { from: number; to: number; value: number }
export type Sequence = { id: "encoge" | "crece" | "barre"; text: string; at: (n: number) => Block; top: number; holds: { d: boolean; p: boolean; mc: boolean; cs: boolean } }
export const LAST = 63
export const SEQUENCES: Sequence[] = [
  { id: "encoge", text: "Se encoge", at: (n) => ({ from: 0, to: 1 / n, value: 1 }), top: 1.4, holds: { d: true, p: true, mc: true, cs: true } },
  { id: "crece", text: "Se encoge y crece", at: (n) => ({ from: 0, to: 1 / n, value: n }), top: 22, holds: { d: true, p: true, mc: false, cs: true } },
  {
    id: "barre",
    text: "Da vueltas",
    at: (n) => {
      const size = 2 ** Math.floor(Math.log2(n))
      return { from: (n - size) / size, to: (n - size + 1) / size, value: Math.log2(size) + 1 }
    },
    top: 7,
    holds: { d: true, p: true, mc: true, cs: false },
  },
]
export const chance = ({ from, to }: Block) => to - from
export const meanSquare = (block: Block) => block.value ** 2 * chance(block)
export const inside = ({ from, to }: Block, omega: number) => omega > from && omega <= to
export const hits = (sequence: Sequence, omega: number, until: number) => Array.from({ length: until }, (_, i) => i + 1).filter((n) => inside(sequence.at(n), omega))
