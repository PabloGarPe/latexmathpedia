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
import { compileTimeField, type CompiledField } from "@/lib/tools/numeric/expression"
import { fixedPoint, implicitEuler } from "@/lib/tools/numeric/one-step"
import { parseIntegerIn, parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { f: "-2*y + t", t0: "0", fin: "2", y0: "1", n: "5" }
const MAX_STEPS = 200

export function ImplicitEulerTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const field = useMemo(() => compileTimeField(values.f), [values.f])
  const t0 = parseReal(values.t0, "t₀")
  const end = parseReal(values.fin, "El extremo")
  const y0 = parseReal(values.y0, "η")
  const n = parseIntegerIn(values.n, "N", 1, MAX_STEPS)
  const order = t0.ok && end.ok && end.value <= t0.value ? "El extremo tiene que ser mayor que t₀." : null

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="y′ = f(t, y)" value={values.f} onChange={(v) => setValue("f", v)} error={field.ok ? null : field.error} hint="Ej.: -2*y + t, -y, y^2." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="t₀" value={values.t0} onChange={(v) => setValue("t0", v)} error={t0.ok ? null : t0.error} />
            <NumberField label="Hasta t =" value={values.fin} onChange={(v) => setValue("fin", v)} error={end.ok ? order : end.error} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="y(t₀) = η" value={values.y0} onChange={(v) => setValue("y0", v)} error={y0.ok ? null : y0.error} />
            <NumberField label="Pasos (N)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {field.ok && t0.ok && end.ok && y0.ok && n.ok && !order ? <Results field={field.value} t0={t0.value} end={end.value} y0={y0.value} n={n.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ field, t0, end, y0, n }: { field: CompiledField; t0: number; end: number; y0: number; n: number }) {
  const h = (end - t0) / n
  const { nodes, finished } = implicitEuler(field, { f: field.value, t0, y0, end }, n)
  const last = nodes[nodes.length - 1]
  const first = fixedPoint(field.value, t0 + h, y0, h)
  const contraction = Math.max(...nodes.map((node) => node.contraction ?? 0))
  const diverges = nodes.some((node, i) => i > 0 && node.iterations == null) || !first.converged

  return (
    <>
      {!finished && (
        <p role="alert" className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
          En t = {formatNumber(last.t)} Newton no encuentra solución de z = yₙ + h·f(tₙ₊₁, z): el método puede no estar bien definido con este paso.
        </p>
      )}
      <ResultCard
        statement={<MathBlock tex={`y_{n+1}=y_n+h\\,f(t_{n+1},y_{n+1}),\\quad f=${field.tex},\\quad h=${texNumber(h)}`} />}
        label={`y(${formatNumber(last.t)}) con Euler implícito`}
        value={formatNumber(last.y, 8)}
        detail={Number.isFinite(last.exact) ? `Valor exacto ${formatNumber(last.exact, 8)} · Euler explícito da ${formatNumber(last.explicit, 8)}` : undefined}
      />
      <StatGrid>
        <Stat label="Máx. h·|∂f/∂y|" value={formatNumber(contraction, 4)} />
        <Stat label="¿Converge el punto fijo?" value={diverges ? "No siempre" : "Sí"} />
      </StatGrid>
      {diverges && (
        <p className="rounded-lg border bg-card p-3 text-sm">
          La iteración de punto fijo no converge con este paso, pero eso no impide el método: la condición h·L &lt; 1 es suficiente, no necesaria. Los valores de la tabla se han resuelto con Newton.
        </p>
      )}
      <PlotChart
        label="Euler implícito, Euler explícito y solución exacta"
        xLabel="t"
        series={[
          { label: "Exacta", ...SERIES_STYLES[0], points: nodes.map((node) => ({ x: node.t, y: node.exact })) },
          { label: "Implícito", ...SERIES_STYLES[1], markers: true, points: nodes.map((node) => ({ x: node.t, y: node.y })) },
          { label: "Explícito", ...SERIES_STYLES[2], markers: true, points: nodes.map((node) => ({ x: node.t, y: node.explicit })) },
        ]}
      />
      <DataTable
        caption={`Punto fijo del primer paso: z₍ₖ₊₁₎ = y₀ + h·f(t₁, z₍ₖ₎), ${first.converged ? "converge" : "no converge"}`}
        columns={["k", "zₖ", "|zₖ − zₖ₋₁|", "Razón"]}
        rows={first.iterates.map((z, k) => {
          const change = k > 0 ? Math.abs(z - first.iterates[k - 1]) : null
          const before = k > 1 ? Math.abs(first.iterates[k - 1] - first.iterates[k - 2]) : null
          return { key: k, cells: [k, formatNumber(z, 10), change == null ? "" : formatNumber(change, 3), change != null && before ? formatNumber(change / before, 4) : ""] }
        })}
      />
      <DataTable
        caption="Todos los pasos"
        columns={["n", "tₙ", "Implícito", "Iteraciones", "h·|∂f/∂y|", "Explícito", "Exacta"]}
        rows={nodes.map((node, i) => ({
          key: i,
          cells: [
            i,
            formatNumber(node.t),
            formatNumber(node.y, 8),
            i === 0 ? "" : (node.iterations ?? "Diverge"),
            node.contraction == null ? "" : formatNumber(node.contraction, 4),
            formatNumber(node.explicit, 8),
            formatNumber(node.exact, 8),
          ],
        }))}
      />
      <Steps>
        <MathBlock tex={`F_n(z)=y_n+h\\,f(t_{n+1},z),\\qquad \\lVert F_n(z_1)-F_n(z_2)\\rVert\\le hL\\,\\lVert z_1-z_2\\rVert`} />
        <p>Si h·L &lt; 1, Fₙ es contractiva y por el teorema del punto fijo de Banach y₁, y₂, … están bien definidos.</p>
      </Steps>
    </>
  )
}
