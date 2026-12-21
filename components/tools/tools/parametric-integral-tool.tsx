"use client"

import { useMemo } from "react"
import { errorOf, integralTex, integralText, numberTex, numberText, readConstant, Why } from "@/components/tools/analysis-parts"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { ExampleButtons } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { boundSlopeTex, dominating, limitAt, numericDerivative, parametricDerivative, parametricIntegral, partialTex, type Limit, type Parametric } from "@/lib/tools/analysis/parametric"
import { parseExpression, tex, type Parsed } from "@/lib/tools/numeric/expression"

const DEFAULTS = { f: "ln(1 + t*sin(x)^2)/sin(x)^2", a: "0", b: "pi/2", t: "1", t0: "0", t1: "2" }
const EXAMPLES = [
  { label: "log(1 + t·sen²x)/sen²x", values: { ...DEFAULTS } },
  { label: "(1 − e^(−t·x²))/x²", values: { f: "(1-exp(-t*x^2))/x^2", a: "0", b: "inf", t: "1", t0: "1/2", t1: "2" } },
  { label: "Límite superior variable", values: { f: "x*t", a: "0", b: "t", t: "2", t0: "0", t1: "3" } },
  { label: "e^(−tx)·sen(x)/x", values: { f: "exp(-t*x)*sin(x)/x", a: "0", b: "inf", t: "1", t0: "1/2", t1: "2" } },
]

function readLimit(text: string): Parsed<Limit> {
  const infinite = /^([+\-−]?)\s*(?:∞|inf|infinito)$/i.exec(text.trim())
  if (infinite) return { ok: true, value: { infinite: infinite[1] === "-" || infinite[1] === "−" ? -1 : 1 } }
  const node = parseExpression(text, ["t"], "Falta el límite.")
  return node.ok ? { ok: true, value: { node: node.value } } : node
}
const limitTex = (limit: Limit) => ("infinite" in limit ? (limit.infinite > 0 ? "\\infty" : "-\\infty") : tex(limit.node))

