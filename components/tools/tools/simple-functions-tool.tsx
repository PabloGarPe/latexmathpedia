"use client"

import { useMemo } from "react"
import { curvePoints, errorOf, integralTex, integralText, numberText, readConstant, subscript } from "@/components/tools/analysis-parts"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { ExampleButtons } from "@/components/tools/topology-parts"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { lebesgueIntegral } from "@/lib/tools/analysis/quadrature"
import { approximate, darbouxSums, MAX_LEVEL, simpleValue } from "@/lib/tools/analysis/simple-functions"
import { compileOfX } from "@/lib/tools/numeric/expression"

const DEFAULTS = { f: "x^2", a: "0", b: "1", n: "2", parte: "f" }
const LEVELS = Array.from({ length: MAX_LEVEL }, (_, i) => ({ value: String(i + 1), label: `n = ${i + 1}` }))
const PARTS = [
  { value: "f", label: "f (tiene que ser ≥ 0)" },
  { value: "mas", label: "f⁺ = máx(f, 0)" },
  { value: "menos", label: "f⁻ = máx(−f, 0)" },
] as const
type Part = (typeof PARTS)[number]["value"]
const EXAMPLES = [
  { label: "x² en [0, 1]", values: { f: "x^2", a: "0", b: "1", n: "2", parte: "f" } },
  { label: "1/√x, no acotada", values: { f: "1/sqrt(x)", a: "0", b: "1", n: "3", parte: "f" } },
  { label: "Parte positiva del seno", values: { f: "3*sin(x)", a: "0", b: "2*pi", n: "2", parte: "mas" } },
]

