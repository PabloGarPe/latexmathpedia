"use client"

import { useMemo } from "react"
import { errorOf, numberText } from "@/components/tools/analysis-parts"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolFigure } from "@/components/tools/tool-figure"
import { ToolLayout } from "@/components/tools/tool-layout"
import { ExampleButtons } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { analyseSeries, indexToPair, pairToIndex, type Limit, type Term } from "@/lib/tools/analysis/double-series"
import { fieldFromNode, parseExpression, replaceVariables, tex } from "@/lib/tools/numeric/expression"

const MODES = [
  { value: "formula", label: "Serie doble con su fórmula" },
  { value: "diagonal", label: "Contraejemplo: 1 y −1 en dos diagonales" },
  { value: "enumeracion", label: "ℕ × ℕ es numerable" },
] as const
type Mode = (typeof MODES)[number]["value"]

const DEFAULTS = { modo: "formula", a: "1/(2^n*3^m)", i: "3", j: "2", k: "8" }
const EXAMPLES = [
  { label: "1/(2ⁿ3ᵐ)", values: { a: "1/(2^n*3^m)" } },
  { label: "1/(nm)²", values: { a: "1/(n*m)^2" } },
  { label: "1/(n + m)²", values: { a: "1/(n+m)^2" } },
  { label: "(−1)ⁿ⁺ᵐ/(nm)", values: { a: "(-1)^(n+m)/(n*m)" } },
]

export function DoubleSeriesTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.find((item) => item.value === values.modo)?.value ?? "formula"
  const formula = useMemo(() => parseExpression(values.a, ["n", "m"], "Escribe a(n, m), por ejemplo 1/(2^n*3^m)."), [values.a])
  const term = useMemo<Term | null>(() => {
    if (mode === "diagonal") return (n, m) => (n === m ? 1 : m === n + 1 ? -1 : 0)
    if (!formula.ok) return null
    // El evaluador guarda la primera variable como x.
    return fieldFromNode(replaceVariables(formula.value, (name) => ({ type: "var", name: name === "n" ? "x" : "y" }))).value
  }, [mode, formula])
  const report = useMemo(() => (mode !== "enumeracion" && term ? analyseSeries(term) : null), [mode, term])
  const index = (text: string, max: number) => (/^\d+$/.test(text.trim()) && Number(text) >= 1 && Number(text) <= max ? Number(text) : null)
  const [i, j, k] = [index(values.i, 1000), index(values.j, 1000), index(values.k, 1_000_000)]
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres ver" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "formula" && (
            <>
              <TextField label="Término a(n, m)" value={values.a} onChange={(v) => setValue("a", v)} error={errorOf(formula)} hint="n es la fila y m la columna, las dos desde 1." />
              <ExampleButtons examples={EXAMPLES} onPick={(v) => setValue("a", v.a)} />
            </>
          )}
          {mode === "enumeracion" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <TextField label="Fila i" value={values.i} onChange={(v) => setValue("i", v)} error={i === null ? "De 1 a 1000." : null} />
                <TextField label="Columna j" value={values.j} onChange={(v) => setValue("j", v)} error={j === null ? "De 1 a 1000." : null} />
              </div>
              <TextField label="¿Qué par ocupa el lugar k?" value={values.k} onChange={(v) => setValue("k", v)} error={k === null ? "De 1 a 1 000 000." : null} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "enumeracion" ? (
        i !== null && j !== null && k !== null ? <Enumeration i={i} j={j} k={k} /> : <InvalidNotice />
      ) : !report || !term ? (
        <InvalidNotice />
      ) : "error" in report ? (
        <InvalidNotice>{report.error}</InvalidNotice>
      ) : (
        <Series report={report} term={term} name={mode === "diagonal" ? "\\begin{cases}1&m=n\\\\-1&m=n+1\\\\0&\\text{en otro caso}\\end{cases}" : formula.ok ? tex(formula.value) : ""} />
      )}
    </ToolLayout>
  )
}

const limitText = (limit: Limit) => (limit.kind === "converge" ? numberText(limit.value, 5) : limit.kind === "diverge" ? "diverge" : "sin decidir")

