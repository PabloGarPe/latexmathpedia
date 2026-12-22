"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { NumberField, SelectField } from "@/components/tools/fields"
import { PlotChart, type PlotSeries } from "@/components/tools/plot-chart"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { parseIntegerIn, parsePositive, parseReal } from "@/lib/tools/stats/inputs"
import { base, orderCdf, orderMoments, orderPdf, type OrderFamily } from "@/lib/tools/stats/order-statistics"

const FAMILIES = [
  { value: "uniforme", label: "Uniforme U(a, b)" },
  { value: "exponencial", label: "Exponencial (tasa λ)" },
  { value: "normal", label: "Normal N(μ, σ)" },
] as const

const DEFAULTS = { familia: "uniforme", p1: "0", p2: "1", n: "5", k: "2", x: "0,3" }
const f = formatNumber

export function OrderStatisticsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const family = (FAMILIES.some((x) => x.value === values.familia) ? values.familia : "uniforme") as OrderFamily
  const p1 = family === "exponencial" ? parsePositive(values.p1, "λ") : parseReal(values.p1, family === "uniforme" ? "a" : "μ")
  const p2 = family === "uniforme" ? parseReal(values.p2, "b") : parsePositive(values.p2, "σ")
  const n = parseIntegerIn(values.n, "n", 1, 500)
  const k = parseIntegerIn(values.k, "k", 1, n.ok ? n.value : 500)
  const x = parseReal(values.x, "x")
  const ok = p1.ok && p2.ok && n.ok && k.ok && x.ok && (family !== "uniforme" || (p2.ok && p1.ok && p2.value > p1.value))
  const dist = ok ? base(family, p1.value, family === "exponencial" ? 0 : p2.value) : null
  const moments = useMemo(() => (dist && n.ok && k.ok ? orderMoments(n.value, k.value, dist.quantile) : null), [family, values.p1, values.p2, values.n, values.k]) // eslint-disable-line react-hooks/exhaustive-deps
  const series = useMemo<PlotSeries[]>(() => {
    if (!dist || !n.ok || !k.ok) return []
    const lo = dist.quantile(0.0005)
    const hi = dist.quantile(0.9995)
    const mk = (kk: number) => Array.from({ length: 201 }, (_, i) => {
      const xx = lo + ((hi - lo) * i) / 200
      return { x: xx, y: orderPdf(n.value, kk, dist.cdf(xx), dist.pdf(xx)) }
    })
    return [
      { label: `Densidad de X₍${k.value}₎`, points: mk(k.value), className: "stroke-primary fill-primary" },
      ...(k.value !== 1 ? [{ label: "Mínimo X₍₁₎", points: mk(1), className: "stroke-foreground fill-foreground", dash: "6 4" }] : []),
      ...(k.value !== n.value ? [{ label: `Máximo X₍${n.value}₎`, points: mk(n.value), className: "stroke-emerald-600 fill-emerald-600", dash: "2 3" }] : []),
    ]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [family, values.p1, values.p2, values.n, values.k])
  const lo = family === "uniforme" ? "a" : "μ"
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Distribución de la muestra" value={family} onChange={(v) => setValue("familia", v)} options={FAMILIES} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label={family === "uniforme" ? "Mínimo a" : family === "exponencial" ? "Tasa λ" : "Media μ"} value={values.p1} onChange={(v) => setValue("p1", v)} error={p1.ok ? null : p1.error} />
            {family !== "exponencial" && <NumberField label={family === "uniforme" ? "Máximo b" : "Desviación σ"} value={values.p2} onChange={(v) => setValue("p2", v)} error={p2.ok ? (family === "uniforme" && p1.ok && p2.value <= p1.value ? "b tiene que ser mayor que a." : null) : p2.error} />}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Tamaño de la muestra n" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
            <NumberField label="Posición k (1 = mínimo)" value={values.k} onChange={(v) => setValue("k", v)} error={k.ok ? null : k.error} />
          </div>
          <NumberField label="Valor x" value={values.x} onChange={(v) => setValue("x", v)} error={x.ok ? null : x.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!ok || !dist || !n.ok || !k.ok || !x.ok || !moments ? (
        <InvalidNotice>{[p1, p2, n, k, x].find((r) => !r.ok && "error" in r)?.error ?? "Revisa los parámetros."}</InvalidNotice>
      ) : (
        <>
          <ResultCard
            label={`P(X₍${k.value}₎ ≤ x)`}
            statement={<span className="font-mono text-sm">{`F(${f(x.value)}) = ${f(dist.cdf(x.value))}`}</span>}
            value={f(orderCdf(n.value, k.value, dist.cdf(x.value)))}
            detail={`Es la probabilidad de que al menos ${k.value} de las ${n.value} observaciones sean ≤ ${f(x.value)}.`}
          />
          <DataTable
            caption={`Estadígrafos de orden de una muestra de tamaño ${n.value}`}
            columns={["Dato", "Valor"]}
            rows={[
              { key: "m", cells: [`E[X₍${k.value}₎]`, f(moments.mean)] },
              { key: "v", cells: [`Var(X₍${k.value}₎)`, f(moments.variance)] },
              { key: "s", cells: ["Desviación típica", f(Math.sqrt(Math.max(0, moments.variance)))] },
              { key: "min", cells: ["P(mínimo > x) = (1 − F(x))ⁿ", f((1 - dist.cdf(x.value)) ** n.value)] },
              { key: "max", cells: ["P(máximo ≤ x) = F(x)ⁿ", f(dist.cdf(x.value) ** n.value)] },
            ]}
          />
          <PlotChart series={series} label="Densidades de los estadígrafos de orden" xLabel={lo === "a" ? "x" : "x"} />
        </>
      )}
    </ToolLayout>
  )
}
