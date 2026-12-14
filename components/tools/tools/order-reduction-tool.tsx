"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseFraction, toNumber } from "@/lib/tools/algebra/fraction"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { compileFunction, timeToX } from "@/lib/tools/numeric/expression"
import { compileHighOrder, ORDERS, solveHighOrder, type HighOrderEquation } from "@/lib/tools/numeric/ode-systems"
import { parseIntegerIn, parseReal } from "@/lib/tools/stats/inputs"

const OPTIONS = ORDERS.map((order) => ({ value: String(order), label: `Orden ${order}` }))
const DEFAULTS = { orden: "3", f: "z'' - t z + exp(t)", x0: "0", ci: "1 0 2", fin: "2", n: "200", exacta: "" }
const MAX_STEPS = 5000
const ROWS = 11

const derivative = (k: number) => (k > 3 ? `z⁽${k}⁾` : `z${"'".repeat(k)}`)

function parseConditions(text: string, order: number): { values: number[]; error: string | null } {
  const tokens = text.split(/[\s;]+/).filter(Boolean)
  const values: number[] = []
  for (const token of tokens) {
    const value = parseFraction(token)
    if (!value) return { values, error: `No entiendo «${token.slice(0, 12)}».` }
    values.push(toNumber(value))
  }
  return { values, error: values.length === order ? null : `Hacen falta ${order} valores: ${Array.from({ length: order }, (_, i) => derivative(i)).join(", ")}.` }
}

export function OrderReductionTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const order = ORDERS.find((value) => String(value) === values.orden) ?? 2
  const equation = useMemo(() => compileHighOrder(values.f, order), [values.f, order])
  const x0 = parseReal(values.x0, "t₀")
  const conditions = parseConditions(values.ci, order)
  const end = parseReal(values.fin, "El extremo")
  const steps = parseIntegerIn(values.n, "El número de pasos", 1, MAX_STEPS)
  const exact = useMemo(() => (values.exacta.trim() ? compileFunction(timeToX(values.exacta)) : null), [values.exacta])
  const endError = end.ok && x0.ok && end.value === x0.value ? "Tiene que ser distinto de t₀." : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Orden de la ecuación" value={String(order)} onChange={(v) => setValue("orden", v)} options={OPTIONS} />
          <TextField label={`g en ${derivative(order)} = g(t, z, …)`} value={values.f} onChange={(v) => setValue("f", v)} error={equation.ok ? null : equation.error} hint="Las derivadas, con apóstrofo: z', z''." />
          <NumberField label="t₀" value={values.x0} onChange={(v) => setValue("x0", v)} error={x0.ok ? null : x0.error} />
          <TextField label="Condiciones iniciales η en t₀" value={values.ci} onChange={(v) => setValue("ci", v)} error={conditions.error} hint={`${Array.from({ length: order }, (_, i) => derivative(i)).join(", ")}, separadas por espacios.`} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Hasta t =" value={values.fin} onChange={(v) => setValue("fin", v)} error={end.ok ? endError : end.error} />
            <NumberField label="Pasos (n)" value={values.n} onChange={(v) => setValue("n", v)} error={steps.ok ? null : steps.error} />
          </div>
          <TextField label="Solución exacta z(t), si la sabes (opcional)" value={values.exacta} onChange={(v) => setValue("exacta", v)} error={exact && !exact.ok ? exact.error : null} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {equation.ok && x0.ok && !conditions.error && end.ok && !endError && steps.ok && (!exact || exact.ok) ? (
        <Results equation={equation.value} x0={x0.value} initial={conditions.values} end={end.value} steps={steps.value} exact={exact?.ok ? exact.value.value : null} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({ equation, x0, initial, end, steps, exact }: { equation: HighOrderEquation; x0: number; initial: number[]; end: number; steps: number; exact: ((x: number) => number) | null }) {
  const order = initial.length
  const solution = useMemo(() => solveHighOrder(equation.value, x0, initial, end, steps), [equation, x0, initial, end, steps])
  const { points } = solution
  const last = points.at(-1)!
  const components = Array.from({ length: order }, (_, k) => k)
  const stride = Math.max(1, Math.floor((points.length - 1) / (ROWS - 1)))
  const rows = points.filter((_, i) => i % stride === 0 || i === points.length - 1)
  const chart = points.filter((_, i) => i % Math.max(1, Math.floor(points.length / 400)) === 0 || i === points.length - 1)

  const system = [...components.slice(1).map((k) => `y_{${k}}'&=y_{${k + 1}}`), `y_{${order}}'&=${equation.systemTex}`].join("\\\\")

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`${order > 3 ? `z^{(${order})}` : `z${"'".repeat(order)}`}=${equation.tex}`} />}
        label={solution.complete ? `z(${formatNumber(end)}) con RK4 y ${steps} pasos` : "La solución se sale de rango: último valor calculado"}
        value={formatNumber(last.u[0], 10)}
        detail={
          exact
            ? `Valor exacto ${formatNumber(exact(last.x), 10)} · error ${formatNumber(Math.abs(exact(last.x) - last.u[0]), 3)}`
            : `En t = ${formatNumber(last.x, 6)}: ${components.slice(1).map((k) => `${derivative(k)} = ${formatNumber(last.u[k], 6)}`).join(", ")}`
        }
      />
      <MathBlock tex={`y_1=z${components.slice(1).map((k) => `,\\ y_{${k + 1}}=z^{(${k})}`).join("")}\\quad\\Longrightarrow\\quad\\begin{aligned}${system}\\end{aligned}`} />
      <MathBlock tex={`y(${texNumber(x0)})=\\eta=(${initial.map((value) => texNumber(value)).join(",\\ ")})`} />
      <PlotChart
        label="Solución y sus derivadas"
        xLabel="t"
        series={components.map((k) => ({ label: derivative(k), ...SERIES_STYLES[k], points: chart.map((point) => ({ x: point.x, y: point.u[k] })) }))}
      />
      <DataTable
        caption="Valores aproximados"
        columns={["t", ...components.map(derivative)]}
        rows={rows.map((point) => ({ key: point.x, cells: [formatNumber(point.x, 6), ...point.u.map((value) => formatNumber(value, 8))] }))}
      />
      <Steps title="Cómo se hace la reducción">
        <p>Se toma como incógnita el vector formado por z y sus derivadas hasta un orden menos que la ecuación. Cada componente es la derivada de la anterior y la última ecuación es la original.</p>
        <MathBlock tex={"y=(y_1,\\dots,y_m),\\qquad y'=f(t,y)=\\big(y_2,\\dots,y_m,\\,g(t,y_1,\\dots,y_m)\\big),\\qquad y(t_0)=(\\eta_1,\\dots,\\eta_m)"} />
        <p>Con el problema así escrito, cualquier método de un paso se aplica componente a componente; aquí, Runge-Kutta de orden 4.</p>
      </Steps>
    </>
  )
}
