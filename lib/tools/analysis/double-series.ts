// Series dobles Σ a_{n,m} (n es la fila y m la columna, como en los apuntes) y la enumeración diagonal de ℕ × ℕ.

export type Term = (n: number, m: number) => number

// m-ésimo par de la enumeración por diagonales: (i, j) ↦ (i + j − 2)(i + j − 1)/2 + i.
export const pairToIndex = (i: number, j: number) => ((i + j - 2) * (i + j - 1)) / 2 + i
export function indexToPair(k: number): { i: number; j: number } {
  // La diagonal s = i + j − 1 es la mayor con s(s − 1)/2 < k.
  let s = Math.ceil((Math.sqrt(8 * k + 1) - 1) / 2)
  while ((s * (s - 1)) / 2 >= k) s--
  while ((s * (s + 1)) / 2 < k) s++
  const i = k - (s * (s - 1)) / 2
  return { i, j: s + 1 - i }
}

export const SIZES = [1, 2, 5, 10, 20, 50, 100, 200, 400]

export type Limit = { kind: "converge" | "diverge" | "dudosa"; value: number }

// ¿Se estabiliza una lista de sumas parciales tomadas en N, 2N, 4N? Con los incrementos menguando de forma
// geométrica se extrapola el límite (Aitken).
export function settle(values: number[]): Limit {
  const [a, b, c] = values.slice(-3)
  if (![a, b, c].every(Number.isFinite)) return { kind: "diverge", value: c }
  const [d1, d2] = [b - a, c - b]
  const scale = Math.max(1, Math.abs(c))
  if (Math.abs(d2) < 1e-10 * scale) return { kind: "converge", value: tidy(c) }
  const ratio = d2 / d1
  if (Math.abs(ratio) < 0.8) return { kind: "converge", value: tidy(c + (d2 * ratio) / (1 - ratio)) }
  if (ratio > 0.95) return { kind: "diverge", value: Math.sign(d2) * Infinity }
  return { kind: "dudosa", value: c }
}
const tidy = (x: number) => {
  const rounded = Number(x.toPrecision(7))
  return Math.abs(rounded) < 1e-9 ? 0 : rounded
}

export type SeriesReport = {
  rectangles: { size: number; sum: number; absolute: number }[]
  square: Limit
  absolute: Limit
  rows: { index: number; sum: Limit }[]
  columns: { index: number; sum: Limit }[]
  byRows: Limit
  byColumns: Limit
  byDiagonals: Limit
}

const HALVES = [100, 200, 400]
// En las sumas reiteradas se cuentan menos filas que términos por fila: en las últimas faltaría la cola.
const OUTER = [25, 50, 100]

export function analyseSeries(term: Term): SeriesReport | { error: string } {
  const N = SIZES[SIZES.length - 1]
  const table = Array.from({ length: N }, (_, n) => Float64Array.from({ length: N }, (_, m) => term(n + 1, m + 1)))
  for (let n = 0; n < 40; n++) for (let m = 0; m < 40; m++) if (!Number.isFinite(table[n][m])) return { error: `El término (${n + 1}, ${m + 1}) no está definido.` }
  const rowSum = (n: number, upTo: number) => {
    let sum = 0
    for (let m = 0; m < upTo; m++) sum += table[n][m]
    return sum
  }
  const columnSum = (m: number, upTo: number) => {
    let sum = 0
    for (let n = 0; n < upTo; n++) sum += table[n][m]
    return sum
  }
  // Sumas en cuadrados N × N, añadiendo una fila y una columna cada vez.
  const squares: number[] = [0]
  const absolutes: number[] = [0]
  for (let k = 1; k <= N; k++) {
    let [sum, absolute] = [table[k - 1][k - 1], Math.abs(table[k - 1][k - 1])]
    for (let i = 0; i < k - 1; i++) {
      sum += table[k - 1][i] + table[i][k - 1]
      absolute += Math.abs(table[k - 1][i]) + Math.abs(table[i][k - 1])
    }
    squares.push(squares[k - 1] + sum)
    absolutes.push(absolutes[k - 1] + absolute)
  }
  const line = (sum: (index: number, upTo: number) => number, index: number) => settle(HALVES.map((size) => sum(index, size)))
  // Suma reiterada: primero cada fila (hasta su límite) y luego las filas.
  const repeated = (sum: (index: number, upTo: number) => number): Limit => {
    const totals: number[] = [0]
    for (let index = 0; index < OUTER[2]; index++) {
      const limit = line(sum, index)
      if (limit.kind !== "converge") {
        // Muy adentro, 400 términos no bastan: se usa lo que hay si es pequeño.
        if (index < 20) return { kind: limit.kind, value: limit.value }
        totals.push(totals[index] + sum(index, N))
      } else totals.push(totals[index] + limit.value)
    }
    return settle(OUTER.map((size) => totals[size]))
  }
  const diagonals: number[] = [0]
  for (let s = 1; s <= N; s++) {
    let sum = 0
    for (let i = 0; i < s; i++) sum += table[i][s - 1 - i]
    diagonals.push(diagonals[s - 1] + sum)
  }
  return {
    rectangles: SIZES.map((size) => ({ size, sum: squares[size], absolute: absolutes[size] })),
    square: settle(HALVES.map((size) => squares[size])),
    absolute: settle(HALVES.map((size) => absolutes[size])),
    rows: Array.from({ length: 6 }, (_, n) => ({ index: n + 1, sum: line(rowSum, n) })),
    columns: Array.from({ length: 6 }, (_, m) => ({ index: m + 1, sum: line(columnSum, m) })),
    byRows: repeated(rowSum),
    byColumns: repeated(columnSum),
    byDiagonals: settle(HALVES.map((size) => diagonals[size])),
  }
}
