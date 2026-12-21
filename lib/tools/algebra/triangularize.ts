// Algoritmo de triangularización del tema 2 de ANM con fracciones exactas: valores propios → vector propio →
// completar a una base → T = P⁻¹·A·P, repetido sobre el bloque que queda. Solo si todos los valores propios
// son racionales (si no, la triangularización exacta no existe en ℚ y se usa Schur numérico).

import { eigen } from "./eigen.ts"
import { ONE, ZERO, type Fraction } from "./fraction.ts"
import { identity, inverse, multiply, rank, type Matrix } from "./matrix.ts"

export type TriangularizeStep = {
  // Tamaño del bloque que se trata en este paso.
  size: number
  eigenvalue: Fraction
  vector: Fraction[]
  // P₁ del bloque (primera columna = vector propio) y P₁⁻¹·B·P₁.
  basis: Matrix
  transformed: Matrix
}

export type TriangularizeResult =
  | { ok: true; p: Matrix; t: Matrix; steps: TriangularizeStep[]; diagonal: Fraction[] }
  | { ok: false; error: string }

// Completa {v} a una base de ℚᵏ con vectores de la base canónica.
function completeToBasis(v: Fraction[]): Matrix {
  const k = v.length
  const columns: Fraction[][] = [v]
  for (let i = 0; i < k && columns.length < k; i++) {
    const unit = Array.from({ length: k }, (_, j) => (i === j ? ONE : ZERO))
    if (rank([...columns, unit]) > columns.length) columns.push(unit)
  }
  return columns[0].map((_, i) => columns.map((vector) => vector[i]))
}

export function triangularize(a: Matrix): TriangularizeResult {
  const n = a.length
  if (n !== a[0].length) return { ok: false, error: "La matriz tiene que ser cuadrada." }
  let block = a
  let p = identity(n)
  const steps: TriangularizeStep[] = []
  const diagonal: Fraction[] = []
  for (let level = 0; level < n; level++) {
    const k = block.length
    if (k === 1) {
      diagonal.push(block[0][0])
      break
    }
    const { eigenvalues, allExact } = eigen(block)
    if (!allExact) return { ok: false, error: "Algún valor propio no es racional (es irracional o complejo): no se puede triangularizar sobre ℚ. Mira la factorización de Schur." }
    const chosen = eigenvalues[0]
    const vector = chosen.exactVectors![0]
    const basis = completeToBasis(vector)
    const inv = inverse(basis).inverse!
    const transformed = multiply(multiply(inv, block), basis)
    steps.push({ size: k, eigenvalue: chosen.exact!, vector, basis, transformed })
    diagonal.push(chosen.exact!)
    // P ← P · diag(I_level, P₁, …): se aplica P₁ a las últimas k columnas.
    const embedded = identity(n)
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) embedded[level + i][level + j] = basis[i][j]
    p = multiply(p, embedded)
    block = transformed.slice(1).map((row) => row.slice(1))
  }
  const t = multiply(multiply(inverse(p).inverse!, a), p)
  return { ok: true, p, t, steps, diagonal }
}
