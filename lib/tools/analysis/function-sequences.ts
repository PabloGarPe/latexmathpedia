import { addIntegrals, integrate, sampleGrid, type Integral } from "./quadrature.ts"
import { boundValue, pieceBreaks, piecewise, type Piece } from "./piecewise.ts"

// Sucesiones de funciones f_n(x) y el paso al límite bajo la integral: monotonía, límite puntual y uniforme, y los
// teoremas de la convergencia monótona y dominada. Un contraejemplo es una prueba; que algo se cumpla en los
// valores mirados, no: la herramienta lo dice.

export type Sequence = { pieces: Piece[]; limit: Piece[] | null }

export const INDICES = [1, 2, 5, 10, 20, 50, 100, 1000]

const LAST = 1e6

// Extremos entre los que hay que mirar: los de todos los tramos, para los n probados.
function domain({ pieces, limit }: Sequence): [number, number] {
  const ends = [...pieces.flatMap((piece) => [1, 2, 10, LAST].flatMap((n) => [boundValue(piece.from, n), boundValue(piece.to, n)])), ...(limit ?? []).flatMap((piece) => [boundValue(piece.from), boundValue(piece.to)])]
  return [Math.min(...ends), Math.max(...ends)]
}
export const sequenceDomain = domain

const integralAt = (pieces: Piece[], n: number): Integral =>
  addIntegrals(pieces.map((piece) => integrate((x) => valueAt(piece, x, n), boundValue(piece.from, n), boundValue(piece.to, n))))
const valueAt = (piece: Piece, x: number, n: number) => piecewise([{ ...piece, from: { infinite: -1 }, to: { infinite: 1 } }], n)(x)

// Puntos donde mirar: una malla, los cortes de cada f_n y puntos muy cerca de cada corte.
function probes(sequence: Sequence, indices: number[]): number[] {
  const [from, to] = domain(sequence)
  const grid = sampleGrid(Math.max(from, -1e6), Math.min(to, 1e6), 160)
  const cuts = [...indices.flatMap((n) => pieceBreaks(sequence.pieces, n)), ...(sequence.limit ? pieceBreaks(sequence.limit) : [])]
  const close = cuts.flatMap((x) => [x, ...[1e-1, 1e-2, 1e-3, 1e-5].flatMap((h) => [x - h * Math.max(1e-3, Math.abs(x)), x + h * Math.max(1e-3, Math.abs(x))])])
  const small = [from, to].filter(Number.isFinite).flatMap((x) => Array.from({ length: 24 }, (_, k) => 2 ** -k).flatMap((h) => [x - h, x + h]))
  return [...new Set([...grid, ...close, ...small])].filter((x) => x >= from && x <= to).sort((a, b) => a - b)
}

export type Monotone = { kind: "creciente" | "decreciente" | "constante" | "no"; up?: { x: number; n: number }; down?: { x: number; n: number } }

export function monotonicity(sequence: Sequence): Monotone {
  const indices = [...Array.from({ length: 13 }, (_, i) => i + 1), 40, 41]
  const functions = indices.map((n) => piecewise(sequence.pieces, n))
  let up: Monotone["up"]
  let down: Monotone["down"]
  // Por orden de n, para dar el contraejemplo con el menor.
  const points = probes(sequence, indices.slice(0, 5))
  for (let i = 1; i < indices.length; i++) {
    for (const x of points) {
      const [before, after] = [functions[i - 1](x), functions[i](x)]
      const tolerance = 1e-12 * Math.max(1, Math.abs(before))
      if (!up && after > before + tolerance) up = { x, n: indices[i - 1] }
      if (!down && after < before - tolerance) down = { x, n: indices[i - 1] }
    }
    if (up && down) return { kind: "no", up, down }
  }
  return { kind: up ? "creciente" : down ? "decreciente" : "constante", up, down }
}

export type Trend = { kind: "cero" | "valor" | "infinito" | "dudosa"; value: number }

