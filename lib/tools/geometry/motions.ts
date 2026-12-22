// Afinidades f(x) = Ax + b de ℝ² y ℝ³: pertenencia a GL, SL, O y SO, y clasificación de los movimientos
// (traslación, giro, simetría, movimiento helicoidal…) con sus puntos fijos.
import { constant, evaluate, parseExpression } from "../numeric/expression.ts"

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }
export type Matrix = number[][]
export type Vector = number[]

const TOLERANCE = 1e-9
export const approx = (a: number, b: number, eps = TOLERANCE) => Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b))

function readNumber(text: string): Parsed<number> {
  const parsed = parseExpression(text, [], "Falta un número.")
  if (!parsed.ok) return { ok: false, error: `«${text}»: ${parsed.error}` }
  const value = evaluate(parsed.value, constant(0)).v
  return Number.isFinite(value) ? { ok: true, value } : { ok: false, error: `«${text}» no es un número.` }
}

// Entradas separadas por espacios y filas por saltos de línea o «;». Valen fracciones y expresiones como sqrt(3)/2 o cos(pi/6).
export function parseMatrix(text: string): Parsed<Matrix> {
  const rows = text.split(/[\n;]/).map((row) => row.trim()).filter(Boolean)
  const matrix: Matrix = []
  for (const row of rows) {
    const cells = row.split(/\s+/)
    const values: number[] = []
    for (const cell of cells) {
      const value = readNumber(cell)
      if (!value.ok) return value
      values.push(value.value)
    }
    matrix.push(values)
  }
  const n = matrix.length
  if (n !== 2 && n !== 3) return { ok: false, error: "La matriz tiene que ser de 2×2 o de 3×3." }
  if (matrix.some((row) => row.length !== n)) return { ok: false, error: `Cada fila tiene que tener ${n} números.` }
  return { ok: true, value: matrix }
}

export function parseVector(text: string, n: number): Parsed<Vector> {
  const cells = text.trim().split(/[\s;]+/).filter(Boolean)
  if (cells.length !== n) return { ok: false, error: `El vector b tiene que tener ${n} números.` }
  const values: number[] = []
  for (const cell of cells) {
    const value = readNumber(cell)
    if (!value.ok) return value
    values.push(value.value)
  }
  return { ok: true, value: values }
}

export const identity = (n: number): Matrix => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
export const transpose = (a: Matrix): Matrix => a[0].map((_, j) => a.map((row) => row[j]))
export const multiply = (a: Matrix, b: Matrix): Matrix => a.map((row) => b[0].map((_, j) => row.reduce((sum, value, k) => sum + value * b[k][j], 0)))
export const apply = (a: Matrix, v: Vector): Vector => a.map((row) => row.reduce((sum, value, k) => sum + value * v[k], 0))
const subtract = (a: Vector, b: Vector) => a.map((value, i) => value - b[i])
const dot = (a: Vector, b: Vector) => a.reduce((sum, value, i) => sum + value * b[i], 0)
const norm = (a: Vector) => Math.sqrt(dot(a, a))

export function determinant(a: Matrix): number {
  if (a.length === 1) return a[0][0]
  if (a.length === 2) return a[0][0] * a[1][1] - a[0][1] * a[1][0]
  return a[0].reduce((sum, value, j) => sum + (j % 2 ? -1 : 1) * value * determinant(a.slice(1).map((row) => row.filter((_, k) => k !== j))), 0)
}

export function isOrthogonal(a: Matrix): boolean {
  const product = multiply(transpose(a), a)
  return product.every((row, i) => row.every((value, j) => approx(value, i === j ? 1 : 0)))
}

export type Membership = { gl: boolean; sl: boolean; o: boolean; so: boolean; determinant: number }

export function membership(a: Matrix): Membership {
  const det = determinant(a)
  const orthogonal = isOrthogonal(a)
  return { gl: !approx(det, 0), sl: approx(det, 1), o: orthogonal, so: orthogonal && approx(det, 1), determinant: det }
}

// Resuelve (I − A)x = b por eliminación gaussiana: ninguna solución, una o una variedad afín (punto + direcciones).
export type Fixed = { kind: "none" } | { kind: "point"; point: Vector } | { kind: "affine"; point: Vector; directions: Vector[] }

export function fixedPoints(a: Matrix, b: Vector): Fixed {
  const n = a.length
  const m = a.map((row, i) => [...row.map((value, j) => (i === j ? 1 : 0) - value), b[i]])
  const pivots: number[] = []
  let row = 0
  for (let col = 0; col < n && row < n; col++) {
    let best = row
    for (let r = row + 1; r < n; r++) if (Math.abs(m[r][col]) > Math.abs(m[best][col])) best = r
    if (Math.abs(m[best][col]) < 1e-9) continue
    ;[m[row], m[best]] = [m[best], m[row]]
    const pivot = m[row][col]
    m[row] = m[row].map((value) => value / pivot)
    for (let r = 0; r < n; r++) if (r !== row) {
      const factor = m[r][col]
      m[r] = m[r].map((value, k) => value - factor * m[row][k])
    }
    pivots.push(col)
    row++
  }
  for (let r = row; r < n; r++) if (Math.abs(m[r][n]) > 1e-8) return { kind: "none" }
  const point: Vector = new Array(n).fill(0)
  pivots.forEach((col, r) => (point[col] = m[r][n]))
  const free = Array.from({ length: n }, (_, i) => i).filter((i) => !pivots.includes(i))
  if (free.length === 0) return { kind: "point", point }
  const directions = free.map((f) => {
    const direction: Vector = new Array(n).fill(0)
    direction[f] = 1
    pivots.forEach((col, r) => (direction[col] = -m[r][f]))
    return direction
  })
  return { kind: "affine", point, directions }
}

