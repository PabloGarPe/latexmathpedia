"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { parseNumber } from "@/lib/tools/parse-number"
import { jointReport, parseJoint, sumDistribution } from "@/lib/tools/stats/probability"

const DEFAULTS = { tabla: "0 1 2\n0 0.10 0.10 0.10\n1 0.20 0.30 0.20" }

export function JointTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = parseJoint(values.tabla, parseNumber)
  const report = parsed.ok ? jointReport(parsed.value) : null
  const f = formatNumber
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Tabla de P(X = x, Y = y)"
            value={values.tabla}
            onChange={(v) => setValue("tabla", v)}
            rows={6}
            error={parsed.ok ? null : parsed.error}
            hint="La primera fila son los valores de Y (sin nada delante de la primera). Cada fila siguiente: el valor de X y sus probabilidades."
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!parsed.ok || !report ? (
        <InvalidNotice>{parsed.ok ? "" : parsed.error}</InvalidNotice>
      ) : (
        <>
          <ResultCard label="¿X e Y son independientes?" value={report.independent ? "Sí" : "No"} detail={report.independent ? "P(x, y) = P(x)·P(y) en todas las casillas." : `Se incumple en alguna casilla: la mayor diferencia |P(x,y) − P(x)P(y)| es ${f(report.maxGap)}.`} />
          {Math.abs(report.total - 1) > 1e-9 && <Callout tone="warning">Las probabilidades suman {f(report.total)}, no 1: no es una distribución conjunta.</Callout>}
          <StatGrid>
            <Stat label="E[X]" value={f(report.meanX)} />
            <Stat label="E[Y]" value={f(report.meanY)} />
            <Stat label="Var(X)" value={f(report.varX)} />
            <Stat label="Var(Y)" value={f(report.varY)} />
            <Stat label="Cov(X, Y)" value={f(report.covariance)} />
            <Stat label="ρ(X, Y)" value={report.correlation == null ? "—" : f(report.correlation)} />
          </StatGrid>
          <DataTable caption="Marginal de X" columns={["x", "P(X = x)", "E[Y | X = x]"]} rows={parsed.value.xs.map((x, i) => ({ key: `x${i}`, cells: [f(x), f(report.marginalX[i]), report.regressionYonX[i] == null ? "—" : f(report.regressionYonX[i]!)] }))} />
          <DataTable caption="Marginal de Y" columns={["y", "P(Y = y)"]} rows={parsed.value.ys.map((y, j) => ({ key: `y${j}`, cells: [f(y), f(report.marginalY[j])] }))} />
          <DataTable
            caption="Condicionada P(Y = y | X = x)"
            columns={["x \\ y", ...parsed.value.ys.map((y) => `Y = ${f(y)}`)]}
            rows={parsed.value.xs.map((x, i) => ({ key: `c${i}`, cells: [`X = ${f(x)}`, ...parsed.value.ys.map((_, j) => (report.conditionalYgivenX[i] ? f(report.conditionalYgivenX[i]![j]) : "—"))] }))}
          />
          <DataTable caption="Distribución de X + Y" columns={["Valor", "Probabilidad"]} rows={sumDistribution(parsed.value).map((s, i) => ({ key: `s${i}`, cells: [f(s.value), f(s.probability)] }))} />
        </>
      )}
    </ToolLayout>
  )
}