function Series({ report, term, name }: { report: Exclude<ReturnType<typeof analyseSeries>, { error: string }>; term: Term; name: string }) {
  const { absolute, byRows, byColumns, byDiagonals, square } = report
  const good = absolute.kind === "converge"
  const agree = byRows.kind === "converge" && byColumns.kind === "converge" && Math.abs(byRows.value - byColumns.value) < 1e-2 * Math.max(1, Math.abs(byRows.value))
  const cells = [1, 2, 3, 4, 5]
  return (
    <>
      <ResultCard
        label="Suma de la serie doble"
        value={good ? numberText(square.value, 5) : byRows.kind === "converge" && byColumns.kind === "converge" && !agree ? "depende del orden" : absolute.kind === "diverge" ? "no converge absolutamente" : "sin decidir"}
        detail={good ? "Converge absolutamente: se puede sumar en el orden que se quiera." : `Por filas: ${limitText(byRows)}. Por columnas: ${limitText(byColumns)}.`}
        statement={<MathBlock tex={`\\sum_{n,m=1}^{\\infty}a_{n,m},\\qquad a_{n,m}=${name}`} />}
      />
      <StatGrid>
        <Stat label="Por filas" value={limitText(byRows)} />
        <Stat label="Por columnas" value={limitText(byColumns)} />
        <Stat label="Por diagonales" value={limitText(byDiagonals)} />
        <Stat label="Σ |a(n, m)|" value={limitText(absolute)} />
      </StatGrid>
      <DataTable caption="Primeros términos: n baja y m va hacia la derecha" columns={["n \\ m", ...cells.map(String), "Suma de la fila"]} rows={cells.map((n) => ({ key: n, cells: [n, ...cells.map((m) => numberText(term(n, m), 4)), limitText(report.rows[n - 1].sum)] }))} />
      <DataTable caption="Suma de cada columna" columns={["Columna m", "Suma"]} rows={report.columns.map((column) => ({ key: column.index, cells: [column.index, limitText(column.sum)] }))} />
      <DataTable caption="Sumas en cuadrados N × N" columns={["N", "Σ a(n, m)", "Σ |a(n, m)|"]} rows={report.rectangles.map((item) => ({ key: item.size, cells: [item.size, numberText(item.sum), numberText(item.absolute)] }))} />
      <Callout tone={good ? "info" : "warning"}>
        {good
          ? "Las sumas de |a(n, m)| están acotadas, así que hay convergencia absoluta y las sumas por filas, por columnas y por diagonales coinciden."
          : agree
            ? "Σ |a(n, m)| no parece finita. Que por filas y por columnas salga lo mismo no lo garantiza ningún teorema: es propio de esta serie."
            : "Σ |a(n, m)| no parece finita, así que no se puede reordenar: cada manera de sumar puede dar un resultado distinto."}
      </Callout>
      <Steps title="Relación con Fubini">
        <p>Una serie doble es una integral en ℕ × ℕ con la medida de contar. Sumar por filas o por columnas son las dos integrales reiteradas.</p>
        <p>Si a(n, m) ≥ 0, Tonelli asegura que coinciden, aunque valgan ∞. Con signos hace falta Σ |a(n, m)| &lt; ∞, que es la hipótesis de Fubini.</p>
        <p>Los límites se estiman con sumas de hasta 400 × 400 términos: si la serie converge o diverge muy despacio, el resultado es orientativo.</p>
      </Steps>
    </>
  )
}

function Enumeration({ i, j, k }: { i: number; j: number; k: number }) {
  const position = pairToIndex(i, j)
  const pair = indexToPair(k)
  const size = 6
  return (
    <>
      <ResultCard label={`Lugar del par (${i}, ${j})`} value={position.toLocaleString("es-ES", { useGrouping: "always" })} detail={`Está en la diagonal ${i + j - 1}, y en el lugar ${k} está el par (${pair.i}, ${pair.j}).`} statement={<MathBlock tex="(i,j)\longmapsto\frac{(i+j-2)(i+j-1)}{2}+i" />} />
      <ToolFigure caption="Se recorren las diagonales i + j = constante, bajando en cada una. En cada casilla, su lugar en la lista.">
        {({ width }) => {
          const cell = Math.min(64, (width - 28) / size)
          const at = (value: number) => 28 + (value - 0.5) * cell
          return (
            <svg className="block max-w-full" width={width} height={28 + size * cell} role="img" aria-label="Enumeración de los pares por diagonales">
              {Array.from({ length: size }, (_, d) => (
                <line key={d} x1={at(d + 1)} y1={at(1)} x2={at(1)} y2={at(d + 1)} strokeWidth={2} className="stroke-primary/40" />
              ))}
              {Array.from({ length: size }, (_, r) => r + 1).map((row) => (
                <g key={row}>
                  <text x={8} y={at(row) + 4} className="fill-muted-foreground text-[12px]">{row}</text>
                  <text x={at(row)} y={16} textAnchor="middle" className="fill-muted-foreground text-[12px]">{row}</text>
                  {Array.from({ length: size }, (_, c) => c + 1).map((column) => {
                    const value = pairToIndex(row, column)
                    const marked = (row === i && column === j) || value === k
                    return (
                      <g key={column}>
                        <circle cx={at(column)} cy={at(row)} r={Math.min(15, cell * 0.36)} className={marked ? "fill-primary stroke-primary" : "fill-card stroke-border"} />
                        <text x={at(column)} y={at(row) + 4} textAnchor="middle" className={`${marked ? "fill-primary-foreground" : "fill-foreground"} text-[12px]`}>{value}</text>
                      </g>
                    )
                  })}
                </g>
              ))}
            </svg>
          )
        }}
      </ToolFigure>
      <DataTable
        caption="Los primeros pares de la lista"
        columns={["Lugar", "Par (i, j)", "Diagonal", "Fracción i/j"]}
        rows={Array.from({ length: 15 }, (_, index) => {
          const item = indexToPair(index + 1)
          return { key: index, cells: [index + 1, `(${item.i}, ${item.j})`, item.i + item.j - 1, `${item.i}/${item.j}`] }
        })}
      />
      <Steps title="Por qué es una biyección">
        <p>La diagonal s = i + j − 1 tiene s pares, y antes de ella hay 1 + 2 + … + (s − 1) = s(s − 1)/2. El par (i, j) es el i-ésimo de la suya.</p>
        <p>Para volver, se busca la mayor s con s(s − 1)/2 &lt; k. Entonces i = k − s(s − 1)/2 y j = s + 1 − i.</p>
        <p>Con esto, una unión numerable de conjuntos numerables es numerable, y también ℚ: cada fracción positiva i/j aparece en la lista.</p>
      </Steps>
    </>
  )
}