export type MotionKind =
  | "identidad"
  | "traslación"
  | "giro"
  | "simetría axial"
  | "simetría con deslizamiento"
  | "movimiento helicoidal"
  | "simetría especular"
  | "simetría central"
  | "simetría rotatoria"
  | "afinidad"

export type Motion = {
  kind: MotionKind
  // Ángulo en grados (giros y simetrías rotatorias).
  angle: number | null
  // Eje (dirección unitaria) de un giro, simetría o movimiento helicoidal, o normal del plano de una simetría especular.
  axis: Vector | null
  // Parte de b en la dirección del eje o del plano (traslación del deslizamiento o del movimiento helicoidal).
  glide: number | null
  fixed: Fixed
  notes: string[]
}

const degrees = (radians: number) => (radians * 180) / Math.PI

function unit(v: Vector): Vector {
  const length = norm(v)
  return v.map((value) => value / length)
}

// Un vector del núcleo de (A − λI): el eje de los giros (λ = 1) y la normal de las simetrías (λ = −1).
function eigenvector(a: Matrix, lambda: number): Vector | null {
  const n = a.length
  const m = a.map((row, i) => row.map((value, j) => value - (i === j ? lambda : 0)))
  // Se resuelve M·x = 0 con la rutina de (I − A)x = b usando A' = I − M.
  const aPrime = m.map((row, i) => row.map((value, j) => (i === j ? 1 : 0) - value))
  const solution = fixedPoints(aPrime, new Array(n).fill(0))
  return solution.kind === "affine" ? unit(solution.directions[0]) : null
}

export function classify(a: Matrix, b: Vector): Motion {
  const n = a.length
  const member = membership(a)
  const fixed = fixedPoints(a, b)
  const zeroB = b.every((value) => approx(value, 0))
  const notes: string[] = []
  const empty = { angle: null, axis: null, glide: null, fixed, notes }
  if (!member.o) return { kind: "afinidad", ...empty, notes: [member.gl ? "A no es ortogonal: la aplicación no conserva distancias, así que no es un movimiento." : "det A = 0: no es invertible, así que no es una afinidad del grupo afín."] }
  if (approx(member.determinant, 1) && a.every((row, i) => row.every((value, j) => approx(value, i === j ? 1 : 0)))) {
    return { kind: zeroB ? "identidad" : "traslación", ...empty, axis: zeroB ? null : unit(b), glide: zeroB ? null : norm(b) }
  }
  if (n === 2) {
    if (member.so) {
      const angle = degrees(Math.atan2(a[1][0], a[0][0]))
      notes.push(fixed.kind === "point" ? `Centro del giro: (${fixed.point.map((v) => round(v)).join(", ")}).` : "")
      return { kind: "giro", ...empty, angle, notes: notes.filter(Boolean) }
    }
    const axis = eigenvector(a, 1)!
    const glide = dot(b, axis)
    return { kind: approx(glide, 0) ? "simetría axial" : "simetría con deslizamiento", ...empty, axis, glide: approx(glide, 0) ? 0 : glide }
  }
  if (member.so) {
    const axis = eigenvector(a, 1)!
    const cos = (a[0][0] + a[1][1] + a[2][2] - 1) / 2
    // El sentido del giro lo da la parte antisimétrica: A − Aᵀ = 2 sen θ [w]ₓ.
    const w: Vector = [a[2][1] - a[1][2], a[0][2] - a[2][0], a[1][0] - a[0][1]]
    let oriented = axis
    let sin = Math.min(1, Math.max(-1, dot(w, axis) / 2))
    if (approx(sin, 0)) sin = 0
    if (sin < 0) {
      oriented = axis.map((v) => -v)
      sin = -sin
    }
    const angle = degrees(Math.atan2(sin, cos))
    const glide = dot(b, oriented)
    return { kind: approx(glide, 0) ? "giro" : "movimiento helicoidal", ...empty, angle, axis: oriented, glide: approx(glide, 0) ? 0 : glide }
  }
  // det = −1: simetría especular, central o rotatoria; el eje (autovalor −1) es normal al plano.
  const axis = eigenvector(a, -1)!
  const cos = (a[0][0] + a[1][1] + a[2][2] + 1) / 2
  const phi = degrees(Math.acos(Math.min(1, Math.max(-1, cos))))
  if (approx(phi, 0)) {
    const inPlane = subtract(b, axis.map((v) => v * dot(b, axis)))
    const slide = norm(inPlane)
    return { kind: "simetría especular", ...empty, axis, glide: approx(slide, 0) ? 0 : slide, notes: approx(slide, 0) ? [] : ["La parte de b contenida en el plano es un deslizamiento: es una simetría con deslizamiento."] }
  }
  if (approx(phi, 180)) return { kind: "simetría central", ...empty, notes: fixed.kind === "point" ? [`Centro: (${fixed.point.map((v) => round(v)).join(", ")}).`] : [] }
  return { kind: "simetría rotatoria", ...empty, angle: phi, axis }
}

export const round = (value: number) => (Math.abs(value) < 1e-10 ? 0 : Number(value.toPrecision(8)))

// f₂∘f₁ (x) = A₂(A₁x + b₁) + b₂.
export function compose(a2: Matrix, b2: Vector, a1: Matrix, b1: Vector): { a: Matrix; b: Vector } {
  return { a: multiply(a2, a1), b: apply(a2, b1).map((value, i) => value + b2[i]) }
}
