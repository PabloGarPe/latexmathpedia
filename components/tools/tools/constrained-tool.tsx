"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { lagrange } from "@/lib/tools/analysis/constrained"
import { parseScalar } from "@/lib/tools/analysis/multivariable"
import { formatNumber } from "@/lib/tools/format"
import { parsePositive } from "@/lib/tools/stats/inputs"
import { VAR_OPTIONS, varsOf } from "./multivariable-parts"

const DEFAULTS = { n: "2", f: "x + y", g: "x^2 + y^2 - 1", r: "4" }

export function ConstrainedTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const vars = varsOf(values.n)
  const f = useMemo(() => parseScalar(values.f, vars), [values.f, values.n]) // eslint-disable-line react-hooks/exhaustive-deps
  const g = useMemo(() => parseScalar(values.g, vars), [values.g, values.n]) // eslint-disable-line react-hooks/exhaustive-deps
  const r = parsePositive(values.r, "El radio de búsqueda")
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Variables" value={values.n} onChange={(v) => setValue("n", v)} options={VAR_OPTIONS} />
          <TextField label="f (la función que se optimiza)" value={values.f} onChange={(v) => setValue("f", v)} error={f.ok ? null : f.error} hint="Con x, y, z, + − * / ^, sin, cos, exp, ln, sqrt y pi." />
          <TextField label="g (la restricción g = 0)" value={values.g} onChange={(v) => setValue("g", v)} error={g.ok ? null : g.error} hint="Escribe la restricción pasando todo a un lado: x² + y² = 1 es x^2 + y^2 - 1." />
          <NumberField label="Buscar en el cubo [−R, R]ⁿ" value={values.r} onChange={(v) => setValue("r", v)} error={r.ok ? null : r.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {f.ok && g.ok && r.ok ? <Results f={f.value} g={g.value} vars={vars} range={r.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ f, g, vars, range }: { f: Parameters<typeof lagrange>[0]; g: Parameters<typeof lagrange>[1]; vars: string[]; range: number }) {
  const points = useMemo(() => lagrange(f, g, vars, range), [f, g, vars, range])
  const show = (p: number[]) => `(${p.map((v) => formatNumber(v, 6)).join("; ")})`
  const min = points.filter((p) => p.kind === "mínimo condicionado").sort((a, b) => a.value - b.value)[0]
  const max = points.filter((p) => p.kind === "máximo condicionado").sort((a, b) => b.value - a.value)[0]
  return (
    <>
      <ResultCard
        label="Extremos condicionados (multiplicadores de Lagrange)"
        value={points.length === 0 ? "No se han encontrado puntos" : `${points.length} punto${points.length === 1 ? "" : "s"} crítico${points.length === 1 ? "" : "s"}`}
        detail={points.length === 0 ? "El sistema ∇f = λ∇g, g = 0 no tiene solución en el cubo de búsqueda." : `${min ? `Mínimo condicionado: ${formatNumber(min.value, 8)} en ${show(min.point)}. ` : ""}${max ? `Máximo condicionado: ${formatNumber(max.value, 8)} en ${show(max.point)}.` : ""}`}
      />
      {points.length > 0 && <DataTable caption="Soluciones de ∇f = λ∇g, g = 0" columns={["Punto", "λ", "f", "Tipo"]} rows={points.map((p, i) => ({ key: i, cells: [show(p.point), formatNumber(p.lambda, 6), formatNumber(p.value, 8), p.kind] }))} />}
      <Callout>Cada candidato se clasifica con la hessiana de la función de Lagrange L = f − λg restringida al espacio tangente a g = 0: definida positiva → mínimo, definida negativa → máximo. Si la restricción define un conjunto compacto, el máximo y el mínimo absolutos están entre estos puntos. Los puntos donde ∇g = 0 hay que estudiarlos aparte.</Callout>
    </>
  )
}
