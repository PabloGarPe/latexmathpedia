"use client"

import { useMemo } from "react"
import { TextAreaField } from "@/components/tools/fields"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { parseNumberList } from "@/lib/tools/parse-number"
import { describe } from "@/lib/tools/stats/descriptive"

const DEFAULTS = { datos: "4 8 6 5 3 7 9 5" }
const MAX_DATA = 5000
const MAX_LISTED = 12

export function DescriptiveTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)

  const parsed = useMemo(() => parseNumberList(values.datos), [values.datos])
  const error =
    parsed.invalid != null
      ? `No entiendo «${parsed.invalid}». Separa los datos con espacios o punto y coma; la coma es la del decimal.`
      : parsed.values.length > MAX_DATA
        ? `Hay demasiados datos (máximo ${MAX_DATA}).`
        : null
  const stats = useMemo(() => (error ? null : describe(parsed.values)), [parsed.values, error])

  const sorted = useMemo(() => [...parsed.values].sort((a, b) => a - b), [parsed.values])

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Datos"
            value={values.datos}
            onChange={(v) => setValue("datos", v)}
            error={error}
            hint="Separados por espacios, saltos de línea o punto y coma. Decimales con coma o punto."
            rows={8}
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {stats ? (
        <>
          <ResultCard label="Media" value={formatNumber(stats.mean)} detail={`${stats.n} ${stats.n === 1 ? "dato" : "datos"} · suma ${formatNumber(stats.sum)}`} />
          <DataTable
            caption="Medidas de posición y dispersión de los datos"
            columns={["Medida", "Valor"]}
            rows={[
              { key: "n", cells: ["Número de datos (n)", stats.n] },
              { key: "mean", cells: ["Media", formatNumber(stats.mean)] },
              { key: "median", cells: ["Mediana", formatNumber(stats.median)] },
              { key: "mode", cells: ["Moda", stats.modes.length ? stats.modes.map((m) => formatNumber(m)).join("; ") : "No hay (todos aparecen una vez)"] },
              { key: "min", cells: ["Mínimo", formatNumber(stats.min)] },
              { key: "max", cells: ["Máximo", formatNumber(stats.max)] },
              { key: "range", cells: ["Rango", formatNumber(stats.range)] },
              { key: "q1", cells: ["Primer cuartil (Q₁)", formatNumber(stats.q1)] },
              { key: "q3", cells: ["Tercer cuartil (Q₃)", formatNumber(stats.q3)] },
              { key: "iqr", cells: ["Rango intercuartílico", formatNumber(stats.iqr)] },
              { key: "pvar", cells: ["Varianza poblacional (σ²)", formatNumber(stats.populationVariance)] },
              { key: "psd", cells: ["Desviación típica poblacional (σ)", formatNumber(stats.populationSd)] },
              { key: "svar", cells: ["Varianza muestral (s²)", stats.sampleVariance == null ? "—" : formatNumber(stats.sampleVariance)] },
              { key: "ssd", cells: ["Desviación típica muestral (s)", stats.sampleSd == null ? "—" : formatNumber(stats.sampleSd)] },
              { key: "cv", cells: ["Coeficiente de variación", stats.coefficientOfVariation == null ? "—" : formatNumber(stats.coefficientOfVariation)] },
            ]}
          />
          <Steps>
            <MathBlock tex={meanLine(sorted, stats.sum, stats.mean)} />
            <MathBlock tex={varianceLine(stats.populationVariance * stats.n, stats.n, stats.populationVariance, stats.sampleVariance)} />
            <p className="text-muted-foreground">
              Datos ordenados: {sorted.slice(0, 200).map((v) => formatNumber(v)).join(", ")}
              {sorted.length > 200 ? "…" : ""}
            </p>
          </Steps>
        </>
      ) : (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          {error ? "Corrige los datos para ver el resultado." : "Escribe al menos un dato para ver el resultado."}
        </p>
      )}
    </ToolLayout>
  )
}

function meanLine(sorted: number[], sum: number, mean: number) {
  const n = sorted.length
  const listed = n <= MAX_LISTED ? sorted.map((v) => texNumber(v)).join("+") : `${sorted.slice(0, 4).map((v) => texNumber(v)).join("+")}+\\cdots+${texNumber(sorted[n - 1])}`
  return `\\bar{x}=\\frac{\\sum x_i}{n}=\\frac{${listed}}{${n}}=\\frac{${texNumber(sum)}}{${n}}=${texNumber(mean)}`
}

function varianceLine(sumSquares: number, n: number, population: number, sample: number | null) {
  const base = `\\sum(x_i-\\bar{x})^2=${texNumber(sumSquares)},\\qquad \\sigma^2=\\frac{${texNumber(sumSquares)}}{${n}}=${texNumber(population)}`
  return sample == null ? base : `${base},\\qquad s^2=\\frac{${texNumber(sumSquares)}}{${n - 1}}=${texNumber(sample)}`
}
