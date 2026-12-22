"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { det, direct, fundamental, lagrange, parseMatrixFn, parseVectorFn, traceIntegral, type Fn } from "@/lib/tools/ode/linear-systems"
import { parseNumberList } from "@/lib/tools/parse-number"
import { parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { a: "0 ; 1\n-1 ; -0,2", b: "cos(2t) ; 0", x0: "1 0", t0: "0", t1: "6" }

export function LinearOdeSystemTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const A = useMemo(() => parseMatrixFn(values.a), [values.a])
  const n = A.ok ? A.value.length : 0
  const b = useMemo(() => (A.ok ? parseVectorFn(values.b, n) : null), [values.b, A.ok, n])
  const x0 = useMemo(() => parseNumberList(values.x0), [values.x0])
  const t0 = parseReal(values.t0, "t₀")
  const t1 = parseReal(values.t1, "t₁")
  const x0Error = x0.invalid ? `«${x0.invalid}» no es un número.` : A.ok && x0.values.length !== n ? `Escribe ${n} valores.` : null
  const tError = t0.ok && t1.ok && (t1.value === t0.value || Math.abs(t1.value - t0.value) > 200) ? "t₁ debe ser distinto de t₀ y estar a menos de 200." : null
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Matriz A(t)" value={values.a} onChange={(v) => setValue("a", v)} rows={3} error={A.ok ? null : A.error} hint="Una fila por línea y entradas separadas por «;». Pueden depender de t (t, sin(t), e^t…). De 1 a 3." />
          <TextField label="Término independiente b(t)" value={values.b} onChange={(v) => setValue("b", v)} error={b && !b.ok ? b.error : null} hint="Componentes separadas por «;». Vacío = sistema homogéneo." />
          <TextField label="Condición inicial x(t₀)" value={values.x0} onChange={(v) => setValue("x0", v)} error={x0Error} hint="Números separados por espacios." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="t₀" value={values.t0} onChange={(v) => setValue("t0", v)} error={t0.ok ? null : t0.error} />
            <NumberField label="t₁" value={values.t1} onChange={(v) => setValue("t1", v)} error={t1.ok ? tError : t1.error} />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {A.ok && b && b.ok && !x0Error && t0.ok && t1.ok && !tError ? <Results A={A.value} b={b.value} x0={x0.values} t0={t0.value} t1={t1.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ A, b, x0, t0, t1 }: { A: Fn[][]; b: Fn[]; x0: number[]; t0: number; t1: number }) {
  const data = useMemo(() => {
    const run = fundamental(A, t0, t1, 800)
    const li = traceIntegral(A, run)
    const viaLagrange = lagrange(run, b, x0)
    const viaDirect = direct(A, b, x0, run)
    return { run, li, viaLagrange, viaDirect }
  }, [A, b, x0, t0, t1])
  const { run, li, viaLagrange, viaDirect } = data
  const idx = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => Math.round((k / 10) * 800))
  const worstLiouville = Math.max(...idx.map((k) => Math.abs(det(run.phi[k]) / Math.exp(li[k]) - 1)))
  const worstLagrange = Math.max(...idx.flatMap((k) => viaLagrange[k].map((v, i) => Math.abs(v - viaDirect[k][i]) / (1 + Math.abs(v)))))
  const f = (x: number) => formatNumber(x, 6)
  const dim = A.length
  return (
    <>
      <ResultCard label="Fórmula de Liouville" value={`det Φ(t₁) = ${f(det(run.phi[800]))}`} detail={`exp ∫ tr A = ${f(Math.exp(li[800]))}: coinciden con error relativo ${worstLiouville.toExponential(1)}. Es una comprobación numérica con RK4, no una demostración.`} />
      <DataTable caption="Wronskiano: det Φ(t) frente a exp ∫ tr A" columns={["t", "det Φ(t)", "exp ∫ tr A"]} rows={idx.map((k) => ({ key: k, cells: [f(run.t[k]), f(det(run.phi[k])), f(Math.exp(li[k]))] }))} />
      <PlotChart label="Solución x(t) por la fórmula de Lagrange" xLabel="t" series={Array.from({ length: dim }, (_, i) => ({ label: `x${i + 1}`, ...SERIES_STYLES[i % SERIES_STYLES.length], points: run.t.map((t, k) => ({ x: t, y: viaLagrange[k][i] })).filter((_, k) => k % 4 === 0) }))} />
      <DataTable caption={`Lagrange frente a integración directa (diferencia relativa máxima ${worstLagrange.toExponential(1)})`} columns={["t", ...Array.from({ length: dim }, (_, i) => `x${i + 1} (Lagrange)`), ...Array.from({ length: dim }, (_, i) => `x${i + 1} (directa)`)]} rows={idx.map((k) => ({ key: k, cells: [f(run.t[k]), ...viaLagrange[k].map(f), ...viaDirect[k].map(f)] }))} />
      <Callout>{"Φ es la matriz fundamental con Φ(t₀) = I. Liouville: det Φ(t) = det Φ(t₀)·exp ∫ tr A, así que Φ es siempre invertible. Lagrange (variación de constantes): x(t) = Φ(t)[x₀ + ∫ Φ(s)⁻¹ b(s) ds]. Si A es constante, Φ(t) = e^{(t−t₀)A}."}</Callout>
    </>
  )
}
