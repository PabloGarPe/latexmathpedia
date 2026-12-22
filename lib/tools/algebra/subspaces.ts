// Subespacios de ℝⁿ con fracciones exactas (apuntes de Álgebra Lineal, temas 2, 3 y 7): base y dimensión de lo que
// generan unos vectores, relaciones de dependencia, ecuaciones implícitas, suma e intersección con la fórmula de
// Grassmann, aplicaciones lineales (núcleo, imagen) y posición relativa de dos variedades afines.
import { ONE, ZERO, add, isZero, mul, neg, sub, type Fraction } from "./fraction.ts"
import { nullspace, rank, rref, solveSystem, transpose, type Matrix } from "./matrix.ts"

export type Vec = Fraction[]

const unit = (n: number, i: number): Vec => Array.from({ length: n }, (_, j) => (i === j ? ONE : ZERO))
const isZeroVec = (v: Vec) => v.every(isZero)

// Base escalonada reducida del subespacio generado por los vectores (los vectores nulos se descartan).
export function basisOf(vectors: Vec[]): Vec[] {
  if (vectors.length === 0) return []
  return rref(vectors).matrix.filter((row) => !isZeroVec(row))
}

export const dimension = (vectors: Vec[]) => (vectors.length === 0 ? 0 : rank(vectors))

// Ecuaciones implícitas: filas a con a·x = 0 para todo x del subespacio.
export function implicitEquations(basis: Vec[], n: number): Vec[] {
  if (basis.length === 0) return Array.from({ length: n }, (_, i) => unit(n, i))
  return nullspace(basis)
}

// Relaciones de dependencia entre los vectores: coeficientes c con Σ cᵢvᵢ = 0 (una base de todas ellas).
export function dependencies(vectors: Vec[]): Vec[] {
  return nullspace(transpose(vectors))
}

// Vectores canónicos que completan la base a una base de ℝⁿ.
export function extendToBasis(basis: Vec[], n: number): { added: Vec[]; full: Vec[] } {
  const full = [...basis]
  const added: Vec[] = []
  for (let i = 0; i < n && full.length < n; i++) {
    const candidate = unit(n, i)
    if (dimension([...full, candidate]) > full.length) {
      full.push(candidate)
      added.push(candidate)
    }
  }
  return { added, full }
}

export function contains(basis: Vec[], v: Vec): boolean {
  return dimension([...basis, v]) === dimension(basis)
}

// Coordenadas de v respecto de una base de vectores independientes; null si v no está en el subespacio.
export function coordinates(basis: Vec[], v: Vec): Vec | null {
  const augmented: Matrix = transpose(basis).map((row, i) => [...row, v[i]])
  const solved = solveSystem(augmented)
  return solved.kind === "SI" ? null : solved.particular
}

export type SubspaceReport = {
  n: number
  basisU: Vec[]
  basisW: Vec[]
  equationsU: Vec[]
  equationsW: Vec[]
  sum: Vec[]
  intersection: Vec[]
  dimU: number
  dimW: number
  dimSum: number
  dimIntersection: number
  direct: boolean
  // dim(U + W) = dim U + dim W − dim(U ∩ W) (siempre debe cumplirse).
  grassmann: boolean
  // U + W = ℝⁿ.
  fullSpace: boolean
  supplementary: boolean
}

export function twoSubspaces(generatorsU: Vec[], generatorsW: Vec[]): SubspaceReport {
  const n = generatorsU[0].length
  const basisU = basisOf(generatorsU)
  const basisW = basisOf(generatorsW)
  const equationsU = implicitEquations(basisU, n)
  const equationsW = implicitEquations(basisW, n)
  const sum = basisOf([...basisU, ...basisW])
  const all = [...equationsU, ...equationsW].filter((row) => !isZeroVec(row))
  const intersection = all.length === 0 ? Array.from({ length: n }, (_, i) => unit(n, i)) : nullspace(all)
  const dimIntersection = intersection.length
  return {
    n,
    basisU,
    basisW,
    equationsU,
    equationsW,
    sum,
    intersection: basisOf(intersection),
    dimU: basisU.length,
    dimW: basisW.length,
    dimSum: sum.length,
    dimIntersection,
    direct: dimIntersection === 0,
    grassmann: sum.length === basisU.length + basisW.length - dimIntersection,
    fullSpace: sum.length === n,
    supplementary: dimIntersection === 0 && sum.length === n,
  }
}