// Hacia dónde va una lista de valores en n = …, 10, 100, 1000…
export function trend(values: number[]): Trend {
  const last = values[values.length - 1]
  if (!Number.isFinite(last)) return { kind: Number.isNaN(last) ? "dudosa" : "infinito", value: last }
  const [a, b] = [values[values.length - 3], values[values.length - 2]]
  const largest = Math.max(...values.map(Math.abs))
  if (Math.abs(last) < 1e-12 || (Math.abs(last) < 0.7 * Math.abs(b) && Math.abs(b) < 0.7 * Math.abs(a) && Math.abs(last) < 0.05 * largest)) return { kind: "cero", value: 0 }
  if (Math.abs(last) > 1.4 * Math.abs(b) && Math.abs(b) > 1.4 * Math.abs(a)) return { kind: "infinito", value: Math.sign(last) * Infinity }
  if (Math.abs(last - b) <= 5e-3 * Math.max(1e-9, Math.abs(last))) {
    const rounded = Number(last.toPrecision(3))
    return { kind: "valor", value: Math.abs(rounded - last) < 4e-3 * Math.abs(last) ? rounded : last }
  }
  return { kind: "dudosa", value: last }
}

export type SequenceRow = { n: number; integral: Integral; sup: number | null }

// La mejor función que domina a f₁…f_N es g_N = máx |f_n|: si ∫ g_N crece sin parar, ninguna función sumable domina
// a toda la sucesión.
export function envelopeIntegral(pieces: Piece[], count: number): number {
  const functions = Array.from({ length: count }, (_, i) => piecewise(pieces, i + 1))
  const g = (x: number) => functions.reduce((most, f) => Math.max(most, Math.abs(f(x)) || 0), 0)
  const all = Array.from({ length: count }, (_, i) => pieces.flatMap((piece) => [boundValue(piece.from, i + 1), boundValue(piece.to, i + 1)])).flat()
  const [from, to] = [Math.min(...all), Math.max(...all)]
  const finite = [...new Set(all.filter(Number.isFinite))].sort((a, b) => a - b)
  const tail = (at: number, side: 1 | -1) => integrate((t) => g(at + side * t), 0, Infinity, [], { maxLevel: 5 })
  let total = 0
  if (from === -Infinity) total += tail(finite[0] ?? 0, -1).value
  if (to === Infinity) total += tail(finite.at(-1) ?? 0, 1).value
  // Entre cortes seguidos, los que están muy juntos basta con pocos nodos; si solo hay un tramo, más nivel.
  const level = finite.length > 12 ? 3 : 6
  for (let i = 1; i < finite.length; i++) total += quick(g, finite[i - 1], finite[i], level)
  return total
}

// Regla de 8 nodos de Gauss con cambio que amontona nodos en los extremos.
const NODES = [0.1834346424956498, 0.525532409916329, 0.7966664774136267, 0.9602898564975363]
const WEIGHTS = [0.362683783378362, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763]
function quick(f: (x: number) => number, a: number, b: number, level: number): number {
  const panels = 2 ** (level - 3) * 2
  let sum = 0
  for (let p = 0; p < panels; p++) {
    NODES.forEach((node, k) => {
      for (const sign of [-1, 1]) {
        const s = (p + (1 + sign * node) / 2) / panels
        sum += (WEIGHTS[k] / (2 * panels)) * (b - a) * 6 * s * (1 - s) * f(a + (b - a) * s * s * (3 - 2 * s))
      }
    })
  }
  return sum
}

export const ENVELOPE_COUNTS = [1, 2, 4, 8, 16, 32, 64]

export type SequenceReport = {
  monotone: Monotone
  nonnegative: boolean
  rows: SequenceRow[]
  // Hacia dónde van ∫ f_n y sup |f_n − f|.
  integralTrend: Trend
  supTrend: Trend | null
  // ¿f_n(x) → f(x) en los puntos mirados? «casi» si solo falla en alguno suelto (convergencia μ-a.e.).
  pointwise: { holds: "si" | "casi" | "no"; x?: number; value?: number } | null
  limitIntegral: Integral | null
  envelope: { count: number; value: number }[]
  dominated: "si" | "no" | "dudosa"
  // lím ∫ f_n = ∫ f.
  exchange: "si" | "no" | "dudosa"
}

