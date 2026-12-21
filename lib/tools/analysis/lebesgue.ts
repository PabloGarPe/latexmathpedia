import { add, div, fraction, isZero, mul, ONE, sign, sub, toNumber, ZERO, type Fraction } from "../algebra/fraction.ts"
import { closure, isPointRun, runs, type LineSet, type Run } from "../topology/real-line.ts"

// Medida de Lebesgue de uniones finitas de intervalos (exacta), descomposición de un abierto en cubos diádicos y
// conjuntos de tipo Cantor.

// La suma de las longitudes; `null` es ∞.
export function lebesgueMeasure(set: LineSet): Fraction | null {
  let total = ZERO
  for (const run of runs(set)) {
    if (!run.low || !run.high) return null
    total = add(total, sub(run.high, run.low))
  }
  return total
}

export type Cover = { intervals: { low: Fraction; high: Fraction }[]; total: Fraction }

// Recubrimiento por intervalos abiertos con suma de longitudes ≤ μ(A) + ε: cada tramo se alarga ε/2^{i+1} (la mitad
// por cada lado), así que lo añadido suma menos de ε. Solo si A está acotado.
export function openCover(set: LineSet, epsilon: Fraction): Cover | null {
  const list = runs(set)
  if (list.some((run) => !run.low || !run.high)) return null
  let total = ZERO
  const intervals = list.map((run, i) => {
    const extra = div(epsilon, fraction(BigInt(2) ** BigInt(i + 2)))
    const [low, high] = [sub(run.low!, extra), add(run.high!, extra)]
    total = add(total, sub(high, low))
    return { low, high }
  })
  return { intervals, total }
}

// Compacto K ⊆ A con μ(A \ K) < ε: se recorta cada extremo que no está en A.
export function innerCompact(set: LineSet, epsilon: Fraction): { runs: Run[]; lost: Fraction } | null {
  const list = runs(set)
  if (list.some((run) => !run.low || !run.high)) return null
  let lost = ZERO
  const kept: Run[] = []
  list.forEach((run, i) => {
    if (isPointRun(run)) {
      kept.push(run)
      return
    }
    const cut = div(epsilon, fraction(BigInt(2) ** BigInt(i + 2)))
    const low = run.closedLow ? run.low! : add(run.low!, cut)
    const high = run.closedHigh ? run.high! : sub(run.high!, cut)
    if (sign(sub(high, low)) < 0) {
      lost = add(lost, sub(run.high!, run.low!))
      return
    }
    lost = add(lost, sub(sub(run.high!, run.low!), sub(high, low)))
    kept.push({ low, high, closedLow: true, closedHigh: true })
  })
  return { runs: kept, lost }
}

export const closureMeasure = (set: LineSet) => lebesgueMeasure(closure(set, "usual"))

// --- Diádicos ------------------------------------------------------------------------------------

// Cubo diádico de orden n: [j/2ⁿ, (j+1)/2ⁿ) en cada eje (los apuntes escriben (j−1)/2ⁿ y j/2ⁿ).
export type DyadicInterval = { order: number; j: number }

export const MAX_ORDER_LINE = 8
export const MAX_ORDER_PLANE = 6

// Los de orden 1…N con la clausura dentro de O que no están en otro ya elegido (los más grandes posibles).
export function dyadicIntervals(set: LineSet, maxOrder: number): DyadicInterval[] {
  const found: DyadicInterval[] = []
  const open = runs(set).filter((run) => !isPointRun(run))
  for (let order = 1; order <= maxOrder; order++) {
    const scale = fraction(2 ** order)
    for (const run of open) {
      if (!run.low || !run.high) continue
      const from = Math.floor(toNumber(mul(run.low, scale)))
      const to = Math.ceil(toNumber(mul(run.high, scale)))
      for (let j = from; j < to; j++) {
        const [low, high] = [fraction(j, 2 ** order), fraction(j + 1, 2 ** order)]
        if (sign(sub(low, run.low)) <= 0 || sign(sub(run.high, high)) <= 0) continue
        if (found.some((other) => other.order < order && Math.floor(j / 2 ** (order - other.order)) === other.j)) continue
        found.push({ order, j })
      }
    }
  }
  return found
}
export const dyadicTotal = (list: DyadicInterval[]) => list.reduce((sum, { order }) => add(sum, fraction(1, 2 ** order)), ZERO)

export type DyadicSquare = { order: number; i: number; j: number }
export type PlaneShape = "disco" | "triangulo" | "corona" | "rombo"

