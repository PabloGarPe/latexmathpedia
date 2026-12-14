// Métodos de Runge-Kutta dados por su tabla de Butcher, explícitos o implícitos: condiciones de orden,
// función de estabilidad R(z), colocación y resolución de y′ = f(t, y) (RNEDO, Tema 5).

import { quotient, type Complex } from "../algebra/polynomial.ts"
import { constant, evaluate, parseExpression, tex, type CompiledField } from "./expression.ts"
import { referenceNodes, type EulerProblem } from "./euler-error.ts"
import { complexRoots } from "./multistep.ts"

export type Tableau = { c: number[]; a: number[][]; b: number[] }
export type TableauTex = { c: string[]; a: string[][]; b: string[] }

export const MAX_STAGES = 6

export const PRESETS = [
  { id: "euler", label: "Euler explícito", text: "0 | 0\n| 1" },
  { id: "modificado", label: "Euler modificado", text: "0 | 0 0\n1/2 | 1/2 0\n| 0 1" },
  { id: "heun", label: "Heun", text: "0 | 0 0\n1 | 1 0\n| 1/2 1/2" },
  { id: "rk4", label: "Runge-Kutta clásico (RK4)", text: "0 | 0 0 0 0\n1/2 | 1/2 0 0 0\n1/2 | 0 1/2 0 0\n1 | 0 0 1 0\n| 1/6 1/3 1/3 1/6" },
  { id: "implicito", label: "Euler implícito", text: "1 | 1\n| 1" },
  { id: "gauss1", label: "Punto medio implícito (Gauss 1)", text: "1/2 | 1/2\n| 1" },
  { id: "gauss2", label: "Gauss-Legendre de 2 etapas", text: "1/2-sqrt(3)/6 | 1/4 1/4-sqrt(3)/6\n1/2+sqrt(3)/6 | 1/4+sqrt(3)/6 1/4\n| 1/2 1/2" },
  { id: "trapecio", label: "Trapecio (Lobatto IIIA)", text: "0 | 0 0\n1 | 1/2 1/2\n| 1/2 1/2" },
  { id: "lobatto3c", label: "Lobatto IIIC de 2 etapas", text: "0 | 1/2 -1/2\n1 | 1/2 1/2\n| 1/2 1/2" },
  { id: "sinfilas", label: "Sin la condición de suma de filas", text: "0 | 0 0\n1/2 | 1 0\n| 1/2 1/2" },
] as const

function parseEntry(token: string): { value: number; tex: string } | null {
  const parsed = parseExpression(token, [], "")
  if (!parsed.ok) return null
  const value = evaluate(parsed.value, constant(0)).v
  return Number.isFinite(value) ? { value, tex: tex(parsed.value) } : null
}

// Una línea por etapa, «c | a₁ a₂ …», y al final «| b₁ b₂ …». Los ceros del final de cada fila se pueden omitir.
export function parseTableau(text: string): { ok: true; value: Tableau; tex: TableauTex } | { ok: false; error: string } {
  const fail = (error: string) => ({ ok: false as const, error })
  const lines = text.split("\n").map((line) => line.trim()).filter((line) => line !== "" && !/^[-+|\s]+$/.test(line))
  if (lines.length < 2) return fail("Escribe una línea «c | a…» por etapa y al final «| b…».")
  const rows = lines.map((line) => line.split("|"))
  if (rows.some((parts) => parts.length !== 2)) return fail("Cada línea lleva una sola barra «|».")
  const read = (part: string) => part.trim().split(/[\s;]+/).filter(Boolean).map(parseEntry)
  const last = rows[rows.length - 1]
  if (last[0].trim() !== "") return fail("La última línea es la de los pesos: empieza por «|».")
  const weights = read(last[1])
  const q = weights.length
  if (q < 1 || q > MAX_STAGES) return fail(`Entre 1 y ${MAX_STAGES} etapas.`)
  if (rows.length - 1 !== q) return fail(`Hay ${q} pesos, así que hacen falta ${q} filas antes de ellos.`)
  const stages = rows.slice(0, -1).map((parts) => ({ c: read(parts[0]), a: read(parts[1]) }))
  if (stages.some((row) => row.c.length !== 1)) return fail("Antes de la barra va un solo número, el nodo cᵢ.")
  if (stages.some((row) => row.a.length > q)) return fail(`Cada fila de A tiene como mucho ${q} números.`)
  if ([...weights, ...stages.flatMap((row) => [...row.c, ...row.a])].some((entry) => !entry)) {
    return fail("Hay un número que no entiendo. Vale 1/2, 0,5 o 1/2-sqrt(3)/6 (sin espacios).")
  }
  const zero = { value: 0, tex: "0" }
  const full = stages.map((row) => Array.from({ length: q }, (_, j) => row.a[j] ?? zero))
  return {
    ok: true,
    value: { c: stages.map((row) => row.c[0]!.value), a: full.map((row) => row.map((e) => e!.value)), b: weights.map((e) => e!.value) },
    tex: { c: stages.map((row) => row.c[0]!.tex), a: full.map((row) => row.map((e) => e!.tex)), b: weights.map((e) => e!.tex) },
  }
}

