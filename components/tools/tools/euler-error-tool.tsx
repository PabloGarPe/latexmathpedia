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
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { eulerRun, localSum, maxError, orderTable } from "@/lib/tools/numeric/euler-error"
import { compileTimeField, type CompiledField } from "@/lib/tools/numeric/expression"
import { parseIntegerIn, parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { f: "1 + t^2", t0: "0", fin: "1", y0: "0", n: "10", delta: "0" }
const MAX_STEPS = 500

export function EulerErrorTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const field = useMemo(() => compileTimeField(values.f), [values.f])
  const t0 = parseReal(values.t0, "t₀")
  const end = parseReal(values.fin, "El extremo")
  const y0 = parseReal(values.y0, "η")
  const n = parseIntegerIn(values.n, "N", 1, MAX_STEPS)
  const delta = parseReal(values.delta, "δ")
  const order = t0.ok && end.ok && end.value <= t0.value ? "El extremo tiene que ser mayor que t₀." : null

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="y′ = f(t, y)" value={values.f} onChange={(v) => setValue("f", v)} error={field.ok ? null : field.error} hint="Ej.: 1 + t^2, sqrt(y), y - t^2 + 1." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="t₀" value={values.t0} onChange={(v) => setValue("t0", v)} error={t0.ok ? null : t0.error} />
            <NumberField label="Hasta t =" value={values.fin} onChange={(v) => setValue("fin", v)} error={end.ok ? order : end.error} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="y(t₀) = η" value={values.y0} onChange={(v) => setValue("y0", v)} error={y0.ok ? null : y0.error} />
            <NumberField label="Pasos (N)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          </div>
          <NumberField label="Perturbación δ en cada paso" value={values.delta} onChange={(v) => setValue("delta", v)} error={delta.ok ? null : delta.error} hint="0 para Euler exacto; prueba 0,001 para simular el redondeo." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {field.ok && t0.ok && end.ok && y0.ok && n.ok && delta.ok && !order ? (
        <Results field={field.value} t0={t0.value} end={end.value} y0={y0.value} n={n.value} delta={delta.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({ field, t0, end, y0, n, delta }: { field: CompiledField; t0: number; end: number; y0: number; n: number; delta: number }) {
  const problem = { f: field.value, t0, y0, end }
  const nodes = eulerRun(problem, n, delta)
  if (!nodes) return <InvalidNotice>La solución se sale de rango antes de llegar al final: acorta el intervalo o da más pasos.</InvalidNotice>
  const h = (end - t0) / n
  const table = orderTable(problem, n, 5, delta)
  const max = maxError(nodes)
  // La constante de Lipschitz se estima con |∂f/∂y| a lo largo de la solución.
  const lipschitz = Math.max(...nodes.map((node) => Math.abs(field.partials(node.t, node.exact).dy)))
  const bound = Math.exp(lipschitz * (end - t0)) * localSum(nodes)
  const order = table.at(-1)?.order

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`y'=${field.tex},\\quad y(${texNumber(t0)})=${texNumber(y0)},\\quad h=${texNumber(h)}`} />}
        label="Error global máximo, máx |y(tₙ) − yₙ|"
        value={formatNumber(max, 8)}
        detail={`y(${formatNumber(end)}): Euler da ${formatNumber(nodes[n].y, 8)} y el valor exacto es ${formatNumber(nodes[n].exact, 8)}`}
      />
      <StatGrid>
        <Stat label="Suma de errores locales" value={formatNumber(localSum(nodes), 6)} />
        <Stat label="Orden observado" value={order == null ? "—" : formatNumber(order, 3)} />
        <Stat label="L estimada" value={Number.isFinite(lipschitz) ? formatNumber(lipschitz, 4) : "—"} />
        <Stat label="Cota e^{LT}·Σ|ε|" value={delta === 0 && Number.isFinite(bound) ? formatNumber(bound, 4) : "—"} />
      </StatGrid>
      <PlotChart
        label="Solución exacta y aproximación de Euler"
        xLabel="t"
        series={[
          { label: "Exacta", ...SERIES_STYLES[0], points: nodes.map((node) => ({ x: node.t, y: node.exact })) },
          { label: "Euler", ...SERIES_STYLES[1], markers: true, points: nodes.map((node) => ({ x: node.t, y: node.y })) },
        ]}
      />
      <DataTable
        caption="Al dividir el paso por dos: E(h) es el error global máximo; en un método de orden 1, E(h)/h se estabiliza"
        columns={["N", "h", "E(h)", "E(h)/h", "Orden", "Σ|ε|"]}
        rows={table.map((row) => ({
          key: row.n,
          highlighted: row.n === n,
          cells: [row.n, formatNumber(row.h), formatNumber(row.max, 6), formatNumber(row.ratio, 5), row.order == null ? "—" : formatNumber(row.order, 3), formatNumber(row.localSum, 6)],
        }))}
      />
      <DataTable
        caption="Error global eₙ, error local ε del paso que sale de tₙ y su estimador h/2·(f(tₙ+h, yₙ+h·fₙ) − fₙ)"
        columns={["n", "tₙ", "yₙ", "y(tₙ)", "eₙ", "ε", "Estimador"]}
        rows={nodes.map((node, i) => ({
          key: i,
          cells: [
            i,
            formatNumber(node.t),
            formatNumber(node.y, 8),
            formatNumber(node.exact, 8),
            formatNumber(node.error, 3),
            node.local == null ? "" : formatNumber(node.local, 3),
            node.estimator == null ? "" : formatNumber(node.estimator, 3),
          ],
        }))}
      />
      <Steps>
        <MathBlock tex={`y_{n+1}=y_n+h\\,f(t_n,y_n),\\qquad e_n=y(t_n)-y_n`} />
        <MathBlock tex={`\\varepsilon(t_n,h;y)=y(t_n+h)-y(t_n)-h\\,f(t_n,y(t_n))\\approx\\frac{h^2}{2}y''(t_n)`} />
        <MathBlock tex={`\\max_n\\lVert e_n\\rVert\\le e^{LT}\\Big(\\lVert e_0\\rVert+\\sum_{n}\\lVert\\varepsilon(t_n,h;y)\\rVert\\Big),\\qquad T=${texNumber(end - t0)}`} />
        <p>La solución exacta se calcula con un Runge-Kutta 4 muy fino, y L se estima como el mayor |∂f/∂y| a lo largo de ella, así que la cota es orientativa.</p>
      </Steps>
    </>
  )
}
