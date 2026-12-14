// Método símplex con tablas, en fracciones exactas. Cubre restricciones ≤, ≥ y =, el método de las dos
// fases y el de penalización (Big M, con M simbólico), con avisos de degeneración, detección de ciclado y la
// regla de Bland. Se trabaja siempre maximizando: minimizar z es maximizar −z, y la fila de costes reducidos
// que se enseña es la de siempre en cada caso (z_j − c_j al maximizar, c_j − z_j al minimizar), donde entra
// una columna con valor negativo y se está en el óptimo cuando ninguno lo es.

import { add, div, equals, fractionText, isZero, mul, neg, ONE, sign, sub, ZERO, type Fraction } from "../algebra/fraction.ts"
import type { LinearProgram } from "./lp.ts"

// Coeficiente de la forma m·M + k (M es un número positivo tan grande como haga falta).
export type Cost = { m: Fraction; k: Fraction }
const cost = (m: Fraction, k: Fraction): Cost => ({ m, k })
const COST_ZERO = cost(ZERO, ZERO)
const addCost = (a: Cost, b: Cost) => cost(add(a.m, b.m), add(a.k, b.k))
const subCost = (a: Cost, b: Cost) => cost(sub(a.m, b.m), sub(a.k, b.k))
const scaleCost = (a: Cost, f: Fraction) => cost(mul(a.m, f), mul(a.k, f))
const negCost = (a: Cost) => cost(neg(a.m), neg(a.k))
export const isCostZero = (a: Cost) => isZero(a.m) && isZero(a.k)
// Signo de m·M + k con M → ∞: manda el coeficiente de M.
export const costSign = (a: Cost) => (isZero(a.m) ? sign(a.k) : sign(a.m))
const compareCost = (a: Cost, b: Cost) => costSign(subCost(a, b))

export function costText(a: Cost): string {
  if (isZero(a.m)) return fractionText(a.k)
  const coefficient = equals(a.m, ONE) ? "" : equals(a.m, neg(ONE)) ? "-" : fractionText(a.m)
  const head = `${coefficient}M`
  if (isZero(a.k)) return head
  return `${head} ${sign(a.k) > 0 ? "+" : "-"} ${fractionText(sign(a.k) > 0 ? a.k : neg(a.k))}`
}

export type SimplexMethod = "two-phase" | "big-m"
export type PivotRule = "dantzig" | "bland"
export type SimplexOptions = { method: SimplexMethod; rule: PivotRule }

export type SimplexStep = {
  // 0: una sola fase; 1 y 2: las del método de las dos fases.
  phase: 0 | 1 | 2
  columns: string[]
  basis: string[]
  rows: Fraction[][]
  rhs: Fraction[]
  // Fila de costes reducidos (la de z_j − c_j o c_j − z_j) y valor de la función de la fase (z, o W en la fase 1).
  reduced: Cost[]
  value: Cost
  valueName: "z" | "W"
  reducedName: string
  entering: number | null
  leavingRow: number | null
  ratios: (Fraction | null)[]
  // Todos los pasos que se hacen con esta tabla, para explicar la decisión.
  notes: string[]
  degenerate: boolean
}

export type SimplexStatus = "optimal" | "unbounded" | "infeasible" | "cycling" | "limit"

export type Alternative = { x: Fraction[]; ray: boolean; variable: string }

export type SimplexResult = {
  status: SimplexStatus
  // «simple» si no hizo falta ninguna variable artificial.
  method: "simple" | SimplexMethod
  steps: SimplexStep[]
  n: number
  x: Fraction[] | null
  // Valor de cada variable de holgura o exceso (por restricción, o null si no lleva).
  slacks: (Fraction | null)[]
  objective: Fraction | null
  alternative: Alternative | null
  // Variables de la base final con valor 0.
  degenerateAtEnd: string[]
  unboundedVariable: string | null
  // Restricciones con las filas normalizadas (b ≥ 0) y las que se eliminaron por redundantes.
  flipped: boolean[]
  redundantRows: number[]
  // Índices (en `steps`) de los pasos degenerados.
  degenerateSteps: number[]
  pivots: number
}

const ITERATION_LIMIT = 60

type Column = { name: string; kind: "original" | "slack" | "artificial"; order: number }

