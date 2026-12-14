// Problema dual de un programa lineal con variables no negativas, y su resolución con el mismo símplex.
//
//   Primal máx cᵀx, Ax {≤,≥,=} b, x ≥ 0   →   dual mín bᵀy, Aᵀy ≥ c, con y_i ≥ 0 / ≤ 0 / libre según sea ≤ / ≥ / = la restricción i.
//   Primal mín cᵀx, Ax {≤,≥,=} b, x ≥ 0   →   dual máx bᵀy, Aᵀy ≤ c, con y_i ≥ 0 / ≤ 0 / libre según sea ≥ / ≤ / = la restricción i.

import { add, isZero, mul, neg, sub, ZERO, type Fraction } from "../algebra/fraction.ts"
import type { Constraint, LinearProgram, Sense } from "./lp.ts"
import { solveSimplex, type SimplexOptions, type SimplexResult } from "./simplex.ts"

export type VariableSign = "ge0" | "le0" | "free"

export type DualProgram = {
  sense: Sense
  b: Fraction[]
  signs: VariableSign[]
  // Una restricción por variable del primal: Σ_i a_ij y_i (≥ o ≤) c_j.
  constraints: Constraint[]
}

export function dualOf(primal: LinearProgram): DualProgram {
  const maximize = primal.sense === "max"
  const sense: Sense = maximize ? "min" : "max"
  const signs = primal.constraints.map((constraint): VariableSign => {
    if (constraint.rel === "=") return "free"
    return (constraint.rel === "<=") === maximize ? "ge0" : "le0"
  })
  const constraints = primal.c.map((cj, j): Constraint => ({
    a: primal.constraints.map((constraint) => constraint.a[j]),
    rel: maximize ? ">=" : "<=",
    b: cj,
  }))
  return { sense, b: primal.constraints.map((constraint) => constraint.b), signs, constraints }
}

export type DualSolution = {
  dual: DualProgram
  // Programa equivalente con todas las variables ≥ 0 (cambio y = −y′ o y = y⁺ − y⁻).
  standard: LinearProgram
  result: SimplexResult
  y: Fraction[] | null
  objective: Fraction | null
}

export function solveDual(primal: LinearProgram, options: SimplexOptions): DualSolution {
  const dual = dualOf(primal)
  // Columnas del programa estándar: (variable del dual, signo con el que entra).
  const columns: { variable: number; factor: 1 | -1 }[] = []
  dual.signs.forEach((kind, variable) => {
    if (kind === "ge0") columns.push({ variable, factor: 1 })
    else if (kind === "le0") columns.push({ variable, factor: -1 })
    else columns.push({ variable, factor: 1 }, { variable, factor: -1 })
  })
  const scale = (value: Fraction, factor: 1 | -1) => (factor === 1 ? value : neg(value))
  const standard: LinearProgram = {
    sense: dual.sense,
    c: columns.map(({ variable, factor }) => scale(dual.b[variable], factor)),
    constraints: dual.constraints.map((constraint) => ({
      a: columns.map(({ variable, factor }) => scale(constraint.a[variable], factor)),
      rel: constraint.rel,
      b: constraint.b,
    })),
  }
  const result = solveSimplex(standard, options)
  let y: Fraction[] | null = null
  if (result.x) {
    y = dual.b.map(() => ZERO)
    columns.forEach(({ variable, factor }, k) => {
      y![variable] = add(y![variable], scale(result.x![k], factor))
    })
  }
  return { dual, standard, result, y, objective: result.objective }
}

// Holgura de cada restricción del primal y del dual en las soluciones dadas, para las holguras complementarias.
export function slackOf(constraint: Constraint, values: Fraction[]): Fraction {
  let lhs = ZERO
  constraint.a.forEach((coefficient, j) => (lhs = add(lhs, mul(coefficient, values[j]))))
  return sub(constraint.b, lhs)
}

export type Complementary = { label: string; value: Fraction; partner: string; slack: Fraction; satisfied: boolean }

export function complementarySlackness(primal: LinearProgram, dual: DualProgram, x: Fraction[], y: Fraction[]): Complementary[] {
  const rows: Complementary[] = []
  primal.constraints.forEach((constraint, i) => {
    const slack = slackOf(constraint, x)
    rows.push({ label: `y${i + 1}`, value: y[i], partner: `holgura de la restricción ${i + 1}`, slack, satisfied: isZero(slack) || isZero(y[i]) })
  })
  dual.constraints.forEach((constraint, j) => {
    const slack = slackOf(constraint, y)
    rows.push({ label: `x${j + 1}`, value: x[j], partner: `holgura de la restricción ${j + 1} del dual`, slack, satisfied: isZero(slack) || isZero(x[j]) })
  })
  return rows
}