export function ParametricIntegralTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const f = useMemo(() => parseExpression(values.f, ["x", "t"], "Escribe f(x, t)."), [values.f])
  const a = useMemo(() => readLimit(values.a), [values.a])
  const b = useMemo(() => readLimit(values.b), [values.b])
  const [t, t0, t1] = [readConstant(values.t), readConstant(values.t0), readConstant(values.t1)]
  const order = t0.ok && t1.ok && t0.value >= t1.value ? "Tiene que ser mayor que el primero." : null
  const problem = useMemo<Parametric | null>(() => (f.ok && a.ok && b.ok ? { integrand: f.value, from: a.value, to: b.value } : null), [f, a, b])
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="f(x, t)" value={values.f} onChange={(v) => setValue("f", v)} error={errorOf(f)} hint="Se integra en x; t es el parámetro." />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="x desde a(t)" value={values.a} onChange={(v) => setValue("a", v)} error={errorOf(a)} />
            <TextField label="x hasta b(t)" value={values.b} onChange={(v) => setValue("b", v)} error={errorOf(b)} hint="Puede llevar t o ser inf." />
          </div>
          <TextField label="Derivar en t =" value={values.t} onChange={(v) => setValue("t", v)} error={errorOf(t)} />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Intervalo de t: desde" value={values.t0} onChange={(v) => setValue("t0", v)} error={errorOf(t0)} />
            <TextField label="hasta" value={values.t1} onChange={(v) => setValue("t1", v)} error={errorOf(t1) ?? order} />
          </div>
          <ExampleButtons examples={EXAMPLES} onPick={(example) => Object.entries(example).forEach(([key, value]) => setValue(key as keyof typeof DEFAULTS, value))} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {problem && t.ok && t0.ok && t1.ok && !order ? <Results problem={problem} t={t.value} t0={t0.value} t1={t1.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ problem, t, t0, t1 }: { problem: Parametric; t: number; t0: number; t1: number }) {
  const data = useMemo(
    () => ({
      value: parametricIntegral(problem, t),
      derivative: parametricDerivative(problem, t),
      numeric: numericDerivative(problem, t, 1e-3 * Math.max(1, Math.abs(t))),
      bound: dominating(problem, t0, t1),
      curve: Array.from({ length: 41 }, (_, i) => t0 + ((t1 - t0) * i) / 40).map((s) => {
        const value = parametricIntegral(problem, s)
        return { x: s, y: value.status === "finita" ? value.value : NaN }
      }),
    }),
    [problem, t, t0, t1],
  )
  const { value, derivative, numeric, bound, curve } = data
  if (value.status !== "finita") {
    return <InvalidNotice>{value.status === "indefinida" ? "f(x, t) no está definida en todo el intervalo para ese t." : value.status === "diverge" ? "La integral F(t) es infinita para ese t: no hay nada que derivar." : "No se puede decidir con números si F(t) converge para ese t."}</InvalidNotice>
  }
  const variable = !("infinite" in problem.from && "infinite" in problem.to) && (boundSlopeTex(problem.from) !== "0" || boundSlopeTex(problem.to) !== "0")
  const agree = Math.abs(numeric - derivative.total) <= 1e-3 * Math.max(1, Math.abs(derivative.total))
  const inRange = t >= t0 && t <= t1
  const domain = `\\int_{${limitTex(problem.from)}}^{${limitTex(problem.to)}}`
  const F = tex(problem.integrand)
  return (
    <>
      <ResultCard
        label={`F′(${numberText(t, 4)})`}
        value={derivative.inside.status === "finita" && Number.isFinite(derivative.total) ? numberText(derivative.total) : "la fórmula no se puede usar"}
        detail={`F(${numberText(t, 4)}) = ${integralText(value)}. Derivando F numéricamente sale ${numberText(numeric)}${agree ? ", que coincide." : "."}`}
        statement={<MathBlock tex={`F(t)=${domain}${F}\\,dx`} />}
      />
      <DataTable
        caption="Regla de Leibniz: cada término en ese t"
        columns={["Término", "Valor", "De dónde sale"]}
        rows={[
          { key: "i", cells: ["∫ ∂f/∂t dx", integralText(derivative.inside), <Why key="w">{`Se deriva dentro de la integral y se integra de ${numberText(limitAt(problem.from, t), 4)} a ${numberText(limitAt(problem.to, t), 4)}.`}</Why>] },
          { key: "b", cells: ["f(b(t), t)·b′(t)", numberText(derivative.upper), <Why key="w">{derivative.upper === 0 ? "El límite superior no aporta nada aquí." : "El extremo derecho se mueve con t."}</Why>] },
          { key: "a", cells: ["−f(a(t), t)·a′(t)", numberText(-derivative.lower), <Why key="w">{derivative.lower === 0 ? "El límite inferior no aporta nada aquí." : "El extremo izquierdo se mueve con t."}</Why>] },
          { key: "t", highlighted: true, cells: ["F′(t)", numberText(derivative.total), <Why key="w">La suma de los tres.</Why>] },
        ]}
      />
      <Callout tone={bound.integral.status === "finita" ? "info" : "warning"}>
        {bound.integral.status === "finita"
          ? `Hipótesis del teorema para t entre ${numberText(t0, 4)} y ${numberText(t1, 4)}: la función φ(x) = sup |∂f/∂t| tiene integral ${integralText(bound.integral)}, finita, así que ${inRange ? "se puede derivar bajo el signo integral." : "se puede derivar ahí, aunque el t elegido queda fuera de ese intervalo."}`
          : `Entre t = ${numberText(t0, 4)} y t = ${numberText(t1, 4)}, φ(x) = sup |∂f/∂t| no tiene integral finita: no hay función sumable que domine en todo ese intervalo. Prueba con uno más pequeño alrededor de t, que es suficiente porque derivar es algo local.`}
      </Callout>
      <PlotChart
        label="F(t) y su tangente"
        xLabel="t"
        series={[
          { label: "F(t)", ...SERIES_STYLES[0], points: curve },
          ...(Number.isFinite(derivative.total) && inRange ? [{ label: `tangente en t = ${numberText(t, 4)}`, ...SERIES_STYLES[1], points: [t0, t1].map((s) => ({ x: s, y: value.value + derivative.total * (s - t) })) }] : []),
        ]}
      />
      <Steps title="La derivada, paso a paso">
        <MathBlock tex={`\\frac{\\partial f}{\\partial t}(x,t)=${partialTex(problem)}`} />
        {variable && <MathBlock tex={`a'(t)=${boundSlopeTex(problem.from)},\\qquad b'(t)=${boundSlopeTex(problem.to)}`} />}
        <MathBlock tex={`F'(${numberTex(t, 4)})=${integralTex(derivative.inside)}${variable ? `+(${numberTex(derivative.upper)})-(${numberTex(derivative.lower)})` : ""}=${numberTex(derivative.total)}`} />
        <p>Para hallar F(t) en forma cerrada se integra F′(t) y se fija la constante con un t donde F sea fácil, normalmente t = 0 o t → ∞.</p>
      </Steps>
    </>
  )
}
