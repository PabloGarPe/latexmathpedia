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
import { compileField, type CompiledField } from "@/lib/tools/numeric/expression"
import { solveOde } from "@/lib/tools/numeric/ode"
import { quadratureStep, referenceValue, solveWithRule, STEP_RULES, stepApproximant, type StepRule } from "@/lib/tools/numeric/quadrature-step"
import { parsePositive, parseReal } from "@/lib/tools/stats/inputs"

const OPTIONS = STEP_RULES.map(({ id, label }) => ({ value: id, label }))
const DEFAULTS = { f: "x - y", t0: "0", y0: "1", h: "0,8", regla: "izquierda" }
const STRIPS = 120

export function QuadratureMethodTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const rule: StepRule = STEP_RULES.find((item) => item.id === values.regla)?.id ?? "izquierda"
  const field = useMemo(() => compileField(values.f), [values.f])
  const t0 = parseReal(values.t0, "t₀")
  const y0 = parseReal(values.y0, "y₀")
  const h = parsePositive(values.h, "h")

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="y′ = f(x, y)" value={values.f} onChange={(v) => setValue("f", v)} error={field.ok ? null : field.error} hint="x es la variable independiente (la t de los apuntes)." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="t₀" value={values.t0} onChange={(v) => setValue("t0", v)} error={t0.ok ? null : t0.error} />
            <NumberField label="y(t₀)" value={values.y0} onChange={(v) => setValue("y0", v)} error={y0.ok ? null : y0.error} />
          </div>
          <NumberField label="Paso h" value={values.h} onChange={(v) => setValue("h", v)} error={h.ok ? null : h.error} />
          <SelectField label="Regla de cuadratura" value={rule} onChange={(v) => setValue("regla", v)} options={OPTIONS} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {field.ok && t0.ok && y0.ok && h.ok ? <Results f={field.value} t0={t0.value} y0={y0.value} h={h.value} rule={rule} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ f, t0, y0, h, rule }: { f: CompiledField; t0: number; y0: number; h: number; rule: StepRule }) {
  const item = STEP_RULES.find((entry) => entry.id === rule)!
  const next = quadratureStep(rule, f, t0, y0, h)
  const exact = referenceValue(f, t0, y0, t0 + h)
  if (next == null || exact == null) return <InvalidNotice>No se puede dar el paso: la solución se sale de rango o Newton no converge. Prueba con un h más pequeño.</InvalidNotice>

  // El integrando verdadero, f(s, y(s)), y lo que integra la regla.
  const solution = solveOde("rk4", f.value, t0, y0, t0 + h, STRIPS).points
  const integrand = solution.map((point) => ({ x: point.x, y: f.value(point.x, point.y) }))
  const approximant = stepApproximant(rule, f, t0, y0, next, h)
  const rects = Array.from({ length: STRIPS }, (_, i) => {
    const [x0, x1] = [t0 + (h * i) / STRIPS, t0 + (h * (i + 1)) / STRIPS]
    const value = approximant((x0 + x1) / 2)
    return { x0, x1, y0: Math.min(0, value), y1: Math.max(0, value) }
  })
  const heights = [...integrand.map((p) => p.y), approximant(t0), approximant(t0 + h), 0]
  const low = Math.min(...heights)
  const high = Math.max(...heights)
  const room = (high - low || 1) * 0.1

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`y(t_0+h)=y(t_0)+\\int_{t_0}^{t_0+h}f(s,y(s))\\,ds`} />}
        label={`${item.method}: y₁`}
        value={formatNumber(next, 10)}
        detail={`Valor exacto ${formatNumber(exact, 10)} · error ${formatNumber(Math.abs(next - exact), 3)}`}
      />
      <StatGrid>
        <Stat label="Integral exacta del paso" value={formatNumber(exact - y0, 8)} />
        <Stat label="Lo que aproxima la regla" value={formatNumber(next - y0, 8)} />
        <Stat label="Orden del método" value={String(item.order)} />
        <Stat label="Tipo" value={item.implicit ? "Implícito" : "Explícito"} />
      </StatGrid>
      <PlotChart
        label="Integrando f(s, y(s)) y área que toma la regla en el paso (zona sombreada)"
        window={{ x: [t0 - h * 0.05, t0 + h * 1.05], y: [low - room, high + room] }}
        rects={rects}
        series={[
          { label: "f(s, y(s))", ...SERIES_STYLES[0], points: integrand },
          { label: "Lo que integra la regla", ...SERIES_STYLES[1], points: [{ x: t0, y: approximant(t0) }, { x: t0 + h, y: approximant(t0 + h) }] },
        ]}
      />
      <DataTable
        caption="Las cuatro reglas: el paso y el orden observado al integrar [t₀, t₀ + h] con 8 y 16 pasos"
        columns={["Regla", "Método", "y₁", "Error del paso", "Orden observado"]}
        rows={STEP_RULES.map((entry) => {
          const value = quadratureStep(entry.id, f, t0, y0, h)
          const [coarse, fine] = [8, 16].map((steps) => {
            const end = solveWithRule(entry.id, f, t0, y0, t0 + h, steps)
            return end == null ? null : Math.abs(end - exact)
          })
          return {
            key: entry.id,
            highlighted: entry.id === rule,
            cells: [
              entry.label,
              entry.method,
              value == null ? "—" : formatNumber(value, 8),
              value == null ? "—" : formatNumber(Math.abs(value - exact), 3),
              coarse != null && fine != null && fine > 1e-12 ? formatNumber(Math.log2(coarse / fine), 3) : "—",
            ],
          }
        })}
      />
      <Steps>
        <MathBlock tex={`\\int_{t_n}^{t_{n+1}}f(s,y(s))\\,ds\\approx ${item.quadrature}`} />
        <MathBlock tex={item.tex} />
        <MathBlock tex={`t_0=${texNumber(t0)},\\ y_0=${texNumber(y0)},\\ h=${texNumber(h)}\\ \\Rightarrow\\ y_1=${texNumber(next, 10)}`} />
        {item.implicit && <p>Como y₁ aparece a los dos lados, en cada paso se resuelve una ecuación con el método de Newton.</p>}
      </Steps>
    </>
  )
}
