import gammainc from "@stdlib/math-base-special-gammainc"
import chiSquarePdfBase from "@stdlib/stats-base-dists-chisquare-pdf"
import chiSquareQuantileBase from "@stdlib/stats-base-dists-chisquare-quantile"

// χ² con `df` grados de libertad (entero ≥ 1). La función de distribución sale de la gamma incompleta
// regularizada de `@stdlib` (P(df/2, x/2) y su complementaria Q): con Q la cola derecha no pierde
// cifras (1 − F daría 0 mucho antes). La densidad y el cuantil son los de `@stdlib`.

export const CHI_SQUARE_MAX_DF = 1_000_000

export const chiSquarePdf = (df: number, x: number) => (x < 0 ? 0 : chiSquarePdfBase(x, df))

// P(X ≤ x)
export const chiSquareCdf = (df: number, x: number) => (x <= 0 ? 0 : gammainc(x / 2, df / 2, true, false))

// P(X ≥ x)
export const chiSquareUpper = (df: number, x: number) => (x <= 0 ? 1 : gammainc(x / 2, df / 2, true, true))

// P(a ≤ X ≤ b): por la cola derecha si queda a la derecha de la media, para conservar las cifras.
export function chiSquareRange(df: number, a: number, b: number): number {
  const value = a >= df ? chiSquareUpper(df, a) - chiSquareUpper(df, b) : chiSquareCdf(df, b) - chiSquareCdf(df, a)
  return Math.max(0, value)
}

export type ChiSquareQuery = { type: "le"; x: number } | { type: "ge"; x: number } | { type: "between"; a: number; b: number }

export function chiSquareQuery(df: number, query: ChiSquareQuery): number {
  switch (query.type) {
    case "le":
      return chiSquareCdf(df, query.x)
    case "ge":
      return chiSquareUpper(df, query.x)
    case "between":
      return chiSquareRange(df, query.a, query.b)
  }
}

// El valor con P(X ≤ x) = p, para 0 < p < 1.
export const chiSquareQuantile = (df: number, p: number) => chiSquareQuantileBase(p, df)