export type Kind = "explícito" | "diagonalmente implícito" | "implícito"

export function kind({ a }: Tableau): Kind {
  const zeroFrom = (offset: number) => a.every((row, i) => row.every((value, j) => j < i + offset || Math.abs(value) < 1e-14))
  return zeroFrom(0) ? "explícito" : zeroFrom(1) ? "diagonalmente implícito" : "implícito"
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)
export const rowSums = ({ a }: Tableau) => a.map(sum)
export const satisfiesRowSum = (t: Tableau) => rowSums(t).every((value, i) => Math.abs(value - t.c[i]) < 1e-10)

export type Condition = { order: number; tex: string; differential: string; value: number; target: number; targetTex: string; holds: boolean }

// Las ocho condiciones hasta orden 4, una por árbol. Se escriben con cᵢ = Σⱼaᵢⱼ: si la tabla no cumple la
// suma de filas, valen para el problema autónomo.
export function orderConditions(t: Tableau): Condition[] {
  const { a, b } = t
  const c = rowSums(t)
  const apply = (v: number[]) => a.map((row) => sum(row.map((value, j) => value * v[j])))
  const weigh = (v: number[]) => sum(b.map((value, i) => value * v[i]))
  const c2 = c.map((v) => v * v)
  const ac = apply(c)
  const list: [number, string, string, number, number][] = [
    [1, "\\sum b_i", "f", sum(b), 1],
    [2, "\\sum b_ic_i", "f'f", weigh(c), 2],
    [3, "\\sum b_ic_i^2", "f''ff", weigh(c2), 3],
    [3, "\\sum b_ia_{ij}c_j", "f'f'f", weigh(ac), 6],
    [4, "\\sum b_ic_i^3", "f'''fff", weigh(c.map((v) => v ** 3)), 4],
    [4, "\\sum b_ic_ia_{ij}c_j", "f''f'ff", weigh(c.map((v, i) => v * ac[i])), 8],
    [4, "\\sum b_ia_{ij}c_j^2", "f'f''ff", weigh(apply(c2)), 12],
    [4, "\\sum b_ia_{ij}a_{jk}c_k", "f'f'f'f", weigh(apply(ac)), 24],
  ]
  return list.map(([order, expression, differential, value, inverse]) => ({
    order,
    tex: expression,
    differential,
    value,
    target: 1 / inverse,
    targetTex: inverse === 1 ? "1" : `1/${inverse}`,
    holds: Math.abs(value - 1 / inverse) < 1e-9,
  }))
}

// El mayor p ≤ 4 con todas las condiciones de orden ≤ p.
export function order(t: Tableau) {
  const conditions = orderConditions(t)
  let p = 0
  while (p < 4 && conditions.filter((item) => item.order === p + 1).every((item) => item.holds)) p++
  return p
}

