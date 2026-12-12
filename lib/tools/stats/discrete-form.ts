import { parseNumber } from "../parse-number.ts"
import type { DiscreteQuery } from "./binomial.ts"

// Formulario de las distribuciones discretas: de los textos de los campos a una consulta, y su
// notación P(…) en LaTeX.

export const DISCRETE_MODES = [
  { value: "eq", label: "P(X = k)" },
  { value: "le", label: "P(X ≤ k)" },
  { value: "lt", label: "P(X < k)" },
  { value: "ge", label: "P(X ≥ k)" },
  { value: "gt", label: "P(X > k)" },
  { value: "between", label: "P(a ≤ X ≤ b)" },
] as const

export type DiscreteMode = (typeof DISCRETE_MODES)[number]["value"]

export const isDiscreteMode = (value: string): value is DiscreteMode => DISCRETE_MODES.some((mode) => mode.value === value)

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

// Entero entre 0 y `max` (por ejemplo, `n` en la binomial).
export function parseCount(text: string, max: number, name: string): Parsed<number> {
  const value = parseNumber(text)
  if (value == null) return { ok: false, error: `${name} tiene que ser un número.` }
  if (!Number.isInteger(value)) return { ok: false, error: `${name} tiene que ser un número entero.` }
  if (value < 0) return { ok: false, error: `${name} no puede ser negativo.` }
  if (value > max) return { ok: false, error: `${name} no puede ser mayor que ${max}.` }
  return { ok: true, value }
}

export function buildDiscreteQuery(mode: DiscreteMode, k: string, a: string, b: string, max: number): Parsed<DiscreteQuery> {
  if (mode === "between") {
    const lo = parseCount(a, max, "a")
    if (!lo.ok) return lo
    const hi = parseCount(b, max, "b")
    if (!hi.ok) return hi
    if (lo.value > hi.value) return { ok: false, error: "a no puede ser mayor que b." }
    return { ok: true, value: { type: "between", a: lo.value, b: hi.value } }
  }
  const count = parseCount(k, max, "k")
  if (!count.ok) return count
  return { ok: true, value: { type: mode, k: count.value } }
}

export function queryTex(query: DiscreteQuery): string {
  switch (query.type) {
    case "eq":
      return `P(X=${query.k})`
    case "le":
      return `P(X\\le ${query.k})`
    case "lt":
      return `P(X<${query.k})`
    case "ge":
      return `P(X\\ge ${query.k})`
    case "gt":
      return `P(X>${query.k})`
    case "between":
      return `P(${query.a}\\le X\\le ${query.b})`
  }
}

// Valores que entran en la consulta, acotados por `max` (Infinity en la Poisson).
export function queryRange(query: DiscreteQuery, max: number): [number, number] {
  const range: [number, number] = (() => {
    switch (query.type) {
      case "eq":
        return [query.k, query.k]
      case "le":
        return [0, query.k]
      case "lt":
        return [0, query.k - 1]
      case "ge":
        return [query.k, Infinity]
      case "gt":
        return [query.k + 1, Infinity]
      case "between":
        return [query.a, query.b]
    }
  })()
  return [Math.max(0, range[0]), Math.min(max, range[1])]
}

// Tramo de valores que se dibuja y se tabula: todo si cabe; si no, ±4 desviaciones típicas de la media
// y, como mucho, `limit` valores alrededor de `focus`.
export function discreteWindow(options: { max: number; mean: number; sd: number; focus: number; limit: number; spread?: number }): [number, number] {
  const { max, mean, sd, focus, limit, spread = 4 } = options
  const top = Number.isFinite(max) ? max : Math.ceil(mean + 8 * sd + 10)
  let lo = Math.max(0, Math.floor(mean - spread * sd))
  let hi = Math.min(top, Math.ceil(mean + spread * sd))
  if (top + 1 <= limit) return [0, top]
  if (hi - lo + 1 > limit) {
    const center = Math.min(Math.max(Math.round(focus), 0), top)
    lo = Math.max(0, center - Math.floor(limit / 2))
    hi = Math.min(top, lo + limit - 1)
    lo = Math.max(0, hi - limit + 1)
  }
  return [lo, hi]
}

// Marcas «redondas» para un eje (1, 2, 5 × 10^n) entre `min` y `max`.
export function niceTicks(min: number, max: number, count = 6): number[] {
  if (!(max > min)) return [min]
  const rough = (max - min) / Math.max(1, count - 1)
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = ([1, 2, 5, 10].find((m) => m * magnitude >= rough) ?? 10) * magnitude
  const ticks: number[] = []
  for (let value = Math.ceil(min / step) * step; value <= max + step * 1e-9; value += step) {
    ticks.push(Number(value.toPrecision(12)))
  }
  return ticks
}

