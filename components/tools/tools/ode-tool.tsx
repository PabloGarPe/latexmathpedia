"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { DirectionField, type Curve } from "@/components/tools/direction-field"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { MultistepResults, StabilityResults } from "@/components/tools/tools/ode-multistep"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { compileField, compileFunction } from "@/lib/tools/numeric/expression"
import { MULTISTEP_METHODS } from "@/lib/tools/numeric/multistep"
import { compareSteps, solveOde, type OdeMethod } from "@/lib/tools/numeric/ode"
import { parseIntegerIn, parseReal } from "@/lib/tools/stats/inputs"

const METHODS = [
  { value: "euler", label: "Euler" },
  { value: "heun", label: "Heun (Euler mejorado)" },
  { value: "rk4", label: "Runge-Kutta de orden 4" },
] as const

const FORMULAS: Record<OdeMethod, string> = {
  euler: "y_{n+1}=y_n+h\\,f(x_n,y_n)",
  heun: "k_1=f(x_n,y_n),\\quad k_2=f(x_n+h,\\,y_n+hk_1),\\quad y_{n+1}=y_n+\\tfrac h2(k_1+k_2)",
  rk4: "\\begin{gathered}k_1=f(x_n,y_n),\\ \\ k_2=f(x_n+\\tfrac h2,y_n+\\tfrac h2k_1),\\ \\ k_3=f(x_n+\\tfrac h2,y_n+\\tfrac h2k_2),\\ \\ k_4=f(x_n+h,y_n+hk_3)\\\\ y_{n+1}=y_n+\\tfrac h6(k_1+2k_2+2k_3+k_4)\\end{gathered}",
}

const VIEWS = [
  { value: "un-paso", label: "Un paso: Euler, Heun y RK4" },
  { value: "multipaso", label: "Multipaso y predictor-corrector" },
  { value: "estabilidad", label: "Región de estabilidad absoluta" },
] as const
type View = (typeof VIEWS)[number]["value"]

const REGIONS = [...METHODS.map(({ value, label }) => ({ value: value as string, label: label as string })), ...MULTISTEP_METHODS.map(({ id, label }) => ({ value: id, label }))]

const DEFAULTS = { vista: "un-paso", f: "x - y", x0: "0", y0: "1", xf: "2", n: "8", metodo: "euler", exacta: "x - 1 + 2e^(-x)", multi: "ab2", region: "rk4", lambda: "-50", h: "0,05" }
const MAX_STEPS = 500
const TABLE_ROWS = 101
const REFERENCE_STEPS = 20000