// Para una ecuación escalar autónoma los dos árboles f''f'ff son el mismo producto y basta su combinación.
export function scalarAutonomousOrder(t: Tableau) {
  const conditions = orderConditions(t)
  const p = order(t)
  if (p !== 3) return p
  const [cubic, mixed, nested, chain] = conditions.filter((item) => item.order === 4)
  return cubic.holds && chain.holds && Math.abs(mixed.value + nested.value / 2 - 1 / 6) < 1e-9 ? 4 : 3
}

// --- Función de estabilidad -----------------------------------------------------------------------

const clean = (value: number) => (Math.abs(value) < 1e-11 ? 0 : value)

// Coeficientes (de menor a mayor grado) de det(I − zM), por Faddeev-LeVerrier.
function determinant(m: number[][]) {
  const n = m.length
  const coefficients = [1]
  let previous = m.map((row) => row.map(() => 0))
  for (let k = 1; k <= n; k++) {
    // Bₖ = M·(Bₖ₋₁ + cₖ₋₁ I), cₖ = −tr(Bₖ)/k.
    const shifted = previous.map((row, i) => row.map((value, j) => value + (i === j ? coefficients[k - 1] : 0)))
    previous = m.map((row) => shifted[0].map((_, j) => sum(row.map((value, l) => value * shifted[l][j]))))
    coefficients.push(-sum(previous.map((row, i) => row[i])) / k)
  }
  const result = coefficients.map(clean)
  while (result.length > 1 && result[result.length - 1] === 0) result.pop()
  return result
}

export type StabilityFunction = { p: number[]; q: number[] }

// R(z) = 1 + z bᵀ(I − zA)⁻¹𝟙 = det(I − z(A − 𝟙bᵀ)) / det(I − zA).
export function stabilityFunction({ a, b }: Tableau): StabilityFunction {
  return { p: determinant(a.map((row) => row.map((value, j) => value - b[j]))), q: determinant(a) }
}

const at = (coefficients: number[], z: Complex): Complex =>
  coefficients.reduceRight<Complex>((total, c) => ({ re: total.re * z.re - total.im * z.im + c, im: total.re * z.im + total.im * z.re }), { re: 0, im: 0 })

export function amplificationRK({ p, q }: StabilityFunction, z: Complex) {
  const denominator = at(q, z)
  if (Math.hypot(denominator.re, denominator.im) < 1e-12) return Infinity
  const value = quotient(at(p, z), denominator)
  return Math.hypot(value.re, value.im)
}

// A-estable: sin polos en Re z ≤ 0 y |R(iy)| ≤ 1. L-estable: además R(∞) = 0.
export function aStability(r: StabilityFunction) {
  const poles = r.q.length > 1 ? complexRoots([...r.q].reverse().map((value) => ({ re: value, im: 0 }))) : []
  const degreeP = r.p.length - 1
  const degreeQ = r.q.length - 1
  const atInfinity = degreeP < degreeQ ? 0 : degreeP === degreeQ ? Math.abs(r.p[degreeP] / r.q[degreeQ]) : Infinity
  const axis = Array.from({ length: 1201 }, (_, i) => (i === 0 ? 0 : 10 ** (-3 + (i - 1) / 200)))
  const a = atInfinity <= 1 + 1e-9 && poles.every((pole) => pole.re > 1e-9) && axis.every((y) => amplificationRK(r, { re: 0, im: y }) <= 1 + 1e-9)
  return { a, l: a && atInfinity === 0, atInfinity }
}

// --- Colocación -------------------------------------------------------------------------------------

function solve(matrix: number[][], rhs: number[]): number[] | null {
  const n = rhs.length
  const m = matrix.map((row, i) => [...row, rhs[i]])
  for (let col = 0; col < n; col++) {
    let pivot = col
    for (let row = col + 1; row < n; row++) if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) pivot = row
    if (Math.abs(m[pivot][col]) < 1e-12) return null
    ;[m[col], m[pivot]] = [m[pivot], m[col]]
    for (let row = col + 1; row < n; row++) {
      const factor = m[row][col] / m[col][col]
      for (let k = col; k <= n; k++) m[row][k] -= factor * m[col][k]
    }
  }
  const x = new Array<number>(n).fill(0)
  for (let row = n - 1; row >= 0; row--) x[row] = (m[row][n] - sum(x.map((value, k) => (k > row ? m[row][k] * value : 0)))) / m[row][row]
  return x
}

