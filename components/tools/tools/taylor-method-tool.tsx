"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { referenceNodes } from "@/lib/tools/numeric/euler-error"
import { compileTimeField, replaceVariables, tex, type CompiledField, type Node } from "@/lib/tools/numeric/expression"
import { increments, ONE_STEP, solveOneStep, totalDerivatives, type OneStepMethod } from "@/lib/tools/numeric/one-step"
import { parseIntegerIn, parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { f: "y - t^2 + 1", t0: "0", fin: "2", y0: "0,5", n: "10", metodo: "taylor2" }
const MAX_STEPS = 500

// El árbol usa x para la variable independiente; en pantalla es t.
const texInT = (node: Node) => tex(replaceVariables(node, (name) => ({ type: "var", name: name === "x" ? "t" : name })))

export function TaylorMethodTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const field = useMemo(() => compileTimeField(values.f), [values.f])
  const t0 = parseReal(values.t0, "t₀")
  const end = parseReal(values.fin, "El extremo")
  const y0 = parseReal(values.y0, "η")
  const n = parseIntegerIn(values.n, "N", 1, MAX_STEPS)
  const method: OneStepMethod = ONE_STEP.find((item) => item.id === values.metodo)?.id ?? "taylor2"
  const order = t0.ok && end.ok && end.value <= t0.value ? "El extremo tiene que ser mayor que t₀." : null

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="y′ = f(t, y)" value={values.f} onChange={(v) => setValue("f", v)} error={field.ok ? null : field.error} hint="Ej.: y - t^2 + 1, t + y, -y^2." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="t₀" value={values.t0} onChange={(v) => setValue("t0", v)} error={t0.ok ? null : t0.error} />
            <NumberField label="Hasta t =" value={values.fin} onChange={(v) => setValue("fin", v)} error={end.ok ? order : end.error} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="y(t₀) = η" value={values.y0} onChange={(v) => setValue("y0", v)} error={y0.ok ? null : y0.error} />
            <NumberField label="Pasos (N)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          </div>
          <SelectField label="Método (detalle)" value={method} onChange={(v) => setValue("metodo", v)} options={ONE_STEP.map(({ id, label }) => ({ value: id, label }))} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {field.ok && t0.ok && end.ok && y0.ok && n.ok && !order ? (
        <Results field={field.value} t0={t0.value} end={end.value} y0={y0.value} n={n.value} method={method} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({ field, t0, end, y0, n, method }: { field: CompiledField; t0: number; end: number; y0: number; n: number; method: OneStepMethod }) {
  const problem = { f: field.value, t0, y0, end }
  const h = (end - t0) / n
  const phi = increments(field)
  const derivatives = totalDerivatives(field.node, 3)
  const item = ONE_STEP.find((entry) => entry.id === method)!
  const runs = ONE_STEP.map((entry) => ({
    ...entry,
    coarse: solveOneStep(phi[entry.id], problem, n),
    fine: solveOneStep(phi[entry.id], problem, 2 * n),
  }))
  const chosen = runs.find((entry) => entry.id === method)!.coarse
  if (!chosen) return <InvalidNotice>La solución se sale de rango antes de llegar al final: acorta el intervalo o da más pasos.</InvalidNotice>
  const exact = referenceNodes(problem, n)

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`y'=${field.tex},\\quad y(${texNumber(t0)})=${texNumber(y0)},\\quad h=${texNumber(h)}`} />}
        label={`y(${formatNumber(end)}) con ${item.label}`}
        value={formatNumber(chosen.end, 8)}
        detail={`Valor exacto ${formatNumber(exact[n], 8)} · error máximo ${formatNumber(chosen.maxError, 3)}`}
      />
      <StatGrid>
        <Stat label="Orden teórico" value={String(item.order)} />
        <Stat label="Suma de errores locales" value={formatNumber(chosen.localSum, 4)} />
      </StatGrid>
      <DataTable
        caption="Los cinco métodos con N y 2N pasos; el orden observado es log₂ del cociente de errores"
        columns={["Método", `y(${formatNumber(end)})`, "Error máximo", "Σ|ε|", "Orden observado"]}
        rows={runs.map((entry) => {
          const [coarse, fine] = [entry.coarse, entry.fine]
          const measurable = coarse && fine && coarse.maxError > 1e-12 && fine.maxError > 1e-12
          return {
            key: entry.id,
            highlighted: entry.id === method,
            cells: [
              entry.label,
              coarse ? formatNumber(coarse.end, 8) : "—",
              coarse ? formatNumber(coarse.maxError, 3) : "—",
              coarse ? formatNumber(coarse.localSum, 3) : "—",
              measurable ? formatNumber(Math.log2(coarse.maxError / fine.maxError), 3) : "—",
            ],
          }
        })}
      />
      <PlotChart
        label={`Solución exacta y ${item.label}`}
        xLabel="t"
        series={[
          { label: "Exacta", ...SERIES_STYLES[0], points: chosen.points.map((point, i) => ({ x: point.x, y: exact[i] })) },
          { label: item.label, ...SERIES_STYLES[1], markers: true, points: chosen.points },
        ]}
      />
      <DataTable
        caption={`Pasos con ${item.label}`}
        columns={["n", "tₙ", "yₙ", "y(tₙ)", "Error"]}
        rows={chosen.points.map((point, i) => ({
          key: i,
          cells: [i, formatNumber(point.x), formatNumber(point.y, 8), formatNumber(exact[i], 8), formatNumber(Math.abs(exact[i] - point.y), 3)],
        }))}
      />
      <Steps>
        <MathBlock tex={`y_{n+1}=y_n+h\\,\\phi(t_n,y_n,h),\\qquad ${item.tex}`} />
        <MathBlock tex={`f^{(1)}=\\partial_tf+f\\,\\partial_yf=${texInT(derivatives[1])}`} />
        <MathBlock tex={`f^{(2)}=\\partial_tf^{(1)}+f\\,\\partial_yf^{(1)}=${texInT(derivatives[2])}`} />
        <p>Todos cumplen φ(t, y, 0) = f(t, y), así que son consistentes; como además φ es lipschitziana en y, son estables y convergen.</p>
      </Steps>
    </>
  )
}
