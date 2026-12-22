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
import { formatNumber } from "@/lib/tools/format"
import { bisectionIterationsNeeded, fixedPointContraction, METHOD_EFFICIENCY, newtonGlobal, newtonStartSet, parseFunction, regulaFalsi, type Theorem } from "@/lib/tools/numeric/root-conditions"
import { parsePositive, parseReal } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "newton", label: "Newton: convergencia global (teorema 3.9)" },
  { value: "regula", label: "Regula falsi: condiciones de Fourier" },
  { value: "punto-fijo", label: "Punto fijo: contracción en [a, b]" },
  { value: "eficiencia", label: "Índice de eficiencia de los métodos" },
] as const

const DEFAULTS = { modo: "newton", f: "x^2 - 2", g: "cos(x)", a: "1", b: "2", x0: "0,5", tol: "0,000001" }

export function RootConditionsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = (MODES.some((m) => m.value === values.modo) ? values.modo : "newton") as (typeof MODES)[number]["value"]
  const fixed = mode === "punto-fijo"
  const pack = useMemo(() => parseFunction(fixed ? values.g : values.f), [fixed, values.f, values.g])
  const a = parseReal(values.a, "El extremo a")
  const b = parseReal(values.b, "El extremo b")
  const x0 = parseReal(values.x0, "El punto inicial")
  const tol = parsePositive(values.tol, "La tolerancia")
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué comprobar" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode !== "eficiencia" && (
            <>
              {fixed ? (
                <TextField label="φ(x) (con x = φ(x))" value={values.g} onChange={(v) => setValue("g", v)} error={pack.ok ? null : pack.error} />
              ) : (
                <TextField label="f(x)" value={values.f} onChange={(v) => setValue("f", v)} error={pack.ok ? null : pack.error} hint="Con sin, cos, exp, ln, sqrt, ^ y pi. La derivada se calcula sola." />
              )}
              <NumberField label="Extremo a" value={values.a} onChange={(v) => setValue("a", v)} />
              <NumberField label="Extremo b" value={values.b} onChange={(v) => setValue("b", v)} />
              {fixed && (
                <>
                  <NumberField label="Punto inicial x₀ (opcional)" value={values.x0} onChange={(v) => setValue("x0", v)} />
                  <NumberField label="Tolerancia" value={values.tol} onChange={(v) => setValue("tol", v)} />
                </>
              )}
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "eficiencia" ? (
        <Efficiency />
      ) : !pack.ok ? (
        <InvalidNotice>{pack.error}</InvalidNotice>
      ) : !a.ok ? (
        <InvalidNotice>{a.error}</InvalidNotice>
      ) : !b.ok ? (
        <InvalidNotice>{b.error}</InvalidNotice>
      ) : a.value >= b.value ? (
        <InvalidNotice>El intervalo necesita a menor que b.</InvalidNotice>
      ) : mode === "newton" ? (
        <TheoremView
          theorem={newtonGlobal(pack.value, a.value, b.value)}
          extra={(() => {
            const set = newtonStartSet(pack.value, a.value, b.value)
            return `Puntos de partida con f(x₁)·f″(x₁) > 0: ${Math.round((100 * set.good) / set.total)} % del intervalo (el extremo a ${set.ends.a ? "sirve" : "no sirve"} y el b ${set.ends.b ? "sirve" : "no sirve"}).`
          })()}
        />
      ) : mode === "regula" ? (
        <TheoremView theorem={regulaFalsi(pack.value, a.value, b.value)} />
      ) : (
        <TheoremView
          theorem={fixedPointContraction(pack.value, a.value, b.value, x0.ok ? x0.value : null, tol.ok ? tol.value : 1e-6).theorem}
          extra={`Para comparar, la bisección en [a, b] necesita ${bisectionIterationsNeeded(a.value, b.value, tol.ok ? tol.value : 1e-6)} iteraciones para error < ${formatNumber(tol.ok ? tol.value : 1e-6)}.`}
        />
      )}
    </ToolLayout>
  )
}

function TheoremView({ theorem, extra }: { theorem: Theorem; extra?: string }) {
  return (
    <>
      <ResultCard label={theorem.title} value={theorem.conclusion === "cumple" ? "Se cumplen las hipótesis" : "No se cumplen las hipótesis"} detail={theorem.text} />
      <DataTable caption="Hipótesis, una a una" columns={["Hipótesis", "¿Se cumple?", "Lo que se ve"]} rows={theorem.checks.map((c, i) => ({ key: String(i), cells: [c.name, c.ok ? "Sí" : "No", c.detail] }))} />
      {extra && <Callout>{extra}</Callout>}
      <Callout>Los signos y máximos se miran en 400 puntos del intervalo: un «sí» significa que no se ha visto fallar, no es una demostración.</Callout>
    </>
  )
}

function Efficiency() {
  return (
    <>
      <ResultCard label="Índice de eficiencia p^(1/m)" value="Secante ≈ 1,618 > Newton ≈ 1,414 > punto fijo = 1" detail="p es el orden de convergencia y m las evaluaciones de f (o f′) por iteración." />
      <DataTable
        caption="Orden, trabajo por iteración e índice"
        columns={["Método", "Orden p", "Evaluaciones m", "Índice"]}
        rows={METHOD_EFFICIENCY.map((m) => ({ key: m.method, cells: [m.method, m.orderText, String(m.work), formatNumber(m.index)] }))}
      />
    </>
  )
}
