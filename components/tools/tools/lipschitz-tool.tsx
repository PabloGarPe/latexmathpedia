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
import { formatNumber } from "@/lib/tools/format"
import { compileField, type CompiledField } from "@/lib/tools/numeric/expression"
import { lipschitzStudy, trajectory, type LipschitzKind } from "@/lib/tools/numeric/lipschitz"
import { parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { f: "sqrt(abs(y))", a: "0", b: "2", y0: "0" }
const DELTA = 1e-6

const VERDICTS: Record<LipschitzKind, { title: string; detail: string }> = {
  global: { title: "Lipschitziana en toda la franja", detail: "Cauchy-Lipschitz: hay una única solución definida en todo [a, b], para cualquier dato inicial" },
  local: { title: "Solo localmente lipschitziana", detail: "Hay solución única cerca del dato inicial, pero puede no llegar hasta b" },
  ninguna: { title: "No es localmente lipschitziana", detail: "El teorema no garantiza la unicidad donde la derivada no está acotada" },
}

export function LipschitzTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const field = useMemo(() => compileField(values.f), [values.f])
  const a = parseReal(values.a, "a")
  const b = parseReal(values.b, "b")
  const y0 = parseReal(values.y0, "y₀")
  const order = a.ok && b.ok && a.value >= b.value ? "b tiene que ser mayor que a." : null

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="y′ = f(x, y)" value={values.f} onChange={(v) => setValue("f", v)} error={field.ok ? null : field.error} hint="Prueba sqrt(abs(y)), y^2, sin(y) o x - y." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="a" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} />
            <NumberField label="b" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? order : b.error} />
          </div>
          <NumberField label="Dato inicial y(a)" value={values.y0} onChange={(v) => setValue("y0", v)} error={y0.ok ? null : y0.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {field.ok && a.ok && b.ok && !order && y0.ok ? <Results f={field.value} a={a.value} b={b.value} y0={y0.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ f, a, b, y0 }: { f: CompiledField; a: number; b: number; y0: number }) {
  const study = useMemo(() => lipschitzStudy(f, a, b), [f, a, b])
  const paths = useMemo(() => [y0, y0 + DELTA, y0 - DELTA].map((start) => trajectory(f, a, start, b)), [f, a, b, y0])
  const [main, above, below] = paths
  const verdict = VERDICTS[study.kind]
  const spread = Math.max(...[above, below].map((path) => Math.abs((path.points.at(-1)?.y ?? 0) - (main.points.at(-1)?.y ?? 0))))
  // Para que una explosión no aplaste el resto del dibujo.
  const limit = 10 * Math.max(1, Math.abs(y0))
  const visible = (path: typeof main) => path.points.filter((point, i) => Math.abs(point.y - y0) <= limit && (i % 4 === 0 || i === path.points.length - 1))

  return (
    <>
      <ResultCard statement={<MathBlock tex={`y'=${f.tex},\\qquad x\\in[a,b],\\ y\\in\\mathbb R`} />} label="Respecto de y" value={verdict.title} detail={verdict.detail} />
      {study.undefinedSomewhere && <p className="text-sm text-muted-foreground">f no está definida en parte de la franja: el estudio solo usa los puntos donde sí lo está.</p>}
      <DataTable
        caption="Mayor |∂f/∂y| encontrada en [a, b] × [−R, R] (estimación numérica)"
        columns={["R", "Constante L", "Se alcanza cerca de"]}
        rows={study.strips.map((strip) => ({
          key: strip.radius,
          cells: [formatNumber(strip.radius), strip.unbounded ? "no acotada" : formatNumber(strip.bound, 6), `x = ${formatNumber(strip.x, 4)}, y = ${formatNumber(Math.abs(strip.y) < 1e-9 ? 0 : strip.y, 4)}`],
        }))}
      />
      <PlotChart
        label="Soluciones numéricas desde y(a) = y₀ y desde y₀ ± 10⁻⁶"
        xLabel="x"
        series={[
          { label: "y(a) = y₀", ...SERIES_STYLES[0], points: visible(main) },
          { label: "y₀ + 10⁻⁶", ...SERIES_STYLES[1], points: visible(above) },
          { label: "y₀ − 10⁻⁶", ...SERIES_STYLES[2], points: visible(below) },
        ]}
      />
      <p className="text-sm text-muted-foreground">
        {paths.some((path) => path.blowUp != null)
          ? `La solución numérica se dispara cerca de x ≈ ${formatNumber(Math.min(...paths.flatMap((path) => (path.blowUp == null ? [] : [path.blowUp]))), 4)}, antes de llegar a b.`
          : spread > 1000 * DELTA
            ? `Un cambio de 10⁻⁶ en el dato inicial produce en x = b una diferencia de ${formatNumber(spread, 3)}.`
            : `Las tres soluciones llegan juntas a x = b (separación ${formatNumber(spread, 3)}).`}
      </p>
      <Steps title="El criterio">
        <MathBlock tex={"|f(x,y_1)-f(x,y_2)|\\le L\\,|y_1-y_2|"} />
        <p>Si f es derivable respecto de y, la menor constante válida en una franja es el supremo de |∂f/∂y|. Aquí se muestrea esa derivada en franjas cada vez más anchas: si la cota se estabiliza, es global; si crece con R, solo local; si es infinita cerca de algún punto, no hay condición local.</p>
      </Steps>
    </>
  )
}
