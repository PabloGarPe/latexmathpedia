"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { adaptiveEuler, maxErrorAt, referenceAt, uniformEuler } from "@/lib/tools/numeric/euler-error"
import { compileTimeField, type CompiledField } from "@/lib/tools/numeric/expression"
import { parsePositive, parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { f: "-20*(y - cos(t))", t0: "0", fin: "3", y0: "0", tol: "0,01", c: "0,8" }
const MAX_STEPS = 2000

export function AdaptiveEulerTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const field = useMemo(() => compileTimeField(values.f), [values.f])
  const t0 = parseReal(values.t0, "t₀")
  const end = parseReal(values.fin, "El extremo")
  const y0 = parseReal(values.y0, "η")
  const tol = parsePositive(values.tol, "TOL")
  const safety = parsePositive(values.c, "c")
  const order = t0.ok && end.ok && end.value <= t0.value ? "El extremo tiene que ser mayor que t₀." : null
  const safetyError = safety.ok && safety.value >= 1 ? "c tiene que estar entre 0 y 1." : safety.ok ? null : safety.error

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="y′ = f(t, y)" value={values.f} onChange={(v) => setValue("f", v)} error={field.ok ? null : field.error} hint="Ej.: -20*(y - cos(t)), y^2, y - t^2 + 1." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="t₀" value={values.t0} onChange={(v) => setValue("t0", v)} error={t0.ok ? null : t0.error} />
            <NumberField label="Hasta t =" value={values.fin} onChange={(v) => setValue("fin", v)} error={end.ok ? order : end.error} />
          </div>
          <NumberField label="y(t₀) = η" value={values.y0} onChange={(v) => setValue("y0", v)} error={y0.ok ? null : y0.error} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Tolerancia TOL" value={values.tol} onChange={(v) => setValue("tol", v)} error={tol.ok ? null : tol.error} />
            <NumberField label="Factor de seguridad c" value={values.c} onChange={(v) => setValue("c", v)} error={safetyError} />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {field.ok && t0.ok && end.ok && y0.ok && tol.ok && safety.ok && !order && !safetyError ? (
        <Results field={field.value} t0={t0.value} end={end.value} y0={y0.value} tol={tol.value} safety={safety.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({ field, t0, end, y0, tol, safety }: { field: CompiledField; t0: number; end: number; y0: number; tol: number; safety: number }) {
  const problem = { f: field.value, t0, y0, end }
  const run = adaptiveEuler(problem, { tol, safety, maxSteps: MAX_STEPS })
  const last = run.points[run.points.length - 1]
  const exact = referenceAt(problem, [last.x], 20000)[0]
  // Euler con paso constante y los mismos pasos, para comparar.
  const uniform = uniformEuler({ ...problem, end: last.x }, Math.max(1, run.accepted))
  const [variableError, uniformError] = [maxErrorAt(problem, run.points), maxErrorAt(problem, uniform)]
  const sizes = run.attempts.filter((item) => item.accepted).map((item) => item.h)

  return (
    <>
      {run.problem && <p role="alert" className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm">{run.problem} Se muestra hasta t = {formatNumber(last.x)}.</p>}
      <ResultCard
        statement={<MathBlock tex={`y'=${field.tex},\\quad y(${texNumber(t0)})=${texNumber(y0)},\\quad \\mathrm{TOL}=${texNumber(tol)}`} />}
        label={`y(${formatNumber(last.x)}) con paso variable`}
        value={formatNumber(last.y, 8)}
        detail={Number.isFinite(exact) ? `Valor exacto ${formatNumber(exact, 8)} · error ${formatNumber(Math.abs(last.y - exact), 3)}` : undefined}
      />
      <StatGrid>
        <Stat label="Pasos aceptados" value={String(run.accepted)} />
        <Stat label="Pasos rechazados" value={String(run.rejected)} />
        <Stat label="Evaluaciones de f" value={String(run.evaluations)} />
        <Stat label="Error máximo" value={Number.isFinite(variableError) ? formatNumber(variableError, 3) : "—"} />
        <Stat label="Error máximo con paso constante" value={Number.isFinite(uniformError) ? formatNumber(uniformError, 3) : "—"} />
      </StatGrid>
      <PlotChart label="Solución aproximada: los puntos se juntan donde hace falta un paso corto" xLabel="t" series={[{ label: "yₙ", ...SERIES_STYLES[0], markers: true, points: run.points }]} />
      {sizes.length > 0 && (
        <PlotChart
          label="Tamaño del paso aceptado en cada instante"
          xLabel="t"
          height={200}
          series={[{ label: "hₙ", ...SERIES_STYLES[2], markers: true, points: run.points.slice(0, -1).map((point, i) => ({ x: point.x, y: sizes[i] })) }]}
        />
      )}
      <DataTable
        caption="Cada intento de paso: se acepta si la norma del estimador no supera TOL"
        columns={["Intento", "t", "h", "Estimador", "¿Aceptado?", "y propuesta"]}
        rows={run.attempts.map((item, i) => ({
          key: i,
          highlighted: !item.accepted,
          cells: [i + 1, formatNumber(item.t), formatNumber(item.h, 4), formatNumber(item.estimate, 3), item.accepted ? "Sí" : "No", formatNumber(item.y, 8)],
        }))}
      />
      <Steps>
        <MathBlock tex={`\\tilde\\varepsilon_n=\\frac{h}{2}\\big(f(t_n+h,\\,y_n+hf_n)-f_n\\big),\\qquad h_0=\\sqrt{\\mathrm{TOL}/\\lvert f(t_0,y_0)\\rvert}`} />
        <MathBlock tex={`\\lvert\\tilde\\varepsilon\\rvert>\\mathrm{TOL}\\ \\Rightarrow\\ \\text{se repite con } h\\leftarrow c\\,h\\sqrt{\\mathrm{TOL}/\\lvert\\tilde\\varepsilon\\rvert}`} />
        <MathBlock tex={`\\lvert\\tilde\\varepsilon\\rvert\\le\\mathrm{TOL}\\ \\Rightarrow\\ h\\leftarrow\\begin{cases}2c\\,h & \\lvert\\tilde\\varepsilon\\rvert<\\mathrm{TOL}/4\\\\ c\\,h\\sqrt{\\mathrm{TOL}/\\lvert\\tilde\\varepsilon\\rvert} & \\text{en otro caso}\\end{cases}`} />
        <p>El estimador controla el error de cada paso, no el global: si los errores se amplifican (por ejemplo en y′ = y² cerca de la explosión), el paso variable no tiene por qué ganar al constante.</p>
      </Steps>
    </>
  )
}
