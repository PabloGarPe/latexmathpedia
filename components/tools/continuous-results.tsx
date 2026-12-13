"use client"

import { useMemo } from "react"
import { NumberField, SelectField } from "@/components/tools/fields"
import { DistributionChart } from "@/components/tools/distribution-chart"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { formatNumber, formatPercent, texNumber } from "@/lib/tools/format"
import { probabilityBetween, type Continuous } from "@/lib/tools/stats/continuous"
import { sampleCurve } from "@/lib/tools/stats/curve"
import { parseOpenProbability, parseReal } from "@/lib/tools/stats/inputs"

// Lo común de las distribuciones continuas (exponencial, uniforme, F): qué calcular (cola, tramo o
// cuantil), sus campos y los resultados. Cada herramienta aporta sus parámetros y la distribución.

export const CONTINUOUS_DEFAULTS = { modo: "le", x: "1", a: "1", b: "2", p: "0,95" }

type Values = typeof CONTINUOUS_DEFAULTS
type Mode = "le" | "ge" | "between" | "quantile"

const modes = (name: string) => [
  { value: "le" as const, label: `P(${name} ≤ x)` },
  { value: "ge" as const, label: `P(${name} ≥ x)` },
  { value: "between" as const, label: `P(a ≤ ${name} ≤ b)` },
  { value: "quantile" as const, label: `Valor x para una probabilidad: P(${name} ≤ x) = p` },
]

export function parseContinuousQuery(values: Values) {
  const mode: Mode = values.modo === "ge" || values.modo === "between" || values.modo === "quantile" ? values.modo : "le"
  return { mode, x: parseReal(values.x, "x"), a: parseReal(values.a, "a"), b: parseReal(values.b, "b"), p: parseOpenProbability(values.p, "p") }
}

export function ContinuousFields({
  name,
  values,
  onChange,
}: {
  name: string
  values: Values
  onChange: (key: keyof Values, value: string) => void
}) {
  const { mode, x, a, b, p } = parseContinuousQuery(values)
  const order = a.ok && b.ok && a.value > b.value ? "a no puede ser mayor que b." : null
  return (
    <>
      <SelectField label="Calcular" value={mode} onChange={(v) => onChange("modo", v)} options={modes(name)} />
      {mode === "between" ? (
        <div className="grid grid-cols-2 gap-3">
          <NumberField label="a" value={values.a} onChange={(v) => onChange("a", v)} error={a.ok ? order : a.error} />
          <NumberField label="b" value={values.b} onChange={(v) => onChange("b", v)} error={b.ok ? null : b.error} />
        </div>
      ) : mode === "quantile" ? (
        <NumberField label="Probabilidad (p)" value={values.p} onChange={(v) => onChange("p", v)} error={p.ok ? null : p.error} hint="Entre 0 y 1: 0,95 o 95/100." />
      ) : (
        <NumberField label="Valor de x" value={values.x} onChange={(v) => onChange("x", v)} error={x.ok ? null : x.error} />
      )}
    </>
  )
}

export function ContinuousResults({
  name,
  values,
  distribution,
  domain,
  chartLabel,
  cdfTex,
}: {
  name: string
  values: Values
  // `null` si los parámetros no son válidos.
  distribution: Continuous | null
  // Tramo que se dibuja, a partir de los valores que hay que ver.
  domain: (edges: number[]) => [number, number]
  chartLabel: string
  // F(x) con los parámetros sustituidos, para los pasos.
  cdfTex: (x: number) => string
}) {
  const { mode, x, a, b, p } = parseContinuousQuery(values)

  const result = (() => {
    if (!distribution) return null
    if (mode === "quantile") {
      if (!p.ok) return null
      const at = distribution.quantile(p.value)
      return {
        value: at,
        probability: p.value,
        headline: `x \\text{ tal que } P(${name}\\le x)=${texNumber(p.value)}`,
        shade: [-Infinity, at] as [number, number],
        marker: at,
        lines: [`x=F^{-1}(${texNumber(p.value)})=${texNumber(at)}`, `${cdfTex(at)}=${texNumber(p.value)}`],
      }
    }
    if (mode === "between") {
      if (!(a.ok && b.ok) || a.value > b.value) return null
      const probability = probabilityBetween(distribution, a.value, b.value)
      const headline = `P(${texNumber(a.value)}\\le ${name}\\le ${texNumber(b.value)})`
      return {
        value: probability,
        probability,
        headline,
        shade: [a.value, b.value] as [number, number],
        marker: undefined,
        lines: [`${headline}=F(${texNumber(b.value)})-F(${texNumber(a.value)})=${texNumber(distribution.cdf(b.value))}-${texNumber(distribution.cdf(a.value))}=${texNumber(probability)}`],
      }
    }
    if (!x.ok) return null
    const probability = mode === "le" ? distribution.cdf(x.value) : distribution.upper(x.value)
    const headline = `P(${name}${mode === "le" ? "\\le" : "\\ge"} ${texNumber(x.value)})`
    const cdf = `F(${texNumber(x.value)})=${cdfTex(x.value)}=${texNumber(distribution.cdf(x.value))}`
    return {
      value: probability,
      probability,
      headline,
      shade: (mode === "le" ? [-Infinity, x.value] : [x.value, Infinity]) as [number, number],
      marker: x.value,
      lines: mode === "le" ? [`${headline}=${cdf}`] : [cdf, `${headline}=1-F(${texNumber(x.value)})=${texNumber(probability)}`],
    }
  })()

  const curve = useMemo(() => {
    if (!distribution) return []
    const edges = result ? [result.marker, ...result.shade].filter((value): value is number => value != null && Number.isFinite(value)) : []
    const [from, to] = domain(edges)
    return sampleCurve(distribution.pdf, from, to, 240).filter((point) => Number.isFinite(point.y))
  }, [distribution, domain, result])

  if (!distribution || !result) return <InvalidNotice />

  return (
    <>
      <ResultCard
        label={<MathBlock tex={result.headline} display={false} />}
        value={formatNumber(result.value)}
        detail={mode === "quantile" ? `Deja un ${formatPercent(result.probability)} a su izquierda` : `Equivale a un ${formatPercent(result.probability)}`}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Media" value={distribution.mean == null ? "no existe" : formatNumber(distribution.mean)} />
        <Stat label="Varianza" value={distribution.variance == null ? "no existe" : formatNumber(distribution.variance)} />
        <Stat label="Desviación típica" value={distribution.variance == null ? "no existe" : formatNumber(Math.sqrt(distribution.variance))} />
      </div>
      <DistributionChart data={{ kind: "continuous", curve, shade: result.shade, marker: result.marker }} label={chartLabel} />
      <Steps>
        {result.lines.map((line, index) => (
          <MathBlock key={index} tex={line} />
        ))}
      </Steps>
    </>
  )
}
