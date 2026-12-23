// Cálculos de las animaciones de Análisis II (#674): extremos condicionados, series numéricas, integral de Darboux y
// convergencia uniforme. Puro, con tests.
import { minMax } from "../tools/analysis/darboux.ts"

export type Vec = [number, number]
export type Point = { x: number; y: number }

// — Extremos condicionados —

export type ObjectiveId = "suma" | "silla"
export const OBJECTIVES: Record<ObjectiveId, { f: (p: Vec) => number; gradient: (p: Vec) => Vec }> = {
  suma: { f: ([x, y]) => x + y, gradient: () => [1, 1] },
  silla: { f: ([x, y]) => x * x - y * y, gradient: ([x, y]) => [2 * x, -2 * y] },
}

// La curva de nivel f = c, en trozos que se dibujan seguidos, para |x| e |y| hasta `reach`.
export function levelCurve(id: ObjectiveId, c: number, reach: number, steps = 80): Point[][] {
  const along = Array.from({ length: steps + 1 }, (_, i) => -reach + (2 * reach * i) / steps)
  if (id === "suma") return [along.map((x) => ({ x, y: c - x }))]
  if (c === 0) return [1, -1].map((side) => along.map((x) => ({ x, y: side * x })))
  return [1, -1].map((side) => along.map((s) => (c > 0 ? { x: side * Math.sqrt(c + s * s), y: s } : { x: s, y: side * Math.sqrt(s * s - c) })))
}

// ∇f partido en dos: lo que va con ∇g (λ∇g) y lo que queda a lo largo de la curva. Solo lo segundo deja mejorar.
export function splitGradient(df: Vec, dg: Vec): { lambda: number; along: Vec } {
  const lambda = (df[0] * dg[0] + df[1] * dg[1]) / (dg[0] ** 2 + dg[1] ** 2)
  return { lambda, along: [df[0] - lambda * dg[0], df[1] - lambda * dg[1]] }
}

// Los dos problemas de los apuntes: x + y en la circunferencia y x² − y² en la recta 2x − y = 3.
export const TOUCH: Record<ObjectiveId, { best: number; at: Vec; gradientG: Vec; common: (c: number) => Vec[] }> = {
  suma: {
    best: Math.SQRT2,
    at: [Math.SQRT1_2, Math.SQRT1_2],
    gradientG: [Math.SQRT2, Math.SQRT2],
    common: (c) => roots(2 - c * c).map((r) => [(c + r) / 2, (c - r) / 2]),
  },
  silla: {
    best: 3,
    at: [2, 1],
    gradientG: [2, -1],
    common: (c) => roots((3 - c) / 3).map((r) => [2 + r, 1 + 2 * r]),
  },
}
const roots = (square: number) => (Math.abs(square) < 1e-9 ? [0] : square < 0 ? [] : [-Math.sqrt(square), Math.sqrt(square)])

// — Series —

export type SeriesId = "geometrica" | "cuadrados" | "armonica"
export const SERIES: { id: SeriesId; name: string; term: (n: number) => number; sum: number }[] = [
  { id: "geometrica", name: "1/2ⁿ", term: (n) => 2 ** -n, sum: 1 },
  { id: "cuadrados", name: "1/n²", term: (n) => 1 / (n * n), sum: Math.PI ** 2 / 6 },
  { id: "armonica", name: "1/n", term: (n) => 1 / n, sum: Infinity },
]

// S₀, S₁, …, S_count.
export function partialSums(term: (n: number) => number, count: number): number[] {
  const sums = [0]
  for (let n = 1; n <= count; n++) sums.push(sums[n - 1] + term(n))
  return sums
}

export const EULER = 0.5772156649015329
// Cuántos sumandos de la armónica hacen falta para pasar de `mark`: sumando si son pocos y, si no, con Sₙ ≈ ln(n + ½) + γ.
export function harmonicCount(mark: number): number {
  if (mark > 12) return Math.ceil(Math.exp(mark - EULER) - 0.5)
  let [n, sum] = [0, 0]
  while (sum <= mark) sum += 1 / ++n
  return n
}

export type Group = { terms: number[]; bound: number }
// Los sumandos en grupos de 1, 2, 4, 8… En la armónica cada uno se recorta al último de su grupo, y el grupo se queda en
// 1/2; en la de los cuadrados se estira hasta el primero, y el grupo k se queda en 1/2ᵏ.
export function groups(id: "armonica" | "cuadrados", count: number): Group[] {
  return Array.from({ length: count }, (_, k) => {
    const size = 2 ** k
    const first = id === "armonica" ? size + 1 : size
    const term = id === "armonica" ? (n: number) => 1 / n : (n: number) => 1 / (n * n)
    const terms = Array.from({ length: size }, (_, i) => term(first + i))
    return { terms, bound: id === "armonica" ? terms[size - 1] : terms[0] }
  })
}