export function SimpleFunctionsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const f = useMemo(() => compileOfX(values.f), [values.f])
  const a = useMemo(() => readConstant(values.a), [values.a])
  const b = useMemo(() => readConstant(values.b), [values.b])
  const order = a.ok && b.ok && a.value >= b.value ? "Tiene que ser mayor que a." : a.ok && b.ok && b.value - a.value > 1000 ? "El intervalo es demasiado largo." : null
  const n = LEVELS.some((item) => item.value === values.n) ? Number(values.n) : 2
  const part: Part = PARTS.find((item) => item.value === values.parte)?.value ?? "f"
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="f(x)" value={values.f} onChange={(v) => setValue("f", v)} error={errorOf(f)} hint="Como x^2, 1/sqrt(x) o exp(-x)." />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Desde a" value={values.a} onChange={(v) => setValue("a", v)} error={errorOf(a)} />
            <TextField label="Hasta b" value={values.b} onChange={(v) => setValue("b", v)} error={errorOf(b) ?? order} />
          </div>
          <SelectField label="Función simple s_n" value={String(n)} onChange={(v) => setValue("n", v)} options={LEVELS} />
          <SelectField label="Qué se aproxima" value={part} onChange={(v) => setValue("parte", v)} options={PARTS} />
          <ExampleButtons examples={EXAMPLES} onPick={(example) => Object.entries(example).forEach(([key, value]) => setValue(key as keyof typeof DEFAULTS, value))} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {f.ok && a.ok && b.ok && !order ? <Results value={(x) => f.value.value(x, 0)} tex={f.value.tex} a={a.value} b={b.value} n={n} part={part} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ value, tex, a, b, n, part }: { value: (x: number) => number; tex: string; a: number; b: number; n: number; part: Part }) {
  const f = (x: number) => (part === "f" ? value(x) : Math.max(part === "mas" ? value(x) : -value(x), 0))
  const report = approximate(f, a, b, n)
  if ("error" in report) return <InvalidNotice>{report.error || "f toma valores negativos en el intervalo. La construcción es para funciones ≥ 0: elige f⁺ o f⁻ en «Qué se aproxima»."}</InvalidNotice>
  const name = part === "f" ? "f" : part === "mas" ? "f^+" : "f^-"
  const signed = part === "f" ? null : lebesgueIntegral(value, a, b)
  const m = 2 ** n
  const sums = darbouxSums(f, a, b, m)
  const top = Math.max(...report.sets.map((set) => set.value)) + 1 / 2 ** n
  const breaks = [...new Set(report.sets.flatMap((set) => set.intervals.flat()))].sort((x, y) => x - y)
  const intervals = (list: [number, number][]) =>
    list.length > 3 ? `${list.length} intervalos` : list.map(([low, high]) => `[${numberText(low, 4)}, ${numberText(high, 4)}]`).join(" ∪ ")
  return (
    <>
      <ResultCard
        label={`∫ s${subscript(n)} dm`}
        value={numberText(report.integral)}
        detail={`La integral de Lebesgue de ${part === "f" ? "f" : part === "mas" ? "f⁺" : "f⁻"} es ${integralText(report.exact)}. ${report.uniform === Infinity ? `f pasa de n = ${n}, así que s${subscript(n)} la corta a esa altura.` : `Como f < n = ${n}, la diferencia f − s${subscript(n)} es menor que 1/2^${n} en todo punto.`}`}
        statement={<MathBlock tex={`f(x)=${tex},\\quad x\\in[${numberText(a, 4)},${numberText(b, 4)}]`} />}
      />
      <PlotChart
        label={`f y la función simple s${subscript(n)}`}
        window={{ y: [0, Math.min(top * 1.15, n * 1.3)] }}
        series={[
          { label: `s${subscript(n)}`, ...SERIES_STYLES[0], points: curvePoints((x) => simpleValue(f(x), n), a, b, breaks.length < 300 ? breaks : [], 300) },
          { label: part === "f" ? "f" : part === "mas" ? "f⁺" : "f⁻", ...SERIES_STYLES[1], points: curvePoints(f, a, b) },
        ]}
      />
      <DataTable
        caption="Se parte el eje de llegada: cada conjunto son los x con f(x) en esa franja"
        columns={["Valor de s_n", "Franja", "Conjunto", "Medida", "Valor · medida"]}
        moreLabel={`Ver los ${report.sets.length} conjuntos`}
        rows={report.sets.slice(0, 300).map((set) => ({
          key: set.value,
          cells: [
            numberText(set.value),
            <span key="b" className="whitespace-nowrap">{set.high === Infinity ? `f ≥ ${n}` : `${numberText(set.low)} ≤ f < ${numberText(set.high)}`}</span>,
            <span key="i" className="whitespace-nowrap">{intervals(set.intervals)}</span>,
            numberText(set.measure),
            numberText(set.value * set.measure),
          ],
        }))}
      />
      <DataTable
        caption="Las integrales crecen hacia la de f (convergencia monótona)"
        columns={["n", "∫ s_n", "Falta"]}
        rows={report.steps.map((step) => ({ key: step.n, highlighted: step.n === n, cells: [step.n, numberText(step.value), report.exact.status === "finita" ? numberText(report.exact.value - step.value, 4) : "—"] }))}
      />
      <StatGrid>
        <Stat label={`Suma inferior de Darboux, ${m} partes`} value={numberText(sums.lower)} />
        <Stat label={`Suma superior, ${m} partes`} value={sums.upper === Infinity ? "∞ (no acotada)" : numberText(sums.upper)} />
        <Stat label="Integral" value={integralText(report.exact)} />
      </StatGrid>
      {signed && (
        <Callout>
          ∫ f = ∫ f⁺ − ∫ f⁻ = {integralText(signed.plus)} − {integralText(signed.minus)}
          {signed.total.status === "indefinida" ? ", que no tiene sentido: f no es integrable." : ` = ${integralText(signed.total)}. ${signed.absolute.status === "finita" ? "Como ∫ |f| es finita, f es sumable." : "∫ |f| no es finita, así que f no es sumable."}`}
        </Callout>
      )}
      <Steps title="Cómo se construye s_n">
        <MathBlock tex={`s_{${n}}=\\sum_{i=1}^{${n}\\cdot 2^{${n}}}\\frac{i-1}{2^{${n}}}\\,\\chi_{E_{${n},i}}+${n}\\,\\chi_{E_{${n}}},\\qquad E_{${n},i}=\\left\\{\\tfrac{i-1}{2^{${n}}}\\le ${name}<\\tfrac{i}{2^{${n}}}\\right\\},\\quad E_{${n}}=\\{${name}\\ge ${n}\\}`} />
        <p>Al pasar de n a n + 1 cada franja se parte en dos y el techo sube, así que s_n ≤ s_(n+1) ≤ f. Si f(x) es finito, en cuanto n lo supera se tiene f(x) − s_n(x) &lt; 1/2ⁿ.</p>
        <MathBlock tex={`\\int ${name}\\,dm=\\lim_{n\\to\\infty}\\int s_n\\,dm=${integralTex(report.exact)}`} />
      </Steps>
    </>
  )
}
