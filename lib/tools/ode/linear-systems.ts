// Sistemas lineales x′ = A(t)x + b(t) (Ecuaciones Diferenciales I, tema 12): matriz fundamental Φ con Φ(t₀) = I por RK4, fórmula de
// Liouville det Φ(t) = exp ∫ tr A y fórmula de Lagrange x(t) = Φ(t)[x₀ + ∫ Φ(s)⁻¹ b(s) ds], contrastada con la integración directa.
import { compileFunction, timeToX } from "../numeric/expression.ts"

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }
export type Fn = (t: number) => number
export const MAX_DIM = 3

function compile(text: string, name: string): Parsed<Fn> {
  const result = compileFunction(timeToX(text.trim() === "" ? "0" : text))
  return result.ok ? { ok: true, value: result.value.value } : { ok: false, error: `${name}: ${result.error}` }
}

// Filas en líneas distintas y entradas separadas por «;» (la coma es decimal): una matriz A(t) cuadrada de 1 a 3.
export function parseMatrixFn(text: string): Parsed<Fn[][]> {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean)
  if (lines.length < 1 || lines.length > MAX_DIM) return { ok: false, error: `La matriz debe tener entre 1 y ${MAX_DIM} filas.` }
  const rows: Fn[][] = []
  for (const [i, line] of lines.entries()) {
    const cells = line.split(";")
    if (cells.length !== lines.length) return { ok: false, error: `La fila ${i + 1} tiene ${cells.length} entradas y debería tener ${lines.length}.` }
    const row: Fn[] = []
    for (const [j, cell] of cells.entries()) {
      const r = compile(cell, `a${i + 1}${j + 1}`)
      if (!r.ok) return r
      row.push(r.value)
    }
    rows.push(row)
  }
  return { ok: true, value: rows }
}

export function parseVectorFn(text: string, n: number): Parsed<Fn[]> {
  const cells = text.trim() === "" ? Array(n).fill("0") : text.split(";")
  if (cells.length !== n) return { ok: false, error: `Escribe ${n} componentes separadas por «;».` }
  const out: Fn[] = []
  for (const [i, c] of cells.entries()) {
    const r = compile(c, `b${i + 1}`)
    if (!r.ok) return r
    out.push(r.value)
  }
  return { ok: true, value: out }
}

export type Mat = number[][]
const eye = (n: number): Mat => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
const mulM = (a: Mat, b: Mat): Mat => a.map((row) => b[0].map((_, j) => row.reduce((s, x, k) => s + x * b[k][j], 0)))
const mulV = (a: Mat, v: number[]): number[] => a.map((row) => row.reduce((s, x, k) => s + x * v[k], 0))
const addM = (a: Mat, b: Mat, c = 1): Mat => a.map((row, i) => row.map((x, j) => x + c * b[i][j]))

export function det(m: Mat): number {
  const n = m.length
  if (n === 1) return m[0][0]
  if (n === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0]
  return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
}

export function inv(m: Mat): Mat {
  const n = m.length
  const a = m.map((row, i) => [...row, ...eye(n)[i]])
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r
    ;[a[c], a[p]] = [a[p], a[c]]
    const d = a[c][c]
    a[c] = a[c].map((x) => x / d)
    for (let r = 0; r < n; r++) if (r !== c) a[r] = a[r].map((x, k) => x - a[r][c] * a[c][k])
  }
  return a.map((row) => row.slice(n))
}

const evalA = (A: Fn[][], t: number): Mat => A.map((row) => row.map((f) => f(t)))

export type Run = { t: number[]; phi: Mat[] }

// Φ′ = A(t)Φ, Φ(t₀) = I, con n pasos RK4 hasta t₁ (puede ser anterior a t₀).
export function fundamental(A: Fn[][], t0: number, t1: number, steps = 800): Run {
  const n = A.length
  const h = (t1 - t0) / steps
  let phi = eye(n)
  const ts = [t0]
  const phis = [phi]
  for (let k = 0; k < steps; k++) {
    const t = t0 + k * h
    const k1 = mulM(evalA(A, t), phi)
    const k2 = mulM(evalA(A, t + h / 2), addM(phi, k1, h / 2))
    const k3 = mulM(evalA(A, t + h / 2), addM(phi, k2, h / 2))
    const k4 = mulM(evalA(A, t + h), addM(phi, k3, h))
    phi = phi.map((row, i) => row.map((x, j) => x + (h / 6) * (k1[i][j] + 2 * k2[i][j] + 2 * k3[i][j] + k4[i][j])))
    ts.push(t0 + (k + 1) * h)
    phis.push(phi)
  }
  return { t: ts, phi: phis }
}

export const trace = (m: Mat) => m.reduce((s, row, i) => s + row[i], 0)

// ∫ tr A de t₀ a cada nodo (trapecios acumulados sobre la misma malla).
export function traceIntegral(A: Fn[][], run: Run): number[] {
  const out = [0]
  for (let k = 1; k < run.t.length; k++) out.push(out[k - 1] + ((run.t[k] - run.t[k - 1]) / 2) * (trace(evalA(A, run.t[k - 1])) + trace(evalA(A, run.t[k]))))
  return out
}

// Solución de x′ = Ax + b con x(t₀) = x₀ por Lagrange: x = Φ [x₀ + ∫ Φ⁻¹ b], integral por trapecios sobre la malla de Φ.
export function lagrange(run: Run, b: Fn[], x0: number[]): number[][] {
  const acc = [...x0]
  const out = [[...x0]]
  for (let k = 1; k < run.t.length; k++) {
    const left = mulV(inv(run.phi[k - 1]), b.map((f) => f(run.t[k - 1])))
    const right = mulV(inv(run.phi[k]), b.map((f) => f(run.t[k])))
    const dt = run.t[k] - run.t[k - 1]
    acc.forEach((_, i) => (acc[i] += (dt / 2) * (left[i] + right[i])))
    out.push(mulV(run.phi[k], acc))
  }
  return out
}

// Integración directa de x′ = A(t)x + b(t) con RK4 en la misma malla, para contrastar.
export function direct(A: Fn[][], b: Fn[], x0: number[], run: Run): number[][] {
  const f = (t: number, x: number[]) => mulV(evalA(A, t), x).map((v, i) => v + b[i](t))
  const out = [x0]
  let x = x0
  for (let k = 0; k < run.t.length - 1; k++) {
    const t = run.t[k]
    const h = run.t[k + 1] - t
    const k1 = f(t, x)
    const k2 = f(t + h / 2, x.map((v, i) => v + (h / 2) * k1[i]))
    const k3 = f(t + h / 2, x.map((v, i) => v + (h / 2) * k2[i]))
    const k4 = f(t + h, x.map((v, i) => v + h * k3[i]))
    x = x.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))
    out.push(x)
  }
  return out
}
