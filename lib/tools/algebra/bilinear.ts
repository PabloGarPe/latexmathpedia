// Formas bilineales simétricas (apuntes de Álgebra Lineal, tema 5): diagonalización por congruencia con el método de
// Lagrange (completar cuadrados) sobre ℚ exacto, signatura y clasificación, con la matriz de paso P tal que PᵀAP = D.
import { ONE, ZERO, add, div, isZero, mul, sign, sub, equals, type Fraction } from "./fraction.ts"
import { determinant, identity, isSymmetric, multiply, transpose, type Matrix } from "./matrix.ts"

export type Step = { description: string; matrix: Matrix; change: Matrix }

export type FormClass = "definida positiva" | "definida negativa" | "semidefinida positiva" | "semidefinida negativa" | "indefinida" | "nula"

export type LagrangeReport = {
  diagonal: Fraction[]
  change: Matrix
  steps: Step[]
  positive: number
  negative: number
  zero: number
  rank: number
  kind: FormClass
  // Matriz D = PᵀAP, que debe ser diagonal.
  congruent: Matrix
}

const copy = (m: Matrix): Matrix => m.map((row) => [...row])

function swap(m: Matrix, i: number, j: number) {
  ;[m[i], m[j]] = [m[j], m[i]]
  for (const row of m) [row[i], row[j]] = [row[j], row[i]]
}

export function lagrange(input: Matrix): LagrangeReport {
  if (!isSymmetric(input)) throw new Error("La matriz tiene que ser simétrica.")
  const n = input.length
  const a = copy(input)
  const p = identity(n)
  const steps: Step[] = [{ description: "Matriz de partida", matrix: copy(a), change: copy(p) }]
  const colAdd = (m: Matrix, target: number, source: number, factor: Fraction) => {
    for (const row of m) row[target] = add(row[target], mul(factor, row[source]))
  }
  const rowAdd = (m: Matrix, target: number, source: number, factor: Fraction) => {
    m[target] = m[target].map((value, j) => add(value, mul(factor, m[source][j])))
  }
  for (let k = 0; k < n; k++) {
    if (isZero(a[k][k])) {
      const diagonal = Array.from({ length: n - k - 1 }, (_, t) => k + 1 + t).find((j) => !isZero(a[j][j]))
      if (diagonal !== undefined) {
        swap(a, k, diagonal)
        // P acumula las operaciones por columnas: solo se intercambian sus columnas.
        for (const row of p) [row[k], row[diagonal]] = [row[diagonal], row[k]]
        steps.push({ description: `Se intercambian los índices ${k + 1} y ${diagonal + 1} para tener un pivote no nulo`, matrix: copy(a), change: copy(p) })
      } else {
        const off = Array.from({ length: n - k - 1 }, (_, t) => k + 1 + t).find((j) => !isZero(a[k][j]))
        if (off === undefined) continue
        // e_k ← e_k + e_off: el elemento diagonal pasa a ser 2·a_{k,off} ≠ 0.
        colAdd(a, k, off, ONE)
        rowAdd(a, k, off, ONE)
        colAdd(p, k, off, ONE)
        steps.push({ description: `Se suma la columna/fila ${off + 1} a la ${k + 1} (el pivote era 0 y su fila no): ahora vale ${a[k][k].n}/${a[k][k].d}`, matrix: copy(a), change: copy(p) })
      }
    }
    for (let i = k + 1; i < n; i++) {
      if (isZero(a[i][k])) continue
      const factor = sub(ZERO, div(a[i][k], a[k][k]))
      rowAdd(a, i, k, factor)
      colAdd(a, i, k, factor)
      colAdd(p, i, k, factor)
    }
    steps.push({ description: `Se anulan los elementos de la fila y la columna ${k + 1} fuera de la diagonal`, matrix: copy(a), change: copy(p) })
  }
  const diagonal = a.map((row, i) => row[i])
  const positive = diagonal.filter((d) => sign(d) > 0).length
  const negative = diagonal.filter((d) => sign(d) < 0).length
  const zero = n - positive - negative
  const kind: FormClass = positive + negative === 0 ? "nula" : zero === 0 ? (negative === 0 ? "definida positiva" : positive === 0 ? "definida negativa" : "indefinida") : negative === 0 ? "semidefinida positiva" : positive === 0 ? "semidefinida negativa" : "indefinida"
  return { diagonal, change: p, steps, positive, negative, zero, rank: positive + negative, kind, congruent: multiply(multiply(transpose(p), input), p) }
}

// Comprobación: D = PᵀAP es diagonal y P es regular.
export function isValid(report: LagrangeReport): boolean {
  const { congruent, change } = report
  const diagonal = congruent.every((row, i) => row.every((value, j) => (i === j ? true : isZero(value))))
  return diagonal && !isZero(determinant(change).value) && congruent.every((row, i) => equals(row[i], report.diagonal[i]))
}

// Expresión de la forma cuadrática x ↦ xᵀAx como polinomio en x₁…xₙ (texto), con `name` como letra de las variables.
export function quadraticText(a: Matrix, show: (f: Fraction) => string, name = "x"): string {
  const terms: { negative: boolean; text: string }[] = []
  const n = a.length
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      const coefficient = i === j ? a[i][i] : add(a[i][j], a[j][i])
      if (isZero(coefficient)) continue
      const monomial = i === j ? `${name}${i + 1}²` : `${name}${i + 1}${name}${j + 1}`
      const magnitude = show(sign(coefficient) < 0 ? sub(ZERO, coefficient) : coefficient)
      terms.push({ negative: sign(coefficient) < 0, text: `${magnitude === "1" ? "" : magnitude}${monomial}` })
    }
  }
  if (terms.length === 0) return "0"
  return terms.map((t, k) => (k === 0 ? (t.negative ? "−" : "") : t.negative ? " − " : " + ") + t.text).join("")
}
