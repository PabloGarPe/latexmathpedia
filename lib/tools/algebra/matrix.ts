// Gauss y Gauss-Jordan exactos, con el registro de las operaciones elementales: determinante, inversa,
// rango, núcleo y discusión de sistemas (Rouché-Frobenius).

import { add, div, equals, fraction, fractionTex, gcd, isOne, isZero, mul, neg, ONE, parseFraction, sign, sub, ZERO, type Fraction } from "./fraction.ts"

export type Matrix = Fraction[][]
export type RowStep = { tex: string; matrix: Matrix }

export const MAX_SIDE = 8

// Una fila por línea; valores separados por espacios o punto y coma (la coma es el decimal). La barra
// «|» de una matriz ampliada se ignora.
export function parseMatrix(text: string, maxColumns = MAX_SIDE): { ok: true; value: Matrix } | { ok: false; error: string } {
  const lines = text.split("\n").map((line) => line.replace(/\|/g, " ").trim()).filter(Boolean)
  if (lines.length === 0) return { ok: false, error: "Escribe la matriz, una fila por línea." }
  if (lines.length > MAX_SIDE) return { ok: false, error: `Como mucho ${MAX_SIDE} filas.` }
  const value: Matrix = []
  for (const [index, line] of lines.entries()) {
    const row: Fraction[] = []
    for (const token of line.split(/[\s;]+/)) {
      if (token === "") continue
      const entry = parseFraction(token)
      if (!entry) return { ok: false, error: `Fila ${index + 1}: no entiendo «${token.slice(0, 20)}».` }
      row.push(entry)
    }
    if (row.length === 0 || (value.length > 0 && row.length !== value[0].length)) return { ok: false, error: `Fila ${index + 1}: todas las filas necesitan el mismo número de valores.` }
    if (row.length > maxColumns) return { ok: false, error: `Como mucho ${maxColumns} columnas.` }
    value.push(row)
  }
  return { ok: true, value }
}

const copy = (m: Matrix): Matrix => m.map((row) => [...row])

export const identity = (n: number): Matrix => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? ONE : ZERO)))

export const transpose = (m: Matrix): Matrix => m[0].map((_, j) => m.map((row) => row[j]))

export const multiply = (a: Matrix, b: Matrix): Matrix =>
  a.map((row) => b[0].map((_, j) => row.reduce((sum, value, k) => add(sum, mul(value, b[k][j])), ZERO)))

export const isSymmetric = (m: Matrix) => m.length === m[0].length && m.every((row, i) => row.every((value, j) => equals(value, m[j][i])))

export function matrixTex(m: Matrix, augmentedAt?: number): string {
  const columns = m[0]?.length ?? 0
  const format = augmentedAt == null || augmentedAt >= columns ? "r".repeat(columns) : `${"r".repeat(augmentedAt)}|${"r".repeat(columns - augmentedAt)}`
  const separator = m.some((row) => row.some((value) => value.d !== BigInt(1))) ? "\\\\[4pt]" : "\\\\"
  return `\\left(\\begin{array}{${format}}${m.map((row) => row.map(fractionTex).join(" & ")).join(separator)}\\end{array}\\right)`
}

const row = (index: number) => `F_{${index + 1}}`

// «F₂ → F₂ − 3F₁»
function combination(target: number, factor: Fraction, pivot: number) {
  const magnitude = sign(factor) < 0 ? neg(factor) : factor
  return `${row(target)}\\to ${row(target)}${sign(factor) < 0 ? "+" : "-"}${isOne(magnitude) ? "" : fractionTex(magnitude)}${row(pivot)}`
}

// Fila con un pivote no nulo en la columna, prefiriendo un ±1 (cuentas más limpias).
function pivotRow(m: Matrix, from: number, column: number): number {
  let found = -1
  for (let i = from; i < m.length; i++) {
    if (isZero(m[i][column])) continue
    if (m[i][column].d === m[i][column].n || m[i][column].d === -m[i][column].n) return i
    if (found < 0) found = i
  }
  return found
}

// Forma escalonada reducida. Solo se buscan pivotes en las primeras `columns` columnas.
export function rref(input: Matrix, columns = input[0].length) {
  const m = copy(input)
  const steps: RowStep[] = []
  const pivots: number[] = []
  let r = 0
  for (let c = 0; c < columns && r < m.length; c++) {
    const p = pivotRow(m, r, c)
    if (p < 0) continue
    if (p !== r) {
      ;[m[p], m[r]] = [m[r], m[p]]
      steps.push({ tex: `${row(r)}\\leftrightarrow ${row(p)}`, matrix: copy(m) })
    }
    if (!isOne(m[r][c])) {
      const factor = div(ONE, m[r][c])
      m[r] = m[r].map((value) => mul(value, factor))
      steps.push({ tex: `${row(r)}\\to ${fractionTex(factor)}\\,${row(r)}`, matrix: copy(m) })
    }
    const operations: string[] = []
    for (let i = 0; i < m.length; i++) {
      const factor = m[i][c]
      if (i === r || isZero(factor)) continue
      m[i] = m[i].map((value, j) => sub(value, mul(factor, m[r][j])))
      operations.push(combination(i, factor, r))
    }
    if (operations.length) steps.push({ tex: operations.join(",\\ "), matrix: copy(m) })
    pivots.push(c)
    r++
  }
  return { matrix: m, pivots, steps }
}

