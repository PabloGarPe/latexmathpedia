// Bases, coordenadas y cambio de base (tema 1 de ANM) y producto por bloques, con fracciones exactas.

import { add, div, equals, isZero, mul, sub, ZERO, type Fraction } from "./fraction.ts"
import { inverse, multiply, rank, type Matrix } from "./matrix.ts"

const apply = (a: Matrix, x: Fraction[]): Fraction[] => a.map((row) => row.reduce((sum, value, j) => add(sum, mul(value, x[j])), ZERO))
const dot = (x: Fraction[], y: Fraction[]) => x.reduce((sum, value, i) => add(sum, mul(value, y[i])), ZERO)

// Las columnas de `basis` son los vectores de la base. Comprueba que son n vectores independientes de 𝕂ⁿ.
export function checkBasis(basis: Matrix): string | null {
  if (basis.length !== basis[0].length) return `Una base de 𝕂${basis.length === 1 ? "" : "^" + basis.length} necesita ${basis.length} vectores (columnas) y hay ${basis[0].length}.`
  if (rank(basis) < basis.length) return "Las columnas son linealmente dependientes: no forman una base."
  return null
}

// [v]_B = B⁻¹·v
export function coordinates(basis: Matrix, v: Fraction[]): Fraction[] {
  return apply(inverse(basis).inverse!, v)
}

// P_{B→B′} = B′⁻¹·B: sus columnas son las coordenadas en B′ de los vectores de B, y [v]_{B′} = P·[v]_B.
export function changeOfBasis(from: Matrix, to: Matrix): Matrix {
  return multiply(inverse(to).inverse!, from)
}

// Matriz de la aplicación x ↦ A·x respecto de la base P del espacio de partida y la Q del de llegada: Q⁻¹·A·P.
export function matrixInBases(a: Matrix, domain: Matrix, codomain: Matrix): Matrix {
  return multiply(multiply(inverse(codomain).inverse!, a), domain)
}

export const similar = (a: Matrix, p: Matrix): Matrix => multiply(multiply(inverse(p).inverse!, a), p)

export type OrthogonalStep = { index: number; projections: { against: number; coefficient: Fraction }[]; vector: Fraction[]; normSquared: Fraction }

// Gram-Schmidt exacto: u_i = v_i − Σ ⟨v_i,u_j⟩/⟨u_j,u_j⟩·u_j (ortogonales, sin normalizar, para no salir de ℚ).
export function orthogonalize(vectors: Fraction[][]): { ok: true; steps: OrthogonalStep[] } | { ok: false; error: string } {
  const steps: OrthogonalStep[] = []
  for (const [index, original] of vectors.entries()) {
    let u = original
    const projections: OrthogonalStep["projections"] = []
    for (const [against, previous] of steps.entries()) {
      const coefficient = div(dot(original, previous.vector), previous.normSquared)
      projections.push({ against, coefficient })
      u = u.map((value, i) => sub(value, mul(coefficient, previous.vector[i])))
    }
    const normSquared = dot(u, u)
    if (isZero(normSquared)) return { ok: false, error: `El vector ${index + 1} es combinación lineal de los anteriores: no se puede ortogonalizar.` }
    steps.push({ index, projections, vector: u, normSquared })
  }
  return { ok: true, steps }
}

// Coordenadas de v en la base ortogonal {u_i}: c_i = ⟨v,u_i⟩/⟨u_i,u_i⟩ (sin resolver ningún sistema).
export const orthogonalCoordinates = (steps: OrthogonalStep[], v: Fraction[]): Fraction[] => steps.map((step) => div(dot(v, step.vector), step.normSquared))

export const innerProduct = dot

export type Blocks = Matrix[][]

export function split(m: Matrix, rowCut: number, columnCut: number): Blocks {
  const rows = [m.slice(0, rowCut), m.slice(rowCut)]
  return rows.map((part) => [part.map((row) => row.slice(0, columnCut)), part.map((row) => row.slice(columnCut))])
}

export function joinBlocks(blocks: Blocks): Matrix {
  return blocks.flatMap((blockRow) => blockRow[0].map((_, i) => blockRow.flatMap((block) => block[i])))
}

// Producto por bloques 2×2 · 2×2: C_ij = A_i1·B_1j + A_i2·B_2j. `rowCut` parte las filas de A, `innerCut` las
// columnas de A y las filas de B, `columnCut` las columnas de B.
export function blockProduct(a: Matrix, b: Matrix, rowCut: number, innerCut: number, columnCut: number) {
  if (a[0].length !== b.length) return { ok: false as const, error: `No se pueden multiplicar: A tiene ${a[0].length} columnas y B tiene ${b.length} filas.` }
  const [m, n, p] = [a.length, a[0].length, b[0].length]
  if (rowCut < 1 || rowCut > m - 1) return { ok: false as const, error: `El corte de filas de A tiene que estar entre 1 y ${m - 1}.` }
  if (innerCut < 1 || innerCut > n - 1) return { ok: false as const, error: `El corte de columnas de A (y filas de B) tiene que estar entre 1 y ${n - 1}.` }
  if (columnCut < 1 || columnCut > p - 1) return { ok: false as const, error: `El corte de columnas de B tiene que estar entre 1 y ${p - 1}.` }
  const blocksA = split(a, rowCut, innerCut)
  const blocksB = split(b, innerCut, columnCut)
  const sumBlocks = (x: Matrix, y: Matrix): Matrix => x.map((row, i) => row.map((value, j) => add(value, y[i][j])))
  const blocksC: Blocks = [0, 1].map((i) => [0, 1].map((j) => sumBlocks(multiply(blocksA[i][0], blocksB[0][j]), multiply(blocksA[i][1], blocksB[1][j]))))
  const joined = joinBlocks(blocksC)
  const direct = multiply(a, b)
  return { ok: true as const, blocksA, blocksB, blocksC, joined, direct, equal: joined.every((row, i) => row.every((value, j) => equals(value, direct[i][j]))) }
}
