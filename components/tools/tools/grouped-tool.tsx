"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { PlotChart, type PlotSeries } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { parseNumber } from "@/lib/tools/parse-number"
import { grouped, parseClasses, quantile } from "@/lib/tools/stats/grouped"

const DEFAULTS = { datos: "0 10 5\n10 20 12\n20 30 8\n30 40 5" }
const f = formatNumber

export function GroupedTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = parseClasses(values.datos, parseNumber)
  const report = parsed.ok ? grouped(parsed.value) : null
  const ogive = useMemo<PlotSeries[]>(() => {
    if (!report) return []
    const points = [{ x: report.rows[0].lower, y: 0 }, ...report.rows.map((r) => ({ x: r.upper, y: r.cumulativeRelative }))]
    return [{ label: "Ojiva (frecuencia relativa acumulada)", points, className: "stroke-primary fill-primary" }]
  }, [report])
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Intervalos y frecuencias" value={values.datos} onChange={(v) => setValue("datos", v)} rows={8} error={parsed.ok ? null : parsed.error} hint="Una línea por intervalo [Lᵢ, Lᵢ₊₁): límite inferior, límite superior y frecuencia absoluta, en orden." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!report || !parsed.ok ? (
        <InvalidNotice>{parsed.ok ? "" : parsed.error}</InvalidNotice>
      ) : (
        <>
          <ResultCard label="Media con las marcas de clase" statement={<span className="font-mono text-sm">{`n = ${report.n} datos en ${report.rows.length} intervalos`}</span>} value={f(report.mean)} detail={`Mediana ${f(report.median)} · moda ${f(report.mode)}${report.modalClasses.length > 1 ? " (hay varias clases modales)" : ""} · desviación típica ${f(report.sd)}.`} />
          <StatGrid>
            <Stat label="Varianza" value={f(report.variance)} />
            <Stat label="Cuasivarianza" value={report.sampleVariance == null ? "—" : f(report.sampleVariance)} />
            <Stat label="Q₁" value={f(quantile(report.rows, 0.25))} />
            <Stat label="Q₃" value={f(quantile(report.rows, 0.75))} />
            <Stat label="Coef. de variación" value={report.coefficientOfVariation == null ? "—" : f(report.coefficientOfVariation)} />
          </StatGrid>
          <DataTable
            caption="Tabla de frecuencias"
            columns={["Intervalo", "Marca xᵢ", "nᵢ", "fᵢ", "Nᵢ", "Fᵢ", ...(report.equalWidths ? [] : ["Altura nᵢ/cᵢ"])]}
            rows={report.rows.map((r, i) => ({
              key: `${i}`,
              cells: [`[${f(r.lower)}, ${f(r.upper)})`, f(r.mark), String(r.count), f(r.relative), String(r.cumulative), f(r.cumulativeRelative), ...(report.equalWidths ? [] : [f(r.density)])],
              highlighted: report.modalClasses.includes(i),
            }))}
          />
          <PlotChart series={ogive} label="Ojiva: frecuencia relativa acumulada" window={{ x: undefined, y: [0, 1] }} />
        </>
      )}
    </ToolLayout>
  )
}