// Estado mutable del símplex: se va transformando in situ y se hacen copias para cada paso.
class Tableau {
  columns: Column[]
  rows: Fraction[][]
  rhs: Fraction[]
  basis: string[]
  constructor(columns: Column[], rows: Fraction[][], rhs: Fraction[], basis: string[]) {
    this.columns = columns
    this.rows = rows
    this.rhs = rhs
    this.basis = basis
  }
  index(name: string) {
    return this.columns.findIndex((column) => column.name === name)
  }
  pivot(row: number, col: number) {
    const p = this.rows[row][col]
    this.rows[row] = this.rows[row].map((value) => div(value, p))
    this.rhs[row] = div(this.rhs[row], p)
    for (let i = 0; i < this.rows.length; i++) {
      if (i === row) continue
      const factor = this.rows[i][col]
      if (isZero(factor)) continue
      this.rows[i] = this.rows[i].map((value, j) => sub(value, mul(factor, this.rows[row][j])))
      this.rhs[i] = sub(this.rhs[i], mul(factor, this.rhs[row]))
    }
    this.basis[row] = this.columns[col].name
  }
  removeColumn(name: string) {
    const at = this.index(name)
    if (at < 0) return
    this.columns.splice(at, 1)
    this.rows = this.rows.map((row) => row.filter((_, j) => j !== at))
  }
  clone() {
    const copy = new Tableau([...this.columns], this.rows.map((row) => [...row]), [...this.rhs], [...this.basis])
    return copy
  }
}

type Phase = { phase: 0 | 1 | 2; costOf: (column: Column) => Cost; valueName: "z" | "W"; reducedName: string; displaySign: 1 | -1 }

function reducedRow(tableau: Tableau, phase: Phase) {
  const costs = tableau.basis.map((name) => phase.costOf(tableau.columns[tableau.index(name)]))
  const reduced = tableau.columns.map((column, j) => {
    let z = COST_ZERO
    for (let i = 0; i < tableau.rows.length; i++) z = addCost(z, scaleCost(costs[i], tableau.rows[i][j]))
    return subCost(z, phase.costOf(column))
  })
  let value = COST_ZERO
  for (let i = 0; i < tableau.rows.length; i++) value = addCost(value, scaleCost(costs[i], tableau.rhs[i]))
  return { reduced, value }
}

function snapshot(tableau: Tableau, phase: Phase, extra: Partial<SimplexStep> = {}): SimplexStep {
  const { reduced, value } = reducedRow(tableau, phase)
  return {
    phase: phase.phase,
    columns: tableau.columns.map((column) => column.name),
    basis: [...tableau.basis],
    rows: tableau.rows.map((row) => [...row]),
    rhs: [...tableau.rhs],
    // En los problemas de minimizar (y en la fase 1) se enseña c_j − z_j, que es el signo del máximo de −z.
    reduced,
    value: phase.displaySign < 0 ? negCost(value) : value,
    valueName: phase.valueName,
    reducedName: phase.reducedName,
    entering: null,
    leavingRow: null,
    ratios: [],
    notes: [],
    degenerate: false,
    ...extra,
  }
}

type RunOutcome = "optimal" | "unbounded" | "cycling" | "limit"

