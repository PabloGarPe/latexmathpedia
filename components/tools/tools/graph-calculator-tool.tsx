"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { analyze, parseFunctions, sample } from "@/lib/tools/numeric/graph"
import { parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { f: "x^3 - 3*x\nsin(x)", x0: "-4", x1: "4", y0: "-4", y1: "4", d: "no" }
const MAX_FUNCTIONS = 4

export function GraphCalculatorTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const lines = values.f.split("\n").map((l) => l.trim()).filter(Boolean)
  const fns = useMemo(() => (lines.length === 0 || lines.length > MAX_FUNCTIONS ? null : parseFunctions(lines)), [values.f]) // eslint-disable-line react-hooks/exhaustive-deps
  const x0 = parseReal(values.x0, "x mín.")
  const x1 = parseReal(values.x1, "x máx.")
  const y0 = parseReal(values.y0, "y mín.")
  const y1 = parseReal(values.y1, "y máx.")
  const windowOk = x0.ok && x1.ok && y0.ok && y1.ok && x0.value < x1.value && y0.value < y1.value && x1.value - x0.value < 1e6
  const error = lines.length === 0 ? "Escribe al menos una función." : lines.length > MAX_FUNCTIONS ? `Como mucho ${MAX_FUNCTIONS} funciones.` : fns && !fns.ok ? fns.error : null
  const data = useMemo(() => {
    if (!fns || !fns.ok || !windowOk || !x0.ok || !x1.ok || !y0.ok || !y1.ok) return null
    const window = { x0: x0.value, x1: x1.value, y0: y0.value, y1: y1.value }
    return {
      window,
      special: analyze(fns.value, window),
      curves: fns.value.map((f) => sample(f, window.x0, window.x1)),
      derivatives: fns.value.map((f) => sample({ ...f, value: (x) => f.withDerivative(x).derivative }, window.x0, window.x1)),
    }
  }, [fns, windowOk, values.x0, values.x1, values.y0, values.y1]) // eslint-disable-line react-hooks/exhaustive-deps
  const showDerivative = values.d === "si"
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Funciones de x (una por línea)" value={values.f} onChange={(v) => setValue("f", v)} rows={4} error={error} hint="Por ejemplo x^2 - 2, sin(x), exp(-x^2) o 1/x. Puedes escribir «y = …»." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="x mín." value={values.x0} onChange={(v) => setValue("x0", v)} error={x0.ok ? null : x0.error} />
            <NumberField label="x máx." value={values.x1} onChange={(v) => setValue("x1", v)} error={x1.ok ? null : x1.error} />
            <NumberField label="y mín." value={values.y0} onChange={(v) => setValue("y0", v)} error={y0.ok ? null : y0.error} />
            <NumberField label="y máx." value={values.y1} onChange={(v) => setValue("y1", v)} error={y1.ok ? null : y1.error} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={showDerivative} onChange={(e) => setValue("d", e.target.checked ? "si" : "no")} /> Superponer la derivada
          </label>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {data && fns && fns.ok && !error ? (
        <>
          <ResultCard
            label="Puntos notables en la ventana"
            value={`${data.special.filter((s) => s.kind === "raíz").length} raíces · ${data.special.filter((s) => s.kind === "máximo" || s.kind === "mínimo").length} extremos · ${data.special.filter((s) => s.kind === "intersección").length} intersecciones`}
            detail="Se buscan por cambios de signo y se afinan por bisección; la derivada sale exacta (números duales)."
          />
          <PlotChart
            label="Gráfica de las funciones"
            window={{ x: [data.window.x0, data.window.x1], y: [data.window.y0, data.window.y1] }}
            series={[
              ...data.curves.map((points, i) => ({ label: `f${i + 1}(x)`, ...SERIES_STYLES[i], points })),
              ...(showDerivative ? data.derivatives.map((points, i) => ({ label: `f${i + 1}′(x)`, ...SERIES_STYLES[(i + 2) % SERIES_STYLES.length], dash: "1 3", points })) : []),
              ...(data.special.length ? [{ label: "Puntos notables", ...SERIES_STYLES[4], dots: true, points: data.special.map((s) => ({ x: s.x, y: s.y })) }] : []),
            ]}
          />
          <div className="space-y-1">
            {fns.value.map((f, i) => (
              <MathBlock key={i} tex={`f_{${i + 1}}(x)=${f.tex}`} />
            ))}
          </div>
          <DataTable caption="Puntos notables" columns={["Tipo", "Función", "x", "y"]} rows={data.special.map((s, i) => ({ key: i, cells: [s.kind, s.label, formatNumber(s.x, 7), formatNumber(s.y, 7)] }))} />
        </>
      ) : (
        <InvalidNotice />
      )}
      <Callout>Una raíz es un cambio de signo de f; un extremo, un cambio de signo de f′ (máximo si la curvatura es negativa); una intersección, un cambio de signo de f − g. Una función que toca el eje sin cruzarlo (como x²) puede no detectarse como raíz: el método necesita un cambio de signo.</Callout>
    </ToolLayout>
  )
}