// --- Aplicaciones lineales ------------------------------------------------------------------------------------------

export type LinearMapReport = {
  rows: number
  columns: number
  rank: number
  nullity: number
  kernel: Vec[]
  image: Vec[]
  imageEquations: Vec[]
  injective: boolean
  surjective: boolean
}

// f(x) = A·x de ℝⁿ en ℝᵐ (A es m × n).
export function linearMap(a: Matrix): LinearMapReport {
  const m = a.length
  const n = a[0].length
  const columns = transpose(a)
  const image = basisOf(columns)
  const kernel = nullspace(a)
  return {
    rows: m,
    columns: n,
    rank: image.length,
    nullity: kernel.length,
    kernel: basisOf(kernel),
    image,
    imageEquations: implicitEquations(image, m),
    injective: kernel.length === 0,
    surjective: image.length === m,
  }
}

// Antiimagen de b: {x : Ax = b} = x₀ + ker f, o vacía.
export function preimage(a: Matrix, b: Vec): { particular: Vec; direction: Vec[] } | null {
  const solved = solveSystem(a.map((row, i) => [...row, b[i]]))
  if (solved.kind === "SI" || !solved.particular) return null
  return { particular: solved.particular, direction: solved.kind === "SCI" ? solved.basis : [] }
}

// --- Variedades afines ----------------------------------------------------------------------------------------------

export type AffinePosition = "coincidentes" | "una dentro de la otra" | "secantes" | "paralelas" | "se cruzan"

export type AffineReport = {
  position: AffinePosition
  intersects: boolean
  // Un punto de la intersección y la dirección de esta (vacía si es un punto).
  point: Vec | null
  direction: Vec[]
  dimIntersection: number | null
  containment: "V ⊆ W" | "W ⊆ V" | null
}

export function affinePosition(p: Vec, directionsV: Vec[], q: Vec, directionsW: Vec[]): AffineReport {
  const n = p.length
  const dv = basisOf(directionsV)
  const dw = basisOf(directionsW)
  // p + Σ aᵢ vᵢ = q + Σ bⱼ wⱼ  ⟺  [v | −w] (a, b) = q − p
  const columns = [...dv, ...dw.map((w) => w.map(neg))]
  const difference = q.map((value, i) => sub(value, p[i]))
  const vInW = dv.every((v) => contains(dw, v))
  const wInV = dw.every((w) => contains(dv, w))
  const sameDirection = vInW && wInV
  let solved: ReturnType<typeof solveSystem> | null = null
  if (columns.length > 0) solved = solveSystem(transpose(columns).map((row, i) => [...row, difference[i]]))
  const intersects = columns.length === 0 ? difference.every(isZero) : solved!.kind !== "SI"
  if (!intersects) {
    return { position: vInW || wInV ? "paralelas" : "se cruzan", intersects: false, point: null, direction: [], dimIntersection: null, containment: null }
  }
  const a = solved ? (solved.particular as Vec).slice(0, dv.length) : []
  const point = p.map((value, i) => a.reduce((s, ai, j) => add(s, mul(ai, dv[j][i])), value))
  // La dirección de la intersección es la intersección de las direcciones.
  const equationsV = implicitEquations(dv, n)
  const equationsW = implicitEquations(dw, n)
  const all = [...equationsV, ...equationsW].filter((row) => !isZeroVec(row))
  const direction = all.length === 0 ? Array.from({ length: n }, (_, i) => unit(n, i)) : basisOf(nullspace(all))
  const containment = vInW && !wInV ? "V ⊆ W" : wInV && !vInW ? "W ⊆ V" : null
  return { position: sameDirection ? "coincidentes" : containment ? "una dentro de la otra" : "secantes", intersects: true, point, direction, dimIntersection: direction.length, containment }
}

