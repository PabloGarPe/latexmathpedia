"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextAreaField } from "@/components/tools/fields"
import { FunctionChart } from "@/components/tools/function-chart"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { polynomialTex } from "@/lib/tools/algebra/eigen"
import { equals, fractionTex, fractionText, parseFraction, sign, toNumber, neg } from "@/lib/tools/algebra/fraction"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { dividedDifferences, naturalSpline, newtonPolynomial, splineValue, type Node } from "@/lib/tools/numeric/interpolation"
import { evaluateExact } from "@/lib/tools/algebra/polynomial"

const DEFAULTS = { datos: "0 1\n1 2\n2 0\n3 5", x0: "1,5" }
const MAX_NODES = 10

function parseNodes(text: string): { nodes: Node[]; error: string | null } {
  const nodes: Node[] = []
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean)
  if (lines.length > MAX_NODES) return { nodes, error: `Como mucho ${MAX_NODES} puntos.` }
  for (const [index, line] of lines.entries()) {
    const parts = line.split(/[\s;]+/).filter(Boolean)
    const x = parts.length === 2 ? parseFraction(parts[0]) : null
    const y = parts.length === 2 ? parseFraction(parts[1]) : null
    if (!x || !y) return { nodes, error: `Línea ${index + 1}: hacen falta dos números, x e y.` }
    if (nodes.some((node) => equals(node.x, x))) return { nodes, error: `Línea ${index + 1}: esa x está repetida.` }
    nodes.push({ x, y })
  }
  return { nodes, error: nodes.length < 2 ? "Hacen falta al menos 2 puntos." : null }
}

export function InterpolationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const { nodes, error } = useMemo(() => parseNodes(values.datos), [values.datos])
  const x0 = values.x0.trim() === "" ? null : parseFraction(values.x0)
  const x0Error = values.x0.trim() !== "" && !x0 ? "x₀ tiene que ser un número." : null

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Nodos (x y)" value={values.datos} onChange={(v) => setValue("datos", v)} error={error} hint="Un punto por línea; admite fracciones. Las x, distintas." rows={8} />
          <NumberField label="Evaluar en x₀ (opcional)" value={values.x0} onChange={(v) => setValue("x0", v)} error={x0Error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {error ? <InvalidNotice>Corrige los nodos para ver el resultado.</InvalidNotice> : <Results nodes={nodes} x0={x0} />}
    </ToolLayout>
  )
}

function Results({ nodes, x0 }: { nodes: Node[]; x0: ReturnType<typeof parseFraction> }) {
  const polynomial = useMemo(() => newtonPolynomial(nodes), [nodes])
  const table = useMemo(() => dividedDifferences(nodes), [nodes])
  const spline = useMemo(() => naturalSpline(nodes), [nodes])
  const coefficients = useMemo(() => polynomial.map(toNumber), [polynomial])
  const value = (x: number) => coefficients.reduceRight((sum, c) => sum * x + c, 0)

  const xs = nodes.map((node) => toNumber(node.x))
  const at = x0 ? toNumber(x0) : null
  const low = Math.min(...xs, at ?? Infinity)
  const high = Math.max(...xs, at ?? -Infinity)
  const margin = (high - low) * 0.08

  // «(x − x₀)(x − x₁)…»
  const factor = (node: Node) => (sign(node.x) === 0 ? "x" : `\\left(x${sign(node.x) < 0 ? "+" : "-"}${fractionTex(sign(node.x) < 0 ? neg(node.x) : node.x)}\\right)`)
  const newtonTerms = table.map((column, k) => `${k === 0 ? "" : sign(column[0]) < 0 ? "-" : "+"}${fractionTex(k > 0 && sign(column[0]) < 0 ? neg(column[0]) : column[0])}${nodes.slice(0, k).map(factor).join("")}`)
  const exactAt = x0 ? evaluateExact(polynomial, x0) : null

  return (
    <>
      <ResultCard
        label={exactAt ? `Polinomio interpolador en x₀ = ${fractionText(x0!)}` : `Polinomio de grado ≤ ${nodes.length - 1}`}
        value={exactAt ? formatNumber(toNumber(exactAt), 8) : `${nodes.length} nodos`}
        detail={exactAt && exactAt.d !== BigInt(1) ? `Exacto: ${fractionText(exactAt)}` : undefined}
      />
      <MathBlock tex={`P(x)=${polynomialTex(polynomial, "x")}`} />
      {at != null && <Stat label="Spline cúbico natural en x₀" value={formatNumber(splineValue(spline, at), 8)} />}
      <FunctionChart
        fn={value}
        secondary={(x) => splineValue(spline, x)}
        domain={[low - margin, high + margin]}
        points={[...nodes.map((node) => ({ x: toNumber(node.x), y: toNumber(node.y) })), ...(at != null ? [{ x: at, y: value(at), highlight: true }] : [])]}
        label="Polinomio interpolador (línea continua), spline cúbico natural (discontinua) y nodos"
      />
      <p className="text-xs text-muted-foreground">Línea continua: polinomio interpolador. Discontinua: spline cúbico natural.</p>
      <DataTable
        caption="Diferencias divididas (la fila superior da los coeficientes de Newton)"
        columns={["x", "f[xᵢ]", ...table.slice(1).map((_, k) => `Orden ${k + 1}`)]}
        rows={nodes.map((node, i) => ({
          key: i,
          cells: [fractionText(node.x), ...table.map((column) => (column[i] ? fractionText(column[i]) : ""))],
        }))}
      />
      <Steps title="Forma de Newton, de Lagrange y trozos del spline">
        <MathBlock tex={`P(x)=${newtonTerms.join("")}`} />
        {nodes.length <= 6 && (
          <>
            <MathBlock tex={`P(x)=${nodes.map((node, i) => `${i ? "+" : ""}\\left(${fractionTex(node.y)}\\right)L_{${i}}(x)`).join("")}`} />
            {nodes.map((node, i) => {
              const others = nodes.filter((_, j) => j !== i)
              const denominator = others.map((other) => `\\left(${texNumber(toNumber(node.x))}-\\left(${texNumber(toNumber(other.x))}\\right)\\right)`).join("")
              return <MathBlock key={i} tex={`L_{${i}}(x)=\\frac{${others.map(factor).join("")}}{${denominator}}`} />
            })}
          </>
        )}
        {spline.map((piece, i) => {
          const t = piece.from === 0 ? "x" : `\\left(x${piece.from < 0 ? "+" : "-"}${texNumber(Math.abs(piece.from))}\\right)`
          const term = (c: number, power: string) => `${c < 0 ? "-" : "+"}${texNumber(Math.abs(c))}\\,${t}${power}`
          return <MathBlock key={`s${i}`} tex={`S_{${i}}(x)=${texNumber(piece.a)}${term(piece.b, "")}${term(piece.c, "^2")}${term(piece.d, "^3")},\\quad x\\in[${texNumber(piece.from)},\\,${texNumber(piece.to)}]`} />
        })}
      </Steps>
    </>
  )
}
