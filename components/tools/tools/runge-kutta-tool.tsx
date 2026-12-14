"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { PICKER_DEFAULTS, resolveTableau, TableauPicker, tableauTex } from "@/components/tools/tools/tableau-picker"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { kind, order, rowSums, satisfiesRowSum, solveRungeKutta, type Tableau, type TableauTex } from "@/lib/tools/numeric/butcher"
import { referenceNodes } from "@/lib/tools/numeric/euler-error"
import { compileTimeField, type CompiledField } from "@/lib/tools/numeric/expression"
import { parseIntegerIn, parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { ...PICKER_DEFAULTS, f: "y - t^2 + 1", t0: "0", fin: "2", y0: "0,5", n: "10" }
const MAX_STEPS = 500

export function RungeKuttaTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const table = useMemo(() => resolveTableau(values), [values])
  const field = useMemo(() => compileTimeField(values.f), [values.f])
  const t0 = parseReal(values.t0, "t₀")
  const end = parseReal(values.fin, "El extremo")
  const y0 = parseReal(values.y0, "η")
  const n = parseIntegerIn(values.n, "N", 1, MAX_STEPS)
  const range = t0.ok && end.ok && end.value <= t0.value ? "El extremo tiene que ser mayor que t₀." : null

  return (
    <ToolLayout
      inputs={
        <>
          <TableauPicker values={values} setValue={setValue} error={table.ok ? null : table.error} />
          <TextField label="y′ = f(t, y)" value={values.f} onChange={(v) => setValue("f", v)} error={field.ok ? null : field.error} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="t₀" value={values.t0} onChange={(v) => setValue("t0", v)} error={t0.ok ? null : t0.error} />
            <NumberField label="Hasta t =" value={values.fin} onChange={(v) => setValue("fin", v)} error={end.ok ? range : end.error} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="y(t₀) = η" value={values.y0} onChange={(v) => setValue("y0", v)} error={y0.ok ? null : y0.error} />
            <NumberField label="Pasos (N)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {table.ok && field.ok && t0.ok && end.ok && y0.ok && n.ok && !range ? (
        <Results tableau={table.value} tex={table.tex} field={field.value} t0={t0.value} end={end.value} y0={y0.value} n={n.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

type ResultsProps = { tableau: Tableau; tex: TableauTex; field: CompiledField; t0: number; end: number; y0: number; n: number }

function Results({ tableau, tex, field, t0, end, y0, n }: ResultsProps) {
  const problem = { f: field.value, t0, y0, end }
  const h = (end - t0) / n
  const run = solveRungeKutta(tableau, field, problem, n)
  if (!run) return <InvalidNotice>No se puede completar: Newton no resuelve las etapas o la solución se sale de rango. Prueba con un paso más pequeño.</InvalidNotice>
  const fine = solveRungeKutta(tableau, field, problem, 2 * n)
  const exact = referenceNodes(problem, n)
  const observed = fine && run.maxError > 1e-12 && fine.maxError > 1e-12 ? Math.log2(run.maxError / fine.maxError) : null
  const p = order(tableau)
  // Sin la suma de filas, resolver el sistema autónomo equivalente (z = (t, y)) da otra cosa.
  const autonomous = satisfiesRowSum(tableau) ? null : solveRungeKutta({ ...tableau, c: rowSums(tableau) }, field, problem, n)

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={tableauTex(tex)} />}
        label={`y(${formatNumber(end)}) con ${n} pasos`}
        value={formatNumber(run.end, 10)}
        detail={`Valor exacto ${formatNumber(exact[n], 10)} · error máximo ${formatNumber(run.maxError, 3)}`}
      />
      <StatGrid>
        <Stat label="Orden según la tabla" value={p === 4 ? "4 o más" : String(p)} />
        <Stat label="Orden observado (N y 2N)" value={observed == null ? "—" : formatNumber(observed, 3)} />
        <Stat label="Tipo" value={kind(tableau)} />
        {autonomous && <Stat label="Como sistema autónomo" value={formatNumber(autonomous.end, 8)} />}
      </StatGrid>
      <PlotChart
        label="Solución exacta y aproximación de Runge-Kutta"
        xLabel="t"
        series={[
          { label: "Exacta", ...SERIES_STYLES[0], points: run.points.map((point, i) => ({ x: point.x, y: exact[i] })) },
          { label: "Runge-Kutta", ...SERIES_STYLES[1], markers: true, points: run.points },
        ]}
      />
      <DataTable
        caption="Las etapas del primer paso: kᵢ = f(tᵢ, Yᵢ)"
        columns={["i", "tᵢ = t₀ + cᵢh", "Yᵢ", "kᵢ"]}
        rows={run.first.stages.map((stage, i) => ({ key: i, cells: [i + 1, formatNumber(stage.t, 8), formatNumber(stage.y, 8), formatNumber(stage.k, 8)] }))}
      />
      <DataTable
        caption="Todos los pasos"
        columns={["n", "tₙ", "yₙ", "y(tₙ)", "Error"]}
        rows={run.points.map((point, i) => ({
          key: i,
          cells: [i, formatNumber(point.x), formatNumber(point.y, 10), formatNumber(exact[i], 10), formatNumber(Math.abs(exact[i] - point.y), 3)],
        }))}
      />
      <Steps>
        <MathBlock tex={`k_i=f\\Big(t_n+c_ih,\\,y_n+h\\sum_ja_{ij}k_j\\Big),\\qquad y_{n+1}=y_n+h\\sum_ib_ik_i,\\qquad h=${texNumber(h)}`} />
        <MathBlock tex={`y_1=${texNumber(y0, 8)}+${texNumber(h)}\\,\\big(${tex.b.map((b, i) => `${b}\\cdot(${texNumber(run.first.stages[i].k, 6)})`).join("+")}\\big)=${texNumber(run.first.next, 10)}`} />
        {kind(tableau) !== "explícito" && <p>El método es implícito: en cada paso las etapas salen de un sistema de ecuaciones, resuelto con Newton.</p>}
      </Steps>
    </>
  )
}
