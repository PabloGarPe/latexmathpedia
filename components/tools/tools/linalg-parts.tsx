import { MathBlock } from "@/components/tools/math-block"
import { fractionTex, type Fraction } from "@/lib/tools/algebra/fraction"

// Un vector (fila) como «(1, 1/2, 0)» en TeX.
export const vecTex = (v: Fraction[]) => `\\left(${v.map(fractionTex).join(",\\ ")}\\right)`

// Lista de vectores como `{v₁, v₂}`; vacía = `{0}`.
export function SpanTex({ vectors, label }: { vectors: Fraction[][]; label?: string }) {
  const body = vectors.length === 0 ? "\\{\\,\\mathbf 0\\,\\}" : `\\left\\{${vectors.map(vecTex).join(",\\ ")}\\right\\}`
  return <MathBlock tex={`${label ? `${label}=` : ""}${body}`} />
}

// Ecuaciones a·x = 0 con variables x₁…xₙ.
export function equationsTex(rows: Fraction[][], rhs?: Fraction[]): string {
  if (rows.length === 0) return "\\text{(sin ecuaciones: todo el espacio)}"
  const lines = rows.map((row, k) => {
    const terms: string[] = []
    row.forEach((coefficient, j) => {
      if (coefficient.n === BigInt(0)) return
      const tex = fractionTex(coefficient)
      const magnitude = tex.startsWith("-") ? tex.slice(1) : tex
      const negative = tex.startsWith("-")
      const text = `${magnitude === "1" ? "" : magnitude}x_{${j + 1}}`
      terms.push(`${terms.length === 0 ? (negative ? "-" : "") : negative ? "-" : "+"}${text}`)
    })
    return `${terms.join(" ") || "0"} = ${rhs ? fractionTex(rhs[k]) : "0"}`
  })
  return `\\begin{cases}${lines.join("\\\\")}\\end{cases}`
}