// Itera hasta el óptimo de la fase. Cada paso guarda la tabla antes de pivotar, con la columna y la fila elegidas.
function iterate(tableau: Tableau, phase: Phase, rule: PivotRule, steps: SimplexStep[], pending: string[], counters: { pivots: number }): { outcome: RunOutcome; entering: string | null } {
  const seen = new Set<string>()
  for (let iteration = 0; iteration <= ITERATION_LIMIT; iteration++) {
    const signature = [...tableau.basis].sort().join("|")
    if (seen.has(signature)) {
      steps.push(snapshot(tableau, phase, { notes: [...pending.splice(0), "Esta base ya había aparecido: el método está ciclando. Repite el cálculo con la regla de Bland."] }))
      return { outcome: "cycling", entering: null }
    }
    seen.add(signature)

    const { reduced } = reducedRow(tableau, phase)
    const candidates = reduced.map((value, j) => ({ value, j })).filter(({ value, j }) => costSign(value) < 0 && tableau.columns[j].kind !== "artificial")
    if (candidates.length === 0) {
      steps.push(snapshot(tableau, phase, { notes: [...pending.splice(0)] }))
      return { outcome: "optimal", entering: null }
    }
    if (iteration === ITERATION_LIMIT) {
      steps.push(snapshot(tableau, phase, { notes: [...pending.splice(0), `Se ha llegado al límite de ${ITERATION_LIMIT} iteraciones.`] }))
      return { outcome: "limit", entering: null }
    }

    let entering = candidates[0]
    for (const candidate of candidates) {
      if (rule === "bland") {
        if (tableau.columns[candidate.j].order < tableau.columns[entering.j].order) entering = candidate
      } else if (compareCost(candidate.value, entering.value) < 0) entering = candidate
    }
    const col = entering.j
    const notes = [...pending.splice(0)]

    const ratios = tableau.rows.map((row, i) => (sign(row[col]) > 0 ? div(tableau.rhs[i], row[col]) : null))
    const positive = ratios.flatMap((ratio, i) => (ratio ? [{ ratio, i }] : []))
    if (positive.length === 0) {
      steps.push(snapshot(tableau, phase, { entering: col, ratios, notes: [...notes, `Ningún elemento de la columna de ${tableau.columns[col].name} es positivo: puede crecer sin límite.`] }))
      return { outcome: "unbounded", entering: tableau.columns[col].name }
    }
    let best = positive[0].ratio
    for (const { ratio } of positive) if (sign(sub(ratio, best)) < 0) best = ratio
    const tied = positive.filter(({ ratio }) => equals(ratio, best))
    let leaving = tied[0]
    if (rule === "bland") {
      for (const candidate of tied) {
        if (tableau.columns[tableau.index(tableau.basis[candidate.i])].order < tableau.columns[tableau.index(tableau.basis[leaving.i])].order) leaving = candidate
      }
    }
    const degenerate = isZero(best)
    if (degenerate) notes.push("Pivote degenerado: el cociente mínimo es 0, así que cambia la base pero no el valor de la función objetivo.")
    if (tied.length > 1) {
      notes.push(
        `Empate en el cociente mínimo entre ${tied.map(({ i }) => tableau.basis[i]).join(" y ")}: sale ${tableau.basis[leaving.i]} (${rule === "bland" ? "regla de Bland: la de menor índice" : "la primera fila"}) y la siguiente solución será degenerada.`,
      )
    }
    steps.push(snapshot(tableau, phase, { entering: col, leavingRow: leaving.i, ratios, notes, degenerate }))

    const leavingName = tableau.basis[leaving.i]
    const leavingColumn = tableau.columns[tableau.index(leavingName)]
    tableau.pivot(leaving.i, col)
    counters.pivots++
    if (leavingColumn.kind === "artificial") {
      tableau.removeColumn(leavingName)
      pending.push(`${leavingName} ha salido de la base: se elimina su columna, porque una artificial que sale no vuelve a entrar.`)
    }
  }
  return { outcome: "limit", entering: null }
}

function currentSolution(tableau: Tableau, n: number) {
  const x = Array.from({ length: n }, () => ZERO)
  tableau.basis.forEach((name, i) => {
    const column = tableau.columns[tableau.index(name)]
    if (column.kind === "original") x[column.order] = tableau.rhs[i]
  })
  return x
}

// Otra solución óptima: pivotar con una columna no básica de coste reducido 0 (si hay un elemento positivo) da
// el vértice contiguo; si no lo hay, el óptimo se repite a lo largo de una semirrecta.
function findAlternative(tableau: Tableau, phase: Phase, n: number, current: Fraction[]): Alternative | null {
  const { reduced } = reducedRow(tableau, phase)
  for (let j = 0; j < tableau.columns.length; j++) {
    const column = tableau.columns[j]
    if (column.kind === "artificial" || tableau.basis.includes(column.name) || !isCostZero(reduced[j])) continue
    const ratios = tableau.rows.map((row, i) => (sign(row[j]) > 0 ? { ratio: div(tableau.rhs[i], row[j]), i } : null)).filter((item): item is { ratio: Fraction; i: number } => item !== null)
    if (ratios.length === 0) return { x: current, ray: true, variable: column.name }
    let leaving = ratios[0]
    for (const candidate of ratios) if (sign(sub(candidate.ratio, leaving.ratio)) < 0) leaving = candidate
    const next = tableau.clone()
    next.pivot(leaving.i, j)
    const x = currentSolution(next, n)
    if (x.some((value, k) => !equals(value, current[k]))) return { x, ray: false, variable: column.name }
  }
  return null
}

