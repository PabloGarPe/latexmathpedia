// Soluciones básicas y análisis de sensibilidad (Programación Matemática): forma estándar con holguras, enumeración de todas las
// soluciones básicas (las factibles son los puntos extremos del poliedro) y, sobre la base óptima, precios sombra y rangos de
// los términos independientes y de los costes. Todo con fracciones exactas.
import { add, div, fraction, isZero, mul, neg, ONE, sign, sub, ZERO, type Fraction } from "../algebra/fraction.ts"
import type { LinearProgram } from "./lp.ts"

export type StandardForm = {
  names: string[]
  // Índice de la restricción a la que pertenece cada columna de holgura o exceso (-1 en las originales).
  owner: number[]
  A: Fraction[][]
  b: Fraction[]
  // Costes en el sentido original y en forma de maximización (c' = c o −c).
  c: Fraction[]
  cMax: Fraction[]
  n: number
  sense: "max" | "min"
}

export function standardForm(program: LinearProgram): StandardForm {
  const n = program.c.length
  const m = program.constraints.length
  const slackRows = program.constraints.flatMap((k, i) => (k.rel === "=" ? [] : [i]))
  const names = [...Array.from({ length: n }, (_, j) => `x${j + 1}`), ...slackRows.map((i) => (program.constraints[i].rel === "<=" ? `h${i + 1}` : `e${i + 1}`))]
  const A = program.constraints.map((k, i) => [...k.a, ...slackRows.map((r) => (r !== i ? ZERO : k.rel === "<=" ? ONE : neg(ONE)))])
  const c = [...program.c, ...slackRows.map(() => ZERO)]
  return { names, owner: [...Array(n).fill(-1), ...slackRows], A, b: program.constraints.map((k) => k.b), c, cMax: program.sense === "max" ? c : c.map(neg), n, sense: program.sense }
}

export function inverse(matrix: Fraction[][]): Fraction[][] | null {
  const n = matrix.length
  const a = matrix.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? ONE : ZERO))])
  for (let col = 0; col < n; col++) {
    const pivot = a.findIndex((row, r) => r >= col && !isZero(row[col]))
    if (pivot < 0) return null
    ;[a[col], a[pivot]] = [a[pivot], a[col]]
    const p = a[col][col]
    a[col] = a[col].map((v) => div(v, p))
    for (let r = 0; r < n; r++) {
      if (r === col || isZero(a[r][col])) continue
      const f = a[r][col]
      a[r] = a[r].map((v, k) => sub(v, mul(f, a[col][k])))
    }
  }
  return a.map((row) => row.slice(n))
}

const dot = (u: Fraction[], v: Fraction[]) => u.reduce((s, x, i) => add(s, mul(x, v[i])), ZERO)
const times = (inv: Fraction[][], v: Fraction[]) => inv.map((row) => dot(row, v))

export type BasicSolution = { basis: number[]; x: Fraction[]; feasible: boolean; degenerate: boolean; objective: Fraction; point: Fraction[] }

export const MAX_COMBINATIONS = 30000

export function combinations(total: number, k: number): number {
  let r = 1
  for (let i = 1; i <= k; i++) r = (r * (total - k + i)) / i
  return Math.round(r)
}

export function basicSolutions(sf: StandardForm): { solutions: BasicSolution[] } | { error: string } {
  const m = sf.A.length
  const total = sf.names.length
  if (m > total) return { error: "Hay más restricciones que variables: las ecuaciones sobran o se contradicen." }
  if (combinations(total, m) > MAX_COMBINATIONS) return { error: `Habría ${combinations(total, m).toLocaleString("es-ES")} bases posibles: usa menos variables o restricciones.` }
  const out: BasicSolution[] = []
  const pick = (start: number, chosen: number[]) => {
    if (chosen.length === m) {
      const inv = inverse(sf.A.map((row) => chosen.map((j) => row[j])))
      if (!inv) return
      const xb = times(inv, sf.b)
      const x = Array.from({ length: total }, () => ZERO)
      chosen.forEach((j, i) => (x[j] = xb[i]))
      out.push({ basis: [...chosen], x, feasible: xb.every((v) => sign(v) >= 0), degenerate: xb.some(isZero), objective: dot(sf.c, x), point: x.slice(0, sf.n) })
      return
    }
    for (let j = start; j < total; j++) pick(j + 1, [...chosen, j])
  }
  pick(0, [])
  return { solutions: out }
}