export function analyseSequence(sequence: Sequence): SequenceReport | { error: string } {
  const { pieces, limit } = sequence
  const f = limit ? piecewise(limit) : null
  const points = probes(sequence, [1, 2, 3, 10])
  for (const n of [1, 2, 10]) {
    const fn = piecewise(pieces, n)
    const wrong = sampleGrid(...bounded(sequence), 60).slice(1, -1).find((x) => Number.isNaN(fn(x)))
    if (wrong !== undefined) return { error: `f_n no está definida en x = ${Number(wrong.toPrecision(3))} para n = ${n}.` }
  }
  const sup = (n: number) => {
    if (!f) return null
    const fn = piecewise(pieces, n)
    const near = probes(sequence, [n])
    let best = 0
    let where = near[0]
    for (const x of near) {
      const gap = Math.abs(fn(x) - f(x))
      if (gap > best) [best, where] = [gap, x]
    }
    // Se afina alrededor del mayor, tres veces.
    const i = near.indexOf(where)
    let [low, high] = [near[Math.max(i - 3, 0)], near[Math.min(i + 3, near.length - 1)]]
    for (let round = 0; round < 3; round++) {
      const width = (high - low) / 60
      for (let k = 1; k < 60; k++) {
        const gap = Math.abs(fn(low + k * width) - f(low + k * width))
        if (gap > best) [best, where] = [gap, low + k * width]
      }
      ;[low, high] = [Math.max(low, where - width), Math.min(high, where + width)]
    }
    return best
  }
  const rows = INDICES.map((n) => ({ n, integral: integralAt(pieces, n), sup: sup(n) }))
  const long = [10, 100, 1000, 10000]
  const integralTrend = trend(long.map((n) => integralAt(pieces, n).value))
  const supTrend = f ? trend(long.map((n) => sup(n)!)) : null

  let pointwise: SequenceReport["pointwise"] = null
  if (f) {
    const far = [1e4, 1e5, LAST].map((n) => piecewise(pieces, n))
    // Los puntos a menos de 1e−3 de un extremo tardan demasiado: no dicen nada con n ≤ 10⁶.
    const [from, to] = domain(sequence)
    const clear = points.filter((x) => (x === from || x - from > 2e-2) && (x === to || to - x > 2e-2) && Math.abs(x) < 1e3)
    const wrong = clear.filter((x) => {
      const gaps = far.map((fn) => Math.abs(fn(x) - f(x)))
      return !(gaps[2] < 1e-2 * Math.max(1, Math.abs(f(x))) || gaps[2] < 0.5 * gaps[0])
    })
    pointwise = wrong.length === 0 ? { holds: "si" } : { holds: wrong.length <= 2 ? "casi" : "no", x: wrong[0], value: far[2](wrong[0]) }
  }

  const envelope = ENVELOPE_COUNTS.map((count) => ({ count, value: envelopeIntegral(pieces, count) }))
  const growth = envelope.slice(1).map((item, i) => item.value - envelope[i].value)
  const [before, last] = growth.slice(-2)
  const size = envelope.at(-1)!.value
  const dominated = !Number.isFinite(size) ? "no" : last <= 1e-3 * Math.max(size, 1e-9) || last < 0.72 * before ? "si" : last > 0.9 * before ? "no" : "dudosa"

  const limitIntegral = limit ? addIntegrals(limit.map((piece) => integrate((x) => valueAt(piece, x, 0), boundValue(piece.from), boundValue(piece.to)))) : null
  let exchange: SequenceReport["exchange"] = "dudosa"
  if (limitIntegral && limitIntegral.status !== "indefinida" && integralTrend.kind !== "dudosa") {
    const [left, right] = [integralTrend.value, limitIntegral.value]
    exchange = left === right || Math.abs(left - right) <= 6e-3 * Math.max(1, Math.abs(right)) ? "si" : "no"
  }
  return {
    monotone: monotonicity(sequence),
    nonnegative: [1, 2, 3, 10].every((n) => points.every((x) => !(piecewise(pieces, n)(x) < 0))),
    rows,
    integralTrend,
    supTrend,
    pointwise,
    limitIntegral,
    envelope,
    dominated,
    exchange,
  }
}

function bounded(sequence: Sequence): [number, number] {
  const [from, to] = domain(sequence)
  return [Math.max(from, to === Infinity ? -50 : to - 100, -50), Math.min(to, 50)]
}
export const plotWindow = bounded
