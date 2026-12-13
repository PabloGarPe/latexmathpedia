import { texNumber } from "../format.ts"

// Matriz de decimales en LaTeX.
export function realMatrixTex(m: number[][], digits = 5): string {
  return `\\left(\\begin{array}{${"r".repeat(m[0]?.length ?? 1)}}${m.map((row) => row.map((value) => texNumber(value, digits)).join(" & ")).join("\\\\")}\\end{array}\\right)`
}
