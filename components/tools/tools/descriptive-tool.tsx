"use client"

import { useMemo } from "react"
import { BoxPlot } from "@/components/tools/box-plot"
import { NumberField, TextAreaField } from "@/components/tools/fields"
import { HistogramChart } from "@/components/tools/histogram-chart"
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
import { boxPlot, describe, histogram, MAX_BINS, sturges } from "@/lib/tools/stats/descriptive"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { datos: "4 8 6 5 3 7 9 5", clases: "" }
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

  // Vacío = regla de Sturges.
  const classes = values.clases.trim() === "" ? null : parseIntegerIn(values.clases, "El número de clases", 1, MAX_BINS)
  const bins = stats ? histogram(parsed.values, classes?.ok ? classes.value : sturges(stats.n)) : []
  const box = stats ? boxPlot(parsed.values) : null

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
          <NumberField label="Clases del histograma (opcional)" value={values.clases} onChange={(v) => setValue("clases", v)} error={classes && !classes.ok ? classes.error : null} hint="Vacío: las de la regla de Sturges." />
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
          {box && (
            <>
              <h2 className="text-sm font-semibold">Histograma</h2>
              <HistogramChart bins={bins} label={`Histograma de ${stats.n} datos en ${bins.length} clases`} />
              <DataTable
                caption="Frecuencias por clase: cada una incluye su extremo izquierdo; la última, también el derecho"
                columns={["Clase", "Frecuencia", "Relativa", "Acumulada"]}
                rows={bins.map((bin, i) => ({
                  key: i,
                  cells: [
                    `[${formatNumber(bin.from, 4)} ; ${formatNumber(bin.to, 4)}${i === bins.length - 1 ? "]" : ")"}`,
                    bin.count,
                    formatNumber(bin.count / stats.n, 3),
                    bins.slice(0, i + 1).reduce((sum, other) => sum + other.count, 0),
                  ],
                }))}
              />
              <h2 className="text-sm font-semibold">Diagrama de caja</h2>
              <BoxPlot box={box} label={`Diagrama de caja: Q1 ${formatNumber(box.q1)}, mediana ${formatNumber(box.median)}, Q3 ${formatNumber(box.q3)}`} />
              <p className="text-sm text-muted-foreground">
                Bigotes de {formatNumber(box.low)} a {formatNumber(box.high)}. {box.outliers.length === 0 ? "Sin datos atípicos." : `Atípicos (a más de 1,5 veces el rango intercuartílico de la caja): ${box.outliers.slice(0, 20).map((v) => formatNumber(v)).join("; ")}${box.outliers.length > 20 ? "…" : ""}`}
              </p>
            </>
          )}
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