// Abiertos de ℝ² con su área. `inside(x0, y0, x1, y1)`: si el cuadrado cerrado cabe en O.
export const PLANE_SHAPES: Record<PlaneShape, { label: string; tex: string; area: number; box: [number, number]; inside: (x0: number, y0: number, x1: number, y1: number) => boolean; outline: (t: number) => [number, number][] }> = {
  disco: {
    label: "Disco abierto",
    tex: "\\{x^2+y^2<1\\}",
    area: Math.PI,
    box: [-1, 1],
    inside: (x0, y0, x1, y1) => farthest(x0, y0, x1, y1) < 1,
    outline: (t) => [[Math.cos(2 * Math.PI * t), Math.sin(2 * Math.PI * t)]],
  },
  corona: {
    label: "Corona circular",
    tex: "\\{\\tfrac14<x^2+y^2<1\\}",
    area: (Math.PI * 3) / 4,
    box: [-1, 1],
    inside: (x0, y0, x1, y1) => farthest(x0, y0, x1, y1) < 1 && nearest(x0, y0, x1, y1) > 0.25,
    outline: (t) => [[Math.cos(2 * Math.PI * t), Math.sin(2 * Math.PI * t)], [Math.cos(2 * Math.PI * t) / 2, Math.sin(2 * Math.PI * t) / 2]],
  },
  triangulo: {
    label: "Triángulo",
    tex: "\\{0<y<x<1\\}",
    area: 0.5,
    box: [0, 1],
    inside: (x0, y0, x1, y1) => y0 > 0 && x1 < 1 && y1 < x0,
    outline: (t) => [t < 1 / 3 ? [3 * t, 0] : t < 2 / 3 ? [1, 3 * t - 1] : [3 - 3 * t, 3 - 3 * t]],
  },
  rombo: {
    label: "Rombo |x| + |y| < 1",
    tex: "\\{|x|+|y|<1\\}",
    area: 2,
    box: [-1, 1],
    inside: (x0, y0, x1, y1) => Math.max(Math.abs(x0), Math.abs(x1)) + Math.max(Math.abs(y0), Math.abs(y1)) < 1,
    outline: (t) => {
      const s = (4 * t) % 4
      const k = Math.floor(s)
      const r = s - k
      return [[[1 - r, r], [-r, 1 - r], [r - 1, -r], [r, r - 1]][k] as [number, number]]
    },
  },
}
const farthest = (x0: number, y0: number, x1: number, y1: number) => Math.max(x0 * x0, x1 * x1) + Math.max(y0 * y0, y1 * y1)
const nearest = (x0: number, y0: number, x1: number, y1: number) => (x0 * x1 <= 0 ? 0 : Math.min(x0 * x0, x1 * x1)) + (y0 * y1 <= 0 ? 0 : Math.min(y0 * y0, y1 * y1))

export function dyadicSquares(shape: PlaneShape, maxOrder: number): DyadicSquare[] {
  const { inside, box } = PLANE_SHAPES[shape]
  const found: DyadicSquare[] = []
  const taken = new Set<string>()
  for (let order = 1; order <= maxOrder; order++) {
    const side = 1 / 2 ** order
    for (let i = box[0] * 2 ** order; i < box[1] * 2 ** order; i++) {
      for (let j = box[0] * 2 ** order; j < box[1] * 2 ** order; j++) {
        let covered = false
        for (let up = 1; up < order && !covered; up++) covered = taken.has(`${order - up}|${Math.floor(i / 2 ** up)}|${Math.floor(j / 2 ** up)}`)
        if (covered || !inside(i * side, j * side, (i + 1) * side, (j + 1) * side)) continue
        found.push({ order, i, j })
        taken.add(`${order}|${i}|${j}`)
      }
    }
  }
  return found
}
export const squaresArea = (list: DyadicSquare[]) => list.reduce((sum, { order }) => sum + 4 ** -order, 0)

// --- Cantor --------------------------------------------------------------------------------------

export const MAX_CANTOR_STEPS = 7

export type CantorStep = { step: number; intervals: { low: Fraction; high: Fraction }[]; removed: Fraction; measure: Fraction }

// En el paso n se quita, del centro de cada uno de los 2^{n−1} intervalos, un abierto de longitud α/3ⁿ. Con α = 1 es
// el ternario (se quitan los tercios centrales); con α < 1 queda un cerrado de interior vacío y medida 1 − α.
export function cantorSteps(alpha: Fraction, steps: number): CantorStep[] {
  let intervals = [{ low: ZERO, high: ONE }]
  let measure = ONE
  const list: CantorStep[] = [{ step: 0, intervals, removed: ZERO, measure }]
  for (let n = 1; n <= steps; n++) {
    const gap = div(alpha, fraction(BigInt(3) ** BigInt(n)))
    const half = fraction(1, 2)
    intervals = intervals.flatMap(({ low, high }) => {
      const side = mul(sub(sub(high, low), gap), half)
      return [{ low, high: add(low, side) }, { low: sub(high, side), high }]
    })
    const removed = mul(gap, fraction(BigInt(2) ** BigInt(n - 1)))
    measure = sub(measure, removed)
    list.push({ step: n, intervals, removed, measure })
  }
  return list
}
export const cantorMeasure = (alpha: Fraction) => sub(ONE, alpha)

// Desarrollo en base 3 de un número de [0, 1], para saber si está en el ternario: hace falta uno sin ningún 1.
export function ternary(x: Fraction, digits = 24): { digits: number[]; inCantor: boolean; periodStart: number | null } {
  const list: number[] = []
  const seen = new Map<string, number>()
  let rest = x
  while (list.length < digits) {
    const key = `${rest.n}/${rest.d}`
    if (seen.has(key)) return { digits: list, inCantor: true, periodStart: seen.get(key)! }
    seen.set(key, list.length)
    const scaled = mul(rest, fraction(3))
    let digit = Number(scaled.n / scaled.d)
    const remainder = sub(scaled, fraction(digit))
    // Si queda un 1 exacto (0,…1), vale también 0,…0222…; y el 1 entero es 0,222…
    if (isZero(remainder) && digit === 1) return { digits: [...list, 0, 2], inCantor: true, periodStart: list.length + 1 }
    if (digit === 3) digit = 2
    if (digit === 1) return { digits: [...list, 1], inCantor: false, periodStart: null }
    list.push(digit)
    rest = sub(scaled, fraction(digit))
  }
  return { digits: list, inCantor: true, periodStart: null }
}
