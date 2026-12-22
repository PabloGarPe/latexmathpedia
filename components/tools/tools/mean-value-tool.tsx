"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { FunctionChart } from "@/components/tools/function-chart"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolFigure } from "@/components/tools/tool-figure"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { cauchy, inverseDerivative, lagrange, parseFn, value, type Fn } from "@/lib/tools/analysis/mean-value"
import { formatNumber } from "@/lib/tools/format"
import { parseReal } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "lagrange", label: "Rolle y valor medio de Lagrange" },
  { value: "cauchy", label: "Valor medio de Cauchy (dos funciones)" },
  { value: "inversa", label: "Derivada de la función inversa" },
] as const

const DEFAULTS = { modo: "lagrange", f: "x^3 - x", g: "x^2", a: "-1", b: "1", x0: "1" }

export function MeanValueTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = (MODES.some((m) => m.value === values.modo) ? values.modo : "lagrange") as (typeof MODES)[number]["value"]
  const f = useMemo(() => parseFn(values.f), [values.f])
  const g = useMemo(() => parseFn(values.g), [values.g])
  const a = parseReal(values.a, "El extremo a")
  const b = parseReal(values.b, "El extremo b")
  const x0 = parseReal(values.x0, "El punto x₀")
  const interval = mode !== "inversa"
  const order = a.ok && b.ok && a.value >= b.value ? "Hace falta a < b." : null
  const ready = f.ok && (mode !== "cauchy" || g.ok) && (interval ? a.ok && b.ok && !order : x0.ok)
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué calcular" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          <TextField label="f(x)" value={values.f} onChange={(v) => setValue("f", v)} error={f.ok ? null : f.error} hint="Con x, + − * / ^, sin, cos, exp, ln, sqrt, abs, pi y e." />
          {mode === "cauchy" && <TextField label="g(x)" value={values.g} onChange={(v) => setValue("g", v)} error={g.ok ? null : g.error} />}
          {interval ? (
            <>
              <NumberField label="Extremo a" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? null : a.error} />
              <NumberField label="Extremo b" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? order : b.error} />
            </>
          ) : (
            <NumberField label="Punto x₀" value={values.x0} onChange={(v) => setValue("x0", v)} error={x0.ok ? null : x0.error} />
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ready && f.ok ? (
        mode === "lagrange" ? (
          <LagrangeResults fn={f.value} a={(a as { value: number }).value} b={(b as { value: number }).value} />
        ) : mode === "cauchy" && g.ok ? (
          <CauchyResults f={f.value} g={g.value} a={(a as { value: number }).value} b={(b as { value: number }).value} />
        ) : (
          <InverseResults fn={f.value} x0={(x0 as { value: number }).value} />
        )
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Hypotheses({ h }: { h: ReturnType<typeof lagrange>["hypotheses"] }) {
  return (
    <DataTable
      caption="Hipótesis del teorema"
      columns={["Hipótesis", "¿Se cumple?", "Detalle"]}
      rows={[
        { key: "c", cells: ["f continua en [a, b]", h.continuous ? "Sí" : "No", h.continuousDetail] },
        { key: "d", cells: ["f derivable en (a, b)", h.differentiable ? "Sí" : "No", h.differentiableDetail] },
      ]}
    />
  )
}

function LagrangeResults({ fn, a, b }: { fn: Fn; a: number; b: number }) {
  const r = useMemo(() => lagrange(fn, a, b), [fn, a, b])
  const ok = r.hypotheses.continuous && r.hypotheses.differentiable
  const pts = r.points.map((c) => ({ x: c, y: value(fn.node, c), highlight: true }))
  const left = Math.min(a, b)
  return (
    <>
      <ResultCard
        label={r.rolle ? "Teorema de Rolle (f(a) = f(b))" : "Teorema del valor medio"}
        value={!ok ? "No se puede aplicar" : r.points.length === 0 ? "Sin puntos c encontrados" : `c = ${r.points.map((c) => formatNumber(c, 8)).join(", ")}`}
        detail={`Pendiente de la cuerda (f(b) − f(a))/(b − a) = ${formatNumber(r.slope, 8)}. ${ok ? `Se busca c ∈ (a, b) con f′(c) = ${r.rolle ? "0" : "esa pendiente"}.` : "Alguna hipótesis falla: el teorema no garantiza ningún punto, aunque puede haberlos."}`}
      />
      <Hypotheses h={r.hypotheses} />
      {ok && r.points.length === 0 && <Callout>Las hipótesis se cumplen, así que debería existir algún c: puede quedar entre dos puntos de la malla (un punto donde f′ toca la pendiente sin cruzarla).</Callout>}
      <ToolFigure caption="La cuerda de (a, f(a)) a (b, f(b)) y los puntos c, donde la tangente es paralela a ella.">
        {() => <FunctionChart fn={(x) => value(fn.node, x)} domain={[left - (b - a) * 0.05, b + (b - a) * 0.05]} points={pts} secondary={(x) => value(fn.node, a) + r.slope * (x - a)} label="Función, cuerda y puntos del teorema del valor medio" />}
      </ToolFigure>
    </>
  )
}

function CauchyResults({ f, g, a, b }: { f: Fn; g: Fn; a: number; b: number }) {
  const r = useMemo(() => cauchy(f, g, a, b), [f, g, a, b])
  const hf = useMemo(() => lagrange(f, a, b).hypotheses, [f, a, b])
  const hg = useMemo(() => lagrange(g, a, b).hypotheses, [g, a, b])
  const ok = hf.continuous && hf.differentiable && hg.continuous && hg.differentiable
  return (
    <>
      <ResultCard
        label="Teorema del valor medio de Cauchy"
        value={!ok ? "No se puede aplicar" : r.points.length === 0 ? "Sin puntos c encontrados" : `c = ${r.points.map((c) => formatNumber(c, 8)).join(", ")}`}
        detail={`(f(b) − f(a))·g′(c) = (g(b) − g(a))·f′(c), con f(b) − f(a) = ${formatNumber(r.df, 8)} y g(b) − g(a) = ${formatNumber(r.dg, 8)}.`}
      />
      <DataTable
        caption="Hipótesis"
        columns={["Hipótesis", "¿Se cumple?"]}
        rows={[
          { key: "fc", cells: ["f continua en [a, b] y derivable en (a, b)", hf.continuous && hf.differentiable ? "Sí" : "No"] },
          { key: "gc", cells: ["g continua en [a, b] y derivable en (a, b)", hg.continuous && hg.differentiable ? "Sí" : "No"] },
        ]}
      />
      <Callout>{r.gDerivativeZero ? "g′ se anula en algún punto de (a, b): no se puede dividir y escribir f′(c)/g′(c) = (f(b) − f(a))/(g(b) − g(a)), pero la forma sin dividir sigue valiendo." : "g′ no se anula en (a, b), así que el resultado se puede escribir como f′(c)/g′(c) = (f(b) − f(a))/(g(b) − g(a))."}</Callout>
    </>
  )
}

function InverseResults({ fn, x0 }: { fn: Fn; x0: number }) {
  const r = inverseDerivative(fn, x0)
  return (
    <>
      <ResultCard
        label={`(f⁻¹)′(${formatNumber(r.y0, 8)})`}
        value={r.invertible ? formatNumber(r.inverseSlope!, 10) : "No se puede aplicar"}
        detail={r.invertible ? `Como f′(x₀) = ${formatNumber(r.slope, 8)} ≠ 0, f es invertible cerca de x₀ y (f⁻¹)′(f(x₀)) = 1/f′(x₀).` : "Si f′(x₀) = 0 (o no existe), el teorema de la función inversa no da una inversa derivable: la tangente de f⁻¹ sería vertical."}
      />
      <DataTable caption="Datos" columns={["Dato", "Valor"]} rows={[{ key: "x", cells: ["x₀", formatNumber(x0, 8)] }, { key: "y", cells: ["y₀ = f(x₀)", formatNumber(r.y0, 8)] }, { key: "d", cells: ["f′(x₀)", formatNumber(r.slope, 8)] }]} />
    </>
  )
}