export function solveSimplex(program: LinearProgram, options: SimplexOptions): SimplexResult {
  const n = program.c.length
  const m = program.constraints.length
  const flipped = program.constraints.map((constraint) => sign(constraint.b) < 0)

  const columns: Column[] = Array.from({ length: n }, (_, j) => ({ name: `x${j + 1}`, kind: "original" as const, order: j }))
  const bodies: Fraction[][] = []
  const rhs: Fraction[] = []
  const basis: string[] = []
  const slackColumn: (string | null)[] = []
  let order = n
  const extra: { row: number; column: Column; value: Fraction }[] = []

  program.constraints.forEach((constraint, i) => {
    const flip = flipped[i]
    const a = constraint.a.map((value) => (flip ? neg(value) : value))
    const relation = flip ? (constraint.rel === "<=" ? ">=" : constraint.rel === ">=" ? "<=" : "=") : constraint.rel
    bodies.push(a)
    rhs.push(flip ? neg(constraint.b) : constraint.b)
    slackColumn.push(null)
    if (relation === "<=") {
      const column: Column = { name: `s${i + 1}`, kind: "slack", order: order++ }
      extra.push({ row: i, column, value: ONE })
      slackColumn[i] = column.name
      basis.push(column.name)
    } else {
      if (relation === ">=") {
        const column: Column = { name: `s${i + 1}`, kind: "slack", order: order++ }
        extra.push({ row: i, column, value: neg(ONE) })
        slackColumn[i] = column.name
      }
      basis.push(`a${i + 1}`)
    }
  })
  // Las artificiales van al final, en el orden de las filas.
  const artificials: Column[] = []
  basis.forEach((name, i) => {
    if (name.startsWith("a")) {
      const column: Column = { name, kind: "artificial", order: order++ }
      artificials.push(column)
      extra.push({ row: i, column, value: ONE })
    }
  })
  const allColumns = [...columns, ...extra.filter((item) => item.column.kind === "slack").map((item) => item.column), ...artificials]
  const rows = bodies.map((body, i) => [
    ...body,
    ...allColumns.slice(n).map((column) => extra.find((item) => item.row === i && item.column.name === column.name)?.value ?? ZERO),
  ])

  const tableau = new Tableau(allColumns, rows, rhs, basis)
  const sense = program.sense
  const originalCost = (column: Column): Cost => (column.kind === "original" ? cost(ZERO, sense === "max" ? program.c[column.order] : neg(program.c[column.order])) : COST_ZERO)

  const steps: SimplexStep[] = []
  const pending: string[] = []
  const counters = { pivots: 0 }
  const needsArtificials = artificials.length > 0
  const method: SimplexResult["method"] = needsArtificials ? options.method : "simple"
  const objectivePhase: Phase = {
    phase: 0,
    costOf: originalCost,
    valueName: "z",
    reducedName: sense === "max" ? "z_j − c_j" : "c_j − z_j",
    displaySign: sense === "max" ? 1 : -1,
  }
  const redundantRows: number[] = []

  const finish = (status: SimplexStatus, partial: Partial<SimplexResult> = {}): SimplexResult => ({
    status,
    method,
    steps,
    n,
    x: null,
    slacks: slackColumn.map(() => null),
    objective: null,
    alternative: null,
    degenerateAtEnd: [],
    unboundedVariable: null,
    flipped,
    redundantRows,
    degenerateSteps: steps.flatMap((step, index) => (step.degenerate ? [index] : [])),
    pivots: counters.pivots,
    ...partial,
  })

  let phase: Phase = objectivePhase
  if (needsArtificials && options.method === "two-phase") {
    phase = {
      phase: 1,
      costOf: (column) => (column.kind === "artificial" ? cost(ZERO, neg(ONE)) : COST_ZERO),
      valueName: "W",
      reducedName: "c_j − z_j",
      displaySign: -1,
    }
  } else if (needsArtificials) {
    // Big M: cada artificial penaliza la función con −M (al maximizar) o +M (al minimizar), que en la forma de máximo es −M.
    phase = { ...objectivePhase, phase: 0, costOf: (column) => (column.kind === "artificial" ? cost(neg(ONE), ZERO) : originalCost(column)) }
  }

  let run = iterate(tableau, phase, options.rule, steps, pending, counters)

  if (needsArtificials && options.method === "two-phase") {
    if (run.outcome !== "optimal") return finish(run.outcome === "unbounded" ? "unbounded" : run.outcome)
    const last = steps[steps.length - 1]
    if (!isZero(last.value.k)) {
      last.notes.push(`W = ${fractionText(last.value.k)} > 0: ninguna solución anula las variables artificiales, así que el problema no tiene solución factible.`)
      return finish("infeasible")
    }
    last.notes.push("W = 0: hay solución factible. Se pasa a la fase 2.")
    // Artificiales que siguen en la base con valor 0: se sustituyen por una variable real o, si la fila es nula, se elimina la restricción (redundante).
    for (let i = 0; i < tableau.basis.length; ) {
      const name = tableau.basis[i]
      if (tableau.columns[tableau.index(name)].kind !== "artificial") {
        i++
        continue
      }
      const col = tableau.rows[i].findIndex((value, j) => tableau.columns[j].kind !== "artificial" && !isZero(value))
      if (col < 0) {
        redundantRows.push(Number(name.slice(1)))
        tableau.rows.splice(i, 1)
        tableau.rhs.splice(i, 1)
        tableau.basis.splice(i, 1)
        pending.push(`La fila de ${name} es toda ceros: esa restricción era redundante y se elimina.`)
        continue
      }
      steps.push(snapshot(tableau, phase, { entering: col, leavingRow: i, ratios: tableau.rows.map(() => null), notes: [`${name} sigue en la base con valor 0: se cambia por ${tableau.columns[col].name} (pivote en un elemento no nulo, sin cambiar la solución).`], degenerate: true }))
      tableau.pivot(i, col)
      counters.pivots++
      i++
    }
    for (const column of artificials) tableau.removeColumn(column.name)
    phase = { ...objectivePhase, phase: 2 }
    pending.push("Fase 2: se quitan las columnas artificiales y se vuelve a la función objetivo original.")
    run = iterate(tableau, phase, options.rule, steps, pending, counters)
  }

  if (run.outcome === "unbounded") return finish("unbounded", { unboundedVariable: run.entering })
  if (run.outcome !== "optimal") return finish(run.outcome)

  const stepFinal = steps[steps.length - 1]
  // Big M: una artificial en la base con valor positivo en el óptimo significa que no hay solución factible.
  if (needsArtificials && options.method === "big-m") {
    const stuck = tableau.basis.findIndex((name, i) => tableau.columns[tableau.index(name)].kind === "artificial" && !isZero(tableau.rhs[i]))
    if (stuck >= 0) {
      stepFinal.notes.push(`${tableau.basis[stuck]} sigue en la base con valor ${fractionText(tableau.rhs[stuck])} > 0: no hay solución factible (la penalización M no ha podido sacarla).`)
      return finish("infeasible")
    }
  }

  const x = currentSolution(tableau, n)
  const slacks = slackColumn.map((name) => {
    if (!name) return null
    const at = tableau.basis.indexOf(name)
    return at >= 0 ? tableau.rhs[at] : ZERO
  })
  const objective = stepFinal.value.k
  const degenerateAtEnd = tableau.basis.filter((_, i) => isZero(tableau.rhs[i]))
  const alternative = findAlternative(tableau, phase, n, x)
  if (degenerateAtEnd.length > 0) stepFinal.notes.push(`Solución degenerada: ${degenerateAtEnd.join(", ")} está en la base con valor 0.`)
  if (alternative) {
    stepFinal.notes.push(
      alternative.ray
        ? `${alternative.variable} no está en la base y su coste reducido es 0, pero no tiene elementos positivos: el óptimo se repite a lo largo de una semirrecta.`
        : `${alternative.variable} no está en la base y su coste reducido es 0: hay óptimos alternativos (haciendo entrar ${alternative.variable} se llega a otro vértice con el mismo valor).`,
    )
  }
  return finish("optimal", { x, slacks, objective, alternative, degenerateAtEnd })
}

// Para la tabla: «x1» → «x₁».
const SUBSCRIPTS = "₀₁₂₃₄₅₆₇₈₉"
export const prettyName = (name: string) => name.replace(/(\d+)$/, (digits) => [...digits].map((d) => SUBSCRIPTS[Number(d)]).join(""))
