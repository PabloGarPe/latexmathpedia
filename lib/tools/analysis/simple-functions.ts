import { integrate, type F, type Integral } from "./quadrature.ts"

// Aproximación de f ≥ 0 por funciones simples crecientes, como en el teorema del tema 4:
//   s_n = Σ_{i=1}^{n·2ⁿ} (i−1)/2ⁿ·χ_{E_{n,i}} + n·χ_{E_n},  E_{n,i} = {(i−1)/2ⁿ ≤ f < i/2ⁿ},  E_n = {f ≥ n}.
// Se parte el eje de llegada (Lebesgue), no el de salida (Darboux).

export const MAX_LEVEL = 7

export const simpleValue = (value: number, n: number) => (value >= n ? n : Math.floor(value * 2 ** n) / 2 ** n)

export type LevelSet = { value: number; low: number; high: number; intervals: [number, number][]; measure: number }

const CELLS = 2000

// Los conjuntos E_{n,i} no vacíos y su medida. Se recorren las celdas de una malla y, donde cambia el nivel, se
// localiza el cruce por bisección.
export function levelSets(f: F, a: number, b: number, n: number): LevelSet[] {
  const step = 1 / 2 ** n
  const index = (x: number) => {
    const value = f(x)
    return value >= n ? n * 2 ** n : Math.floor(value * 2 ** n)
  }
  const sets = new Map<number, [number, number][]>()
  const put = (level: number, low: number, high: number) => {
    if (high <= low) return
    const list = sets.get(level)
    if (!list) sets.set(level, [[low, high]])
    else if (Math.abs(list[list.length - 1][1] - low) < 1e-12 * Math.max(1, Math.abs(low))) list[list.length - 1][1] = high
    else list.push([low, high])
  }
  const walk = (x0: number, l0: number, x1: number, l1: number, depth: number) => {
    if (l0 === l1) return put(l0, x0, x1)
    if (depth === 0) {
      const middle = (x0 + x1) / 2
      put(l0, x0, middle)
      put(l1, middle, x1)
      return
    }
    const middle = (x0 + x1) / 2
    const level = index(middle)
    walk(x0, l0, middle, level, depth - 1)
    walk(middle, level, x1, l1, depth - 1)
  }
  const h = (b - a) / CELLS
  // Los extremos no pesan: se mira justo dentro.
  const at = (i: number) => (i === 0 ? a + h * 1e-9 : i === CELLS ? b - h * 1e-9 : a + i * h)
  let previous = index(at(0))
  for (let i = 1; i <= CELLS; i++) {
    const level = index(at(i))
    walk(a + (i - 1) * h, previous, i === CELLS ? b : a + i * h, level, 30)
    previous = level
  }
  return [...sets]
    .sort(([x], [y]) => x - y)
    .map(([level, intervals]) => ({
      value: level * step,
      low: level * step,
      high: level === n * 2 ** n ? Infinity : (level + 1) * step,
      intervals,
      measure: intervals.reduce((sum, [low, high]) => sum + high - low, 0),
    }))
}

export const simpleIntegral = (sets: LevelSet[]) => sets.reduce((sum, { value, measure }) => sum + value * measure, 0)

// Sumas de Darboux con m partes iguales; el ínfimo y el supremo se estiman muestreando cada parte.
export function darbouxSums(f: F, a: number, b: number, m: number): { lower: number; upper: number } {
  let [lower, upper] = [0, 0]
  const width = (b - a) / m
  for (let i = 0; i < m; i++) {
    let [low, high] = [Infinity, -Infinity]
    for (let k = 0; k <= 24; k++) {
      const x = a + (i + k / 24) * width
      const value = f(x)
      if (Number.isNaN(value)) continue
      low = Math.min(low, value)
      high = Math.max(high, value)
    }
    lower += low * width
    upper += high * width
  }
  return { lower, upper }
}

export type SimpleReport = {
  sets: LevelSet[]
  integral: number
  exact: Integral
  // sup (f − s_n), con f acotada por n; ∞ si f pasa de n.
  uniform: number
  steps: { n: number; value: number }[]
}

export function approximate(f: F, a: number, b: number, n: number): SimpleReport | { error: string } {
  for (let i = 1; i < 400; i++) {
    const value = f(a + ((b - a) * i) / 400)
    if (Number.isNaN(value)) return { error: "f no está definida en todo el intervalo." }
    if (value < 0) return { error: "" }
  }
  const sets = levelSets(f, a, b, n)
  return {
    sets,
    integral: simpleIntegral(sets),
    exact: integrate(f, a, b),
    uniform: sets.at(-1)!.high === Infinity ? Infinity : 1 / 2 ** n,
    steps: Array.from({ length: MAX_LEVEL }, (_, i) => i + 1).map((k) => ({ n: k, value: k === n ? simpleIntegral(sets) : simpleIntegral(levelSets(f, a, b, k)) })),
  }
}

