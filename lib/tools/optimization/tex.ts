// Fórmulas en TeX de los programas lineales (el enunciado, el dual y la forma estándar).

import { fractionTex, isZero, neg, sign, type Fraction } from "../algebra/fraction.ts"
import type { DualProgram, VariableSign } from "./dual.ts"
import type { LinearProgram, Relation } from "./lp.ts"
import type { SimplexMethod } from "./simplex.ts"

export function linearTex(coefficients: Fraction[], name: string): string {
  let out = ""
  coefficients.forEach((coefficient, j) => {
    if (isZero(coefficient)) return
    const negative = sign(coefficient) < 0
    const magnitude = negative ? neg(coefficient) : coefficient
    const unit = magnitude.n === magnitude.d
    const body = `${unit ? "" : fractionTex(magnitude)}${unit ? "" : "\\,"}${name}_{${j + 1}}`
    out += out === "" ? `${negative ? "-" : ""}${body}` : ` ${negative ? "-" : "+"} ${body}`
  })
  return out === "" ? "0" : out
}

const RELATION_TEX: Record<Relation, string> = { "<=": "\\le", ">=": "\\ge", "=": "=" }

export function programTex(program: LinearProgram, name = "x", signsLine = true): string {
  const rows = program.constraints.map((c) => `${linearTex(c.a, name)} & ${RELATION_TEX[c.rel]} ${fractionTex(c.b)}`)
  const head = `\\text{${program.sense === "max" ? "máx" : "mín"}}\\ z=${linearTex(program.c, name)}`
  const tail = signsLine ? `\\\\ ${name}_j\\ge 0` : ""
  return `\\begin{aligned}&${head}\\\\ &\\text{s. a:}\\\\ ${rows.join("\\\\ ")}${tail}\\end{aligned}`
}

const SIGN_TEX: Record<VariableSign, string> = { ge0: "\\ge 0", le0: "\\le 0", free: "\\text{libre}" }

export function dualTex(dual: DualProgram): string {
  const rows = dual.constraints.map((c) => `${linearTex(c.a, "y")} & ${RELATION_TEX[c.rel]} ${fractionTex(c.b)}`)
  const head = `\\text{${dual.sense === "max" ? "máx" : "mín"}}\\ w=${linearTex(dual.b, "y")}`
  const signs = dual.signs.map((kind, i) => `y_{${i + 1}}${SIGN_TEX[kind]}`).join(",\\ ")
  return `\\begin{aligned}&${head}\\\\ &\\text{s. a:}\\\\ ${rows.join("\\\\ ")}\\\\ &${signs}\\end{aligned}`
}


// Forma estándar tras pasar b a no negativo: holguras (+s), excesos (−s) y artificiales (+a), y la función de cada método.
export function standardFormTex(program: LinearProgram, flipped: boolean[], method: SimplexMethod): { objective: string; rows: string[]; artificial: boolean } {
  const rows = program.constraints.map((constraint, i) => {
    const flip = flipped[i]
    const a = constraint.a.map((value) => (flip ? neg(value) : value))
    const b = flip ? neg(constraint.b) : constraint.b
    const relation: Relation = flip ? (constraint.rel === "<=" ? ">=" : constraint.rel === ">=" ? "<=" : "=") : constraint.rel
    const extra = relation === "<=" ? `+ s_{${i + 1}}` : relation === ">=" ? `- s_{${i + 1}} + a_{${i + 1}}` : `+ a_{${i + 1}}`
    return `${linearTex(a, "x")} ${extra} = ${fractionTex(b)}`
  })
  const artificials = program.constraints.flatMap((constraint, i) => {
    const relation: Relation = flipped[i] ? (constraint.rel === "<=" ? ">=" : constraint.rel === ">=" ? "<=" : "=") : constraint.rel
    return relation === "<=" ? [] : [`a_{${i + 1}}`]
  })
  const artificial = artificials.length > 0
  const penalty = artificial ? ` ${program.sense === "max" ? "-" : "+"} M\\left(${artificials.join(" + ")}\\right)` : ""
  const objective =
    artificial && method === "two-phase"
      ? `\\text{Fase 1: mín}\\ W=${artificials.join(" + ")}\\qquad \\text{Fase 2: ${program.sense === "max" ? "máx" : "mín"}}\\ z=${linearTex(program.c, "x")}`
      : `\\text{${program.sense === "max" ? "máx" : "mín"}}\\ z=${linearTex(program.c, "x")}${penalty}`
  return { objective, rows, artificial }
}