export function OdeTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const method: OdeMethod = values.metodo === "heun" || values.metodo === "rk4" ? values.metodo : "euler"
  const field = useMemo(() => compileField(values.f), [values.f])
  const exact = useMemo(() => (values.exacta.trim() === "" ? null : compileFunction(values.exacta)), [values.exacta])
  const x0 = parseReal(values.x0, "x₀")
  const y0 = parseReal(values.y0, "y₀")
  const xEnd = parseReal(values.xf, "El extremo")
  const n = parseIntegerIn(values.n, "n", 1, MAX_STEPS)
  const order = x0.ok && xEnd.ok && x0.value === xEnd.value ? "El extremo tiene que ser distinto de x₀." : null
  const ready = field.ok && x0.ok && y0.ok && xEnd.ok && !order && n.ok
  const view: View = VIEWS.find((item) => item.value === values.vista)?.value ?? "un-paso"
  const multi = MULTISTEP_METHODS.find((item) => item.id === values.multi)?.id ?? "ab2"
  const region = REGIONS.find((item) => item.value === values.region)?.value ?? "rk4"
  const lambda = parseReal(values.lambda, "λ")
  const h = parseReal(values.h, "h")

  const picker = <SelectField label="Qué quieres ver" value={view} onChange={(v) => setValue("vista", v)} options={VIEWS} />

  if (view === "estabilidad") {
    return (
      <ToolLayout
        inputs={
          <>
            {picker}
            <SelectField label="Método" value={region} onChange={(v) => setValue("region", v)} options={REGIONS} />
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="λ de y′ = λy" value={values.lambda} onChange={(v) => setValue("lambda", v)} error={lambda.ok ? null : lambda.error} />
              <NumberField label="Paso h" value={values.h} onChange={(v) => setValue("h", v)} error={h.ok ? null : h.error} />
            </div>
            <ToolActions onReset={reset} />
          </>
        }
      >
        <StabilityResults id={region} label={REGIONS.find((item) => item.value === region)!.label} lambda={lambda.ok ? lambda.value : null} h={h.ok && h.value > 0 ? h.value : null} />
      </ToolLayout>
    )
  }

  return (
    <ToolLayout
      inputs={
        <>
          {picker}
          <TextField label="y′ = f(x, y)" value={values.f} onChange={(v) => setValue("f", v)} error={field.ok ? null : field.error} hint="Ej.: x - y, y*(1 - y), x^2 + y^2." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="x₀" value={values.x0} onChange={(v) => setValue("x0", v)} error={x0.ok ? null : x0.error} />
            <NumberField label="y(x₀)" value={values.y0} onChange={(v) => setValue("y0", v)} error={y0.ok ? null : y0.error} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Hasta x =" value={values.xf} onChange={(v) => setValue("xf", v)} error={xEnd.ok ? order : xEnd.error} />
            <NumberField label="Pasos (n)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          </div>
          {view === "multipaso" ? (
            <SelectField label="Método (tabla detallada)" value={multi} onChange={(v) => setValue("multi", v)} options={MULTISTEP_METHODS.map(({ id, label }) => ({ value: id, label }))} />
          ) : (
            <SelectField label="Método (tabla detallada)" value={method} onChange={(v) => setValue("metodo", v)} options={METHODS} />
          )}
          <TextField label="Solución exacta y(x), si la sabes (opcional)" value={values.exacta} onChange={(v) => setValue("exacta", v)} error={exact && !exact.ok ? exact.error : null} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ready && view === "multipaso" ? (
        <MultistepResults id={multi} field={field.value} exact={exact?.ok ? exact.value.value : null} x0={x0.value} y0={y0.value} xEnd={xEnd.value} n={n.value} />
      ) : ready ? (
        <Results f={field.value.value} tex={field.value.tex} exact={exact?.ok ? exact.value.value : null} x0={x0.value} y0={y0.value} xEnd={xEnd.value} n={n.value} method={method} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({
  f,
  tex,
  exact,
  x0,
  y0,
  xEnd,
  n,
  method,
}: {
  f: (x: number, y: number) => number
  tex: string
  exact: ((x: number) => number) | null
  x0: number
  y0: number
  xEnd: number
  n: number
  method: OdeMethod
}) {
  // La referencia: la solución exacta si la dan y cumple la condición inicial; si no, RK4 muy fino.
  const exactFits = exact != null && Math.abs(exact(x0) - y0) <= 1e-6 * Math.max(1, Math.abs(y0))
  const fine = solveOde("rk4", f, x0, y0, xEnd, REFERENCE_STEPS)
  const reference = exactFits ? exact(xEnd) : (fine.end ?? NaN)
  const solutions = METHODS.map((item) => ({ ...item, ...solveOde(item.value, f, x0, y0, xEnd, n) }))
  const chosen = solutions.find((item) => item.value === method)!
  const comparison = compareSteps(f, x0, y0, xEnd, n, reference)
  const slopeColumns = chosen.slopes[0]?.map((_, i) => `k${i + 1}`) ?? []

  const styles: Record<OdeMethod, { dash?: string; className: string }> = {
    euler: { dash: "2 3", className: "stroke-foreground" },
    heun: { dash: "8 4", className: "stroke-foreground/70" },
    rk4: { className: "stroke-primary" },
  }
  const curves: Curve[] = solutions.map((item) => ({ label: item.label, points: item.points, markers: item.value === method, ...styles[item.value] }))
  if (exactFits) {
    curves.push({ label: "Exacta", className: "stroke-emerald-600", points: Array.from({ length: 101 }, (_, i) => ({ x: x0 + ((xEnd - x0) * i) / 100, y: exact(x0 + ((xEnd - x0) * i) / 100) })) })
  }

  return (
    <>
      {exact != null && !exactFits && <p className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm">La solución exacta escrita no cumple y(x₀) = y₀: se usa como referencia un RK4 muy fino.</p>}
      <ResultCard
        statement={<MathBlock tex={`y'=${tex},\\qquad y(${texNumber(x0)})=${texNumber(y0)}`} />}
        label={`y(${formatNumber(xEnd)}) con ${chosen.label} y ${n} pasos`}
        value={chosen.end == null ? "La solución se escapa" : formatNumber(chosen.end, 10)}
        detail={chosen.end == null || !Number.isFinite(reference) ? undefined : `Error ≈ ${formatNumber(Math.abs(chosen.end - reference), 3)}`}
      />
      {!Number.isFinite(reference) && (
        <p role="alert" className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
          Ni un RK4 muy fino consigue llegar a x = {formatNumber(xEnd)}: lo más probable es que la solución se dispare antes y no exista en todo el intervalo. Los valores de abajo no son fiables; prueba con un extremo más cercano.
        </p>
      )}
      <StatGrid>
        <Stat label="Tamaño de paso h" value={formatNumber(chosen.h)} />
        <Stat label={exactFits ? "Valor exacto" : "Referencia (RK4 fino)"} value={Number.isFinite(reference) ? formatNumber(reference, 10) : "—"} />
      </StatGrid>
      <DirectionField field={f} curves={curves} label="Campo de direcciones con las soluciones aproximadas" />
      <DataTable
        caption="Valor en el extremo, error y orden observado al dividir el paso por dos"
        columns={["Método", "Pasos", "Valor", "Error", "Orden"]}
        rows={comparison.flatMap((row) =>
          row.runs.map((run) => ({
            key: `${row.method}-${run.steps}`,
            highlighted: row.method === method && run.steps === n,
            cells: [
              METHODS.find((item) => item.value === row.method)!.label,
              run.steps,
              run.end == null ? "—" : formatNumber(run.end, 8),
              run.error == null || !Number.isFinite(run.error) ? "—" : formatNumber(run.error, 3),
              run.order == null ? "—" : formatNumber(run.order, 3),
            ],
          })),
        )}
      />
      <DataTable
        caption={chosen.points.length > TABLE_ROWS ? `Primeros ${TABLE_ROWS} puntos con ${chosen.label}` : `Iteraciones con ${chosen.label}`}
        columns={["n", "xₙ", "yₙ", ...slopeColumns]}
        rows={chosen.points.slice(0, TABLE_ROWS).map((point, i) => ({
          key: i,
          cells: [i, formatNumber(point.x), formatNumber(point.y, 8), ...slopeColumns.map((_, k) => (chosen.slopes[i] ? formatNumber(chosen.slopes[i][k]) : ""))],
        }))}
      />
      <Steps>
        <MathBlock tex={`h=\\frac{${texNumber(xEnd)}-(${texNumber(x0)})}{${n}}=${texNumber(chosen.h)}`} />
        <MathBlock tex={FORMULAS[method]} />
        {chosen.points[1] && <MathBlock tex={`x_1=${texNumber(chosen.points[1].x)},\\qquad y_1=${texNumber(chosen.points[1].y, 8)}`} />}
      </Steps>
    </>
  )
}