export const rank = (m: Matrix) => rref(m).pivots.length

// Determinante triangulando: cada intercambio de filas cambia el signo.
export function determinant(input: Matrix) {
  const m = copy(input)
  const steps: RowStep[] = []
  const n = m.length
  let swaps = 0
  for (let c = 0; c < n; c++) {
    const p = pivotRow(m, c, c)
    if (p < 0) return { value: ZERO, swaps, steps, triangular: m }
    if (p !== c) {
      ;[m[p], m[c]] = [m[c], m[p]]
      swaps++
      steps.push({ tex: `${row(c)}\\leftrightarrow ${row(p)}`, matrix: copy(m) })
    }
    const operations: string[] = []
    for (let i = c + 1; i < n; i++) {
      if (isZero(m[i][c])) continue
      const factor = div(m[i][c], m[c][c])
      m[i] = m[i].map((value, j) => sub(value, mul(factor, m[c][j])))
      operations.push(combination(i, factor, c))
    }
    if (operations.length) steps.push({ tex: operations.join(",\\ "), matrix: copy(m) })
  }
  const product = m.reduce((value, current, i) => mul(value, current[i]), ONE)
  return { value: swaps % 2 ? neg(product) : product, swaps, steps, triangular: m }
}

// Gauss-Jordan sobre (A | I). `inverse` es `null` si A es singular.
export function inverse(m: Matrix) {
  const n = m.length
  const unit = identity(n)
  const { matrix, pivots, steps } = rref(m.map((current, i) => [...current, ...unit[i]]), n)
  return { inverse: pivots.length === n ? matrix.map((current) => current.slice(n)) : null, rank: pivots.length, steps }
}

// Vector de un núcleo con enteros sin factor común y el primer no nulo positivo.
export function integerVector(vector: Fraction[]): Fraction[] {
  const lcm = vector.reduce((value, x) => (value / gcd(value, x.d)) * x.d, BigInt(1))
  const scaled = vector.map((x) => x.n * (lcm / x.d))
  let divisor = scaled.reduce((value, x) => gcd(value, x), BigInt(0))
  if (divisor === BigInt(0)) return vector
  const first = scaled.find((x) => x !== BigInt(0))!
  if (first < BigInt(0)) divisor = -divisor
  return scaled.map((x) => fraction(x / divisor))
}

// Base del núcleo a partir de la forma reducida: un vector por variable libre.
function kernelBasis(reduced: Matrix, pivots: number[], n: number): Fraction[][] {
  const basis: Fraction[][] = []
  for (let free = 0; free < n; free++) {
    if (pivots.includes(free)) continue
    const vector = Array.from({ length: n }, (_, j) => (j === free ? ONE : ZERO))
    pivots.forEach((column, r) => (vector[column] = neg(reduced[r][free])))
    basis.push(vector)
  }
  return basis
}

export function nullspace(m: Matrix): Fraction[][] {
  const { matrix, pivots } = rref(m)
  return kernelBasis(matrix, pivots, m[0].length)
}

export type SystemKind = "SCD" | "SCI" | "SI"

// Sistema A·x = b dado por la matriz ampliada (la última columna es b).
export function solveSystem(augmented: Matrix) {
  const n = augmented[0].length - 1
  const { matrix, pivots, steps } = rref(augmented)
  const rankA = pivots.filter((column) => column < n).length
  const rankAb = pivots.length
  const kind: SystemKind = rankAb > rankA ? "SI" : rankA === n ? "SCD" : "SCI"
  const columns = pivots.filter((column) => column < n)
  const particular = kind === "SI" ? null : Array.from({ length: n }, (_, j) => (columns.includes(j) ? matrix[columns.indexOf(j)][n] : ZERO))
  const basis = kind === "SCI" ? kernelBasis(matrix, columns, n) : []
  const free = Array.from({ length: n }, (_, j) => j).filter((j) => !columns.includes(j))
  return { n, rankA, rankAb, kind, particular, basis, free: kind === "SCI" ? free : [], reduced: matrix, steps }
}