export type Step = { n: number; sum: number }
// La armónica alternada reordenada para sumar `target`: positivos hasta pasarse, negativos hasta quedarse corto, y otra vez.
// `n` es el denominador con su signo.
export function rearrange(target: number, count: number): Step[] {
  let [odd, even, sum] = [1, 2, 0]
  return Array.from({ length: count }, () => {
    const n = sum <= target ? odd : -even
    if (n > 0) odd += 2
    else even += 2
    sum += 1 / n
    return { n, sum }
  })
}
export const alternating = (count: number): Step[] => {
  let sum = 0
  return Array.from({ length: count }, (_, i) => {
    const n = i % 2 === 0 ? i + 1 : -(i + 1)
    sum += 1 / n
    return { n, sum }
  })
}

// — Integral —

export type ShapeId = "parabola" | "onda" | "escalera" | "dirichlet"
const stairs = (x: number) => (x >= 1 ? 1 : 1 - 2 ** -Math.floor(-Math.log2(1 - x) + 1e-12))
const wave = (x: number) => 0.55 + 0.38 * Math.sin(7 * x - 0.6)
const ends = (f: (x: number) => number) => (a: number, b: number) => ({ min: f(a), max: f(b) })
// En [0, 1]. `range` da el ínfimo y el supremo en un trozo.
export const SHAPES: Record<ShapeId, { f: (x: number) => number; range: (a: number, b: number) => { min: number; max: number } }> = {
  parabola: { f: (x) => x * x, range: ends((x) => x * x) },
  onda: { f: wave, range: (a, b) => minMax(wave, a, b) },
  escalera: { f: stairs, range: ends(stairs) },
  dirichlet: { f: () => NaN, range: () => ({ min: 0, max: 1 }) },
}

export type Piece = { from: number; to: number; min: number; max: number }
export function darboux(id: ShapeId, cuts: number[]): { pieces: Piece[]; lower: number; upper: number } {
  const pieces = cuts.slice(1).map((to, i) => ({ from: cuts[i], to, ...SHAPES[id].range(cuts[i], to) }))
  const area = (side: "min" | "max") => pieces.reduce((sum, piece) => sum + piece[side] * (piece.to - piece.from), 0)
  return { pieces, lower: area("min"), upper: area("max") }
}
export const evenCuts = (n: number) => Array.from({ length: n + 1 }, (_, i) => i / n)
export const halve = (cuts: number[]) => cuts.flatMap((cut, i) => (i === 0 ? [cut] : [(cuts[i - 1] + cut) / 2, cut]))
export const addCut = (cuts: number[], x: number) => (cuts.some((cut) => Math.abs(cut - x) < 0.005) ? cuts : [...cuts, x].sort((a, b) => a - b))

export type RateId = "curva" | "salto"
// Una función en [0, to] y su área acumulada F(x) = ∫₀ˣ f, exacta.
export const RATES: Record<RateId, { to: number; f: (x: number) => number; F: (x: number) => number }> = {
  curva: { to: 6, f: (x) => 1.2 * Math.sin(x) + 0.4, F: (x) => 1.2 * (1 - Math.cos(x)) + 0.4 * x },
  salto: { to: 2, f: (x) => (x <= 1 ? 1 : 2), F: (x) => (x <= 1 ? x : 1 + 2 * (x - 1)) },
}

// — Convergencia uniforme —

export type FamilyId = "potencia" | "triangulo" | "cociente"
export const triangle = (n: number, x: number) => (x < 1 / n ? n * n * x : x < 2 / n ? n * n * (2 / n - x) : 0)
export const FAMILIES: Record<FamilyId, { f: (n: number, x: number) => number; sup: (n: number, edge: number) => number }> = {
  // En [0, h]. Con h = 1 el límite salta al 1 en x = 1 y el supremo de xⁿ en [0, 1) es 1.
  potencia: { f: (n, x) => x ** n, sup: (n, edge) => (edge >= 1 ? 1 : edge ** n) },
  triangulo: { f: triangle, sup: (n) => n },
  cociente: { f: (n, x) => x / (1 + n * x * x), sup: (n) => 1 / (2 * Math.sqrt(n)) },
}

// El primer n desde el que |fₙ(x)| < ε, con x en (0, 1).
export function waiting(id: "potencia" | "cociente", epsilon: number, x: number): number {
  const edge = id === "potencia" ? Math.log(epsilon) / Math.log(x) : (x - epsilon) / (epsilon * x * x)
  return Math.max(1, Math.floor(edge + 1e-9) + 1)
}
// El que vale para todos los puntos a la vez: en xⁿ no hay.
export const waitingForAll = (id: "potencia" | "cociente", epsilon: number) => (id === "potencia" ? Infinity : waiting(id, epsilon, Math.min(2 * epsilon, 1)))

// Función continua en [0, 1] que pasa por los valores dados, puestos a la misma distancia, y es recta entre ellos.
export function polyline(values: number[]): (x: number) => number {
  const last = values.length - 1
  return (x) => {
    const i = Math.min(Math.max(Math.floor(x * last), 0), last - 1)
    return values[i] + (values[i + 1] - values[i]) * (x * last - i)
  }
}
