import { MathBlock } from "@/components/tools/math-block"
import { texNumber } from "@/lib/tools/format"
import { tex, type Node } from "@/lib/tools/numeric/expression"

export const VAR_OPTIONS = [
  { value: "2", label: "Dos variables (x, y)" },
  { value: "3", label: "Tres variables (x, y, z)" },
] as const

export const varsOf = (count: string) => (count === "3" ? ["x", "y", "z"] : ["x", "y"])

export const pmatrix = (rows: string[][]) => `\\begin{pmatrix}${rows.map((r) => r.join(" & ")).join(" \\\\ ")}\\end{pmatrix}`

export const numberMatrix = (m: number[][]) => pmatrix(m.map((r) => r.map((v) => texNumber(Number(v.toPrecision(8))))))

export const nodeMatrix = (m: Node[][]) => pmatrix(m.map((r) => r.map((n) => tex(n))))

export function Formula({ children }: { children: string }) {
  return <MathBlock tex={children} />
}

export const parsePoint = (texts: string[]): number[] | null => {
  const values = texts.map((text) => Number(text.trim().replace(",", ".")))
  return values.length > 0 && values.every((v) => Number.isFinite(v)) ? values : null
}
