"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseFraction, toNumber } from "@/lib/tools/algebra/fraction"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { compileTimeField, type CompiledField } from "@/lib/tools/numeric/expression"
import { directionField, levelCurve, solutionThrough, type Window } from "@/lib/tools/numeric/isoclines"
import { parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { f: "t + y", tmin: "-3", tmax: "3", ymin: "-3", ymax: "3", niveles: "-2 -1 0 1 2", t0: "0", y0: "0" }
const MAX_LEVELS = 5

function parseLevels(text: string): { values: number[]; error: string | null } {
  const values: number[] = []
  for (const token of text.split(/[\s;]+/).filter(Boolean)) {
    const value = parseFraction(token)
    if (!value) return { values, error: `No entiendo «${token.slice(0, 12)}».` }
    if (!values.includes(toNumber(value))) values.push(toNumber(value))
  }
  return { values, error: values.length > MAX_LEVELS ? `Como mucho ${MAX_LEVELS} curvas.` : null }
}

export function IsoclinesTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const field = useMemo(() => compileTimeField(values.f), [values.f])
  const tmin = parseReal(values.tmin, "t mínimo")
  const tmax = parseReal(values.tmax, "t máximo")
  const ymin = parseReal(values.ymin, "y mínimo")
  const ymax = parseReal(values.ymax, "y máximo")
  const t0 = parseReal(values.t0, "t₀")
  const y0 = parseReal(values.y0, "y₀")
  const levels = parseLevels(values.niveles)
  const tOrder = tmin.ok && tmax.ok && tmin.value >= tmax.value ? "Tiene que ser mayor que t mínimo." : null
  const yOrder = ymin.ok && ymax.ok && ymin.value >= ymax.value ? "Tiene que ser mayor que y mínimo." : null

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="y′ = f(t, y)" value={values.f} onChange={(v) => setValue("f", v)} error={field.ok ? null : field.error} />
          <TextField label="Curvas de nivel c" value={values.niveles} onChange={(v) => setValue("niveles", v)} error={levels.error} hint={`Hasta ${MAX_LEVELS}, separadas por espacios. Ej.: 1/4 1 9/4 4.`} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="t mínimo" value={values.tmin} onChange={(v) => setValue("tmin", v)} error={tmin.ok ? null : tmin.error} />
            <NumberField label="t máximo" value={values.tmax} onChange={(v) => setValue("tmax", v)} error={tmax.ok ? tOrder : tmax.error} />
            <NumberField label="y mínimo" value={values.ymin} onChange={(v) => setValue("ymin", v)} error={ymin.ok ? null : ymin.error} />
            <NumberField label="y máximo" value={values.ymax} onChange={(v) => setValue("ymax", v)} error={ymax.ok ? yOrder : ymax.error} />
            <NumberField label="Solución por t₀" value={values.t0} onChange={(v) => setValue("t0", v)} error={t0.ok ? null : t0.error} />
            <NumberField label="y₀" value={values.y0} onChange={(v) => setValue("y0", v)} error={y0.ok ? null : y0.error} />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {field.ok && !levels.error && tmin.ok && tmax.ok && ymin.ok && ymax.ok && !tOrder && !yOrder && t0.ok && y0.ok ? (
        <Results f={field.value} levels={levels.values} tmin={tmin.value} tmax={tmax.value} ymin={ymin.value} ymax={ymax.value} t0={t0.value} y0={y0.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

type Props = { f: CompiledField; levels: number[]; tmin: number; tmax: number; ymin: number; ymax: number; t0: number; y0: number }

function Results({ f, levels, tmin, tmax, ymin, ymax, t0, y0 }: Props) {
  const view = useMemo<Window>(() => ({ t: [tmin, tmax], y: [ymin, ymax] }), [tmin, tmax, ymin, ymax])
  const arrows = useMemo(() => directionField(f.value, view), [f, view])
  const curves = levels.map((level) => ({ level, points: levelCurve(f.value, level, view) }))
  const solution = solutionThrough(f.value, t0, y0, view)
  const slope = f.value(t0, y0)

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`y'=${f.tex}`} />}
        label={`Pendiente de la solución que pasa por (${formatNumber(t0)}, ${formatNumber(y0)})`}
        value={Number.isFinite(slope) ? formatNumber(slope, 8) : "no definida"}
        detail="Es f(t₀, y₀): se conoce sin resolver la ecuación"
      />
      {/* Casi cuadrado, para que las circunferencias no salgan como elipses. */}
      <div className="mx-auto w-full max-w-[32rem]">
        <PlotChart
          height={460}
          label="Campo de direcciones, curvas de nivel de f y la solución que pasa por el punto elegido"
          xLabel="t"
          window={{ x: view.t, y: view.y }}
          series={[
            { label: "Campo (1, f)", className: "stroke-muted-foreground fill-muted-foreground", points: arrows },
            ...curves.map((curve, i) => ({ label: `f = ${formatNumber(curve.level, 4)}`, ...SERIES_STYLES[i + 1], points: curve.points })),
            { label: "Solución", ...SERIES_STYLES[0], points: solution },
          ]}
        />
      </div>
      <DataTable
        caption="Sobre cada curva de nivel f(t, y) = c las soluciones tienen pendiente c"
        columns={["Curva", "Pendiente c", "Ángulo con el eje t", "¿Se ve en el recuadro?"]}
        rows={curves.map((curve) => ({
          key: curve.level,
          cells: [`f(t, y) = ${formatNumber(curve.level, 4)}`, formatNumber(curve.level, 4), `${formatNumber((Math.atan(curve.level) * 180) / Math.PI, 4)}°`, curve.points.length ? "Sí" : "No"],
        }))}
      />
      <Steps title="Qué se dibuja">
        <MathBlock tex={"\\Gamma_c=\\{(t,y):\\ f(t,y)=c\\}"} />
        <p>Una solución y(t) tiene en cada punto el vector tangente (1, f(t, y)). Resolver la ecuación es encontrar las curvas tangentes al campo en todos sus puntos.</p>
        <MathBlock tex={`y'(${texNumber(t0)})=f(${texNumber(t0)},${texNumber(y0)})${Number.isFinite(slope) ? `=${texNumber(slope, 6)}` : ""}`} />
      </Steps>
    </>
  )
}