export type Range = { lo: Fraction | null; hi: Fraction | null }

export type Sensitivity = {
  basis: number[]
  shadow: Fraction[]
  reduced: Fraction[]
  rhsRanges: Range[]
  costRanges: Range[]
  objective: Fraction
  x: Fraction[]
}

// Sensibilidad sobre una base óptima (se trabaja en forma de maximización y los rangos de coste se devuelven en el sentido original).
export function sensitivity(sf: StandardForm, basis: number[]): Sensitivity | null {
  const m = sf.A.length
  const total = sf.names.length
  const inv = inverse(sf.A.map((row) => basis.map((j) => row[j])))
  if (!inv) return null
  const xb = times(inv, sf.b)
  const cB = basis.map((j) => sf.cMax[j])
  const y = Array.from({ length: m }, (_, i) => dot(cB, inv.map((row) => row[i])))
  const column = (j: number) => sf.A.map((row) => row[j])
  const reduced = Array.from({ length: total }, (_, j) => sub(sf.cMax[j], dot(y, column(j))))
  if (reduced.some((d) => sign(d) > 0)) return null
  const x = Array.from({ length: total }, () => ZERO)
  basis.forEach((j, i) => (x[j] = xb[i]))

  const rhsRanges: Range[] = Array.from({ length: m }, (_, i) => {
    let lo: Fraction | null = null
    let hi: Fraction | null = null
    for (let k = 0; k < m; k++) {
      const beta = inv[k][i]
      if (isZero(beta)) continue
      const bound = neg(div(xb[k], beta))
      if (sign(beta) > 0) lo = lo === null || sign(sub(bound, lo)) > 0 ? bound : lo
      else hi = hi === null || sign(sub(bound, hi)) < 0 ? bound : hi
    }
    return { lo: lo === null ? null : add(sf.b[i], lo), hi: hi === null ? null : add(sf.b[i], hi) }
  })

  const costRanges: Range[] = Array.from({ length: sf.n }, (_, j) => {
    let lo: Fraction | null = null // cota inferior de Δ en c'
    let hi: Fraction | null = null
    const r = basis.indexOf(j)
    if (r < 0) hi = neg(reduced[j])
    else {
      const rowAlpha = inv[r].length ? Array.from({ length: total }, (_, k) => dot(inv[r], column(k))) : []
      for (let k = 0; k < total; k++) {
        if (basis.includes(k) || isZero(rowAlpha[k])) continue
        const bound = div(reduced[k], rowAlpha[k])
        if (sign(rowAlpha[k]) > 0) lo = lo === null || sign(sub(bound, lo)) > 0 ? bound : lo
        else hi = hi === null || sign(sub(bound, hi)) < 0 ? bound : hi
      }
    }
    // Δ en c' = c (max) o −c (min): en min los extremos se invierten.
    const [a, b] = sf.sense === "max" ? [lo, hi] : [hi === null ? null : neg(hi), lo === null ? null : neg(lo)]
    return { lo: a === null ? null : add(sf.c[j], a), hi: b === null ? null : add(sf.c[j], b) }
  })

  // Precios sombra en el sentido original: derivada del óptimo respecto de cada b.
  const shadow = sf.sense === "max" ? y : y.map(neg)
  return { basis, shadow, reduced, rhsRanges, costRanges, objective: dot(sf.c, x), x }
}

// Mejor solución básica factible y, entre las óptimas, la primera base que cumple las condiciones de optimalidad.
export function optimalBasis(sf: StandardForm, solutions: BasicSolution[]): { best: BasicSolution; basis: number[] } | null {
  const feasible = solutions.filter((s) => s.feasible)
  if (feasible.length === 0) return null
  const better = (a: Fraction, b: Fraction) => (sf.sense === "max" ? sign(sub(a, b)) > 0 : sign(sub(a, b)) < 0)
  let best = feasible[0]
  for (const s of feasible) if (better(s.objective, best.objective)) best = s
  const candidate = feasible.find((s) => isZero(sub(s.objective, best.objective)) && sensitivity(sf, s.basis) !== null)
  return candidate ? { best, basis: candidate.basis } : null
}
export { fraction }
