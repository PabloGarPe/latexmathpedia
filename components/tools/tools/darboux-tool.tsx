"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { darbouxSums, integrability, parseIntegrand, refinements, riemannSum, uniform, type Tag } from "@/lib/tools/analysis/darboux"
import { formatNumber } from "@/lib/tools/format"
import { parseIntegerIn, parseReal } from "@/lib/tools/stats/inputs"

const TAGS = [
  { value: "izquierda", label: "Extremo izquierdo" },
  { value: "centro", label: "Punto medio" },
  { value: "derecha", label: "Extremo derecho" },
] as const

const DEFAULTS = { f: "x^2", a: "0", b: "1", n: "4", etiqueta: "izquierda" }

export function DarbouxTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const f = useMemo(() => parseIntegrand(values.f), [values.f])
  const a = parseReal(values.a, "El extremo a")
  const b = parseReal(values.b, "El extremo b")
  const n = parseIntegerIn(values.n, "El número de subintervalos", 1, 200)
  const order = a.ok && b.ok && a.value >= b.value ? "Hace falta a < b." : null
  const tag = (TAGS.some((t) => t.value === values.etiqueta) ? values.etiqueta : "izquierda") as Tag
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="f(x)" value={values.f} onChange={(v) => setValue("f", v)} error={f.ok ? null : f.error} hint="Con x, + − * / ^, sin, cos, exp, ln, sqrt, abs, pi y e." />
          <NumberField label="Extremo a" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} />
          <NumberField label="Extremo b" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? order : b.error} />
          <NumberField label="Subintervalos de la partición uniforme" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          <SelectField label="Etiquetas de la suma de Riemann" value={tag} onChange={(v) => setValue("etiqueta", v)} options={TAGS} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {f.ok && a.ok && b.ok && n.ok && !order ? <Results f={f.value} a={a.value} b={b.value} n={n.value} tag={tag} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ f, a, b, n, tag }: { f: (x: number) => number; a: number; b: number; n: number; tag: Tag }) {
  const partition = useMemo(() => uniform(a, b, n), [a, b, n])
  const sums = useMemo(() => darbouxSums(f, partition), [f, partition])
  const ref = useMemo(() => refinements(f, a, b), [f, a, b])
  const integ = useMemo(() => integrability(f, a, b), [f, a, b])
  const riemann = riemannSum(f, partition, tag)
  return (
    <>
      <ResultCard label={`Sumas de Darboux de la partición uniforme con ${n} subintervalos`} value={`L = ${formatNumber(sums.lower, 8)} ≤ U = ${formatNumber(sums.upper, 8)}`} detail={integ.text} />
      <StatGrid>
        <Stat label="L(f, P) (suma inferior)" value={formatNumber(sums.lower, 8)} />
        <Stat label="U(f, P) (suma superior)" value={formatNumber(sums.upper, 8)} />
        <Stat label="U − L" value={formatNumber(sums.upper - sums.lower, 6)} />
        <Stat label={`Suma de Riemann (${tag})`} value={formatNumber(riemann, 8)} />
      </StatGrid>
      <DataTable caption="Al refinar la partición" columns={["Subintervalos", "L(f, P)", "U(f, P)", "U − L"]} rows={ref.map((r) => ({ key: r.n, cells: [String(r.n), formatNumber(r.lower, 8), formatNumber(r.upper, 8), formatNumber(r.gap, 6)], highlighted: r.n === n }))} />
      {n <= 12 && <DataTable caption="Subintervalos de la partición" columns={["Subintervalo", "mín f", "máx f", "Longitud"]} rows={sums.rows.map((r, i) => ({ key: i, cells: [`[${formatNumber(r.from, 5)}, ${formatNumber(r.to, 5)}]`, formatNumber(r.min, 6), formatNumber(r.max, 6), formatNumber(r.length, 6)] }))} />}
      <Callout>Una función acotada es integrable según Darboux si para todo ε hay una partición con U(f, P) − L(f, P) &lt; ε, y entonces la integral inferior y la superior coinciden. Mínimos y máximos se buscan en 400 puntos de cada subintervalo: son exactos para funciones monótonas y aproximados en el resto.</Callout>
    </>
  )
}