// Dados los nodos, bⱼ integra exactamente en [0, 1] y la fila i de A en [0, cᵢ], para grado < q.
export function collocation(c: number[]): Tableau | null {
  const powers = c.map((_, k) => c.map((node) => node ** k))
  const b = solve(powers, c.map((_, k) => 1 / (k + 1)))
  const a = c.map((node) => solve(powers, c.map((_, k) => node ** (k + 1) / (k + 1))))
  if (!b || a.some((row) => !row)) return null
  return { c, a: a as number[][], b }
}

export function parseNodes(text: string): { ok: true; value: number[] } | { ok: false; error: string } {
  const entries = text.split(/[\s;]+/).filter(Boolean).map(parseEntry)
  if (entries.length < 1 || entries.length > MAX_STAGES || entries.some((entry) => !entry)) return { ok: false, error: `Entre 1 y ${MAX_STAGES} nodos separados por espacios.` }
  const nodes = entries.map((entry) => entry!.value)
  return new Set(nodes).size === nodes.length ? { ok: true, value: nodes } : { ok: false, error: "Los nodos tienen que ser distintos." }
}

// --- Resolución ---------------------------------------------------------------------------------------

export type RungeKuttaStep = { next: number; stages: { t: number; y: number; k: number }[] }

// Un paso. En los implícitos las etapas salen de un sistema, resuelto con Newton.
export function rungeKuttaStep(tableau: Tableau, f: CompiledField, t: number, y: number, h: number): RungeKuttaStep | null {
  const { a, b, c } = tableau
  const q = b.length
  const k = new Array<number>(q).fill(0)
  const argument = (i: number) => y + h * sum(a[i].map((value, j) => value * k[j]))
  if (kind(tableau) === "explícito") {
    for (let i = 0; i < q; i++) k[i] = f.value(t + c[i] * h, argument(i))
  } else {
    k.fill(f.value(t, y))
    if (!k.every(Number.isFinite)) k.fill(0)
    let converged = false
    for (let iteration = 0; iteration < 60 && !converged; iteration++) {
      const partials = k.map((_, i) => f.partials(t + c[i] * h, argument(i)))
      const jacobian = a.map((row, i) => row.map((value, j) => (i === j ? 1 : 0) - h * partials[i].dy * value))
      const delta = solve(jacobian, k.map((value, i) => value - partials[i].value))
      if (!delta) return null
      delta.forEach((value, i) => (k[i] -= value))
      if (!k.every(Number.isFinite)) return null
      converged = delta.every((value, i) => Math.abs(value) <= 1e-12 * Math.max(1, Math.abs(k[i])))
    }
    if (!converged) return null
  }
  const next = y + h * sum(b.map((value, i) => value * k[i]))
  if (!Number.isFinite(next)) return null
  return { next, stages: k.map((value, i) => ({ t: t + c[i] * h, y: argument(i), k: value })) }
}

export type RungeKuttaRun = { points: { x: number; y: number }[]; end: number; maxError: number; first: RungeKuttaStep }

export function solveRungeKutta(tableau: Tableau, f: CompiledField, problem: EulerProblem, n: number): RungeKuttaRun | null {
  const { t0, y0, end } = problem
  const h = (end - t0) / n
  const exact = referenceNodes(problem, n)
  const points = [{ x: t0, y: y0 }]
  let first: RungeKuttaStep | null = null
  let y = y0
  let maxError = 0
  for (let i = 0; i < n; i++) {
    const step = rungeKuttaStep(tableau, f, t0 + i * h, y, h)
    if (!step) return null
    first ??= step
    y = step.next
    maxError = Math.max(maxError, Math.abs(exact[i + 1] - y))
    points.push({ x: i === n - 1 ? end : t0 + (i + 1) * h, y })
  }
  return { points, end: y, maxError, first: first! }
}
