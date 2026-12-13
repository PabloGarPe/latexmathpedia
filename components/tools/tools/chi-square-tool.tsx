"use client"

import { useMemo } from "react"
import { NumberField, SelectField } from "@/components/tools/fields"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DistributionChart } from "@/components/tools/distribution-chart"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, formatPercent, texNumber } from "@/lib/tools/format"
import { CHI_SQUARE_MAX_DF, chiSquarePdf, chiSquareQuantile, chiSquareQuery } from "@/lib/tools/stats/chi-square"
import { sampleCurve } from "@/lib/tools/stats/curve"
import { parseIntegerIn, parseNonNegative, parseOpenProbability, type Parsed } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "le", label: "P(X ≤ x)" },
  { value: "ge", label: "P(X ≥ x)" },
  { value: "between", label: "P(a ≤ X ≤ b)" },
  { value: "quantile", label: "Valor x para una probabilidad: P(X ≤ x) = p" },
] as const
type Mode = (typeof MODES)[number]["value"]
const isMode = (value: string): value is Mode => MODES.some((mode) => mode.value === value)

const DEFAULTS = { gl: "10", modo: "le", x: "18,307", a: "2", b: "6", p: "0,95" }

export function ChiSquareTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = isMode(values.modo) ? values.modo : "le"

  const df = useMemo(() => parseIntegerIn(values.gl, "Los grados de libertad", 1, CHI_SQUARE_MAX_DF), [values.gl])
  const x = useMemo(() => parseNonNegative(values.x, "x"), [values.x])
  const a = useMemo(() => parseNonNegative(values.a, "a"), [values.a])
  const b = useMemo(() => parseNonNegative(values.b, "b"), [values.b])
  const p = useMemo(() => parseOpenProbability(values.p, "p"), [values.p])
  const order = mode === "between" && a.ok && b.ok && a.value > b.value ? "a no puede ser mayor que b." : null

  const result = useMemo(() => {
    if (!df.ok) return null
    const v = df.value
    if (mode === "quantile") {
      if (!p.ok) return null
      const at = chiSquareQuantile(v, p.value)
      return { value: at, probability: p.value, shade: [0, at] as [number, number], marker: at, lines: quantileLines(v, p.value, at) }
    }
    if (mode === "between") {
      if (!(a.ok && b.ok) || a.value > b.value) return null
      const probability = chiSquareQuery(v, { type: "between", a: a.value, b: b.value })
      return { value: probability, probability, shade: [a.value, b.value] as [number, number], marker: undefined, lines: betweenLines(v, a.value, b.value, probability) }
    }
    if (!x.ok) return null
    const probability = chiSquareQuery(v, { type: mode, x: x.value })
    return {
      value: probability,
      probability,
      shade: (mode === "le" ? [0, x.value] : [x.value, Infinity]) as [number, number],
      marker: x.value,
      lines: tailLines(v, x.value, mode, probability),
    }
  }, [df, mode, x, a, b, p])

  const curve = useMemo(() => {
    if (!df.ok) return []
    const v = df.value
    const edge = result ? [result.marker, ...result.shade].filter((value): value is number => value != null && Number.isFinite(value)) : []
    const to = Math.max(v + 4.5 * Math.sqrt(2 * v), ...edge.map((value) => value * 1.25))
    // Con 1 grado la densidad se dispara en 0: se empieza un poco después para que la escala sea legible.
    const from = v === 1 ? to / 400 : 0
    return sampleCurve((t) => chiSquarePdf(v, t), from, to)
  }, [df, result])

  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Grados de libertad (ν)" value={values.gl} onChange={(v) => setValue("gl", v)} error={df.ok ? null : df.error} hint="En una muestra de n datos y una varianza, n − 1." />
          <SelectField label="Calcular" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "between" ? (
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="a" value={values.a} onChange={(v) => setValue("a", v)} error={a.ok ? order : a.error} />
              <NumberField label="b" value={values.b} onChange={(v) => setValue("b", v)} error={b.ok ? null : b.error} />
            </div>
          ) : mode === "quantile" ? (
            <NumberField label="Probabilidad (p)" value={values.p} onChange={(v) => setValue("p", v)} error={p.ok ? null : p.error} hint="Entre 0 y 1: 0,95 o 95/100." />
          ) : (
            <NumberField label="Valor de x" value={values.x} onChange={(v) => setValue("x", v)} error={x.ok ? null : x.error} />
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {result && df.ok ? (
        <>
          <ResultCard
            label={<MathBlock tex={headline(mode, x, a, b, p)} display={false} />}
            value={formatNumber(result.value)}
            detail={
              mode === "quantile"
                ? `Deja un ${formatPercent(result.probability)} a su izquierda`
                : `Equivale a un ${formatPercent(result.probability)}`
            }
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Grados de libertad" value={String(df.value)} />
            <Stat label="Media" value={formatNumber(df.value)} />
            <Stat label="Varianza" value={formatNumber(2 * df.value)} />
          </div>
          <DistributionChart
            data={{ kind: "continuous", curve, shade: result.shade, marker: result.marker }}
            label={`Curva de la χ² con ${df.value} grados de libertad con la zona calculada resaltada`}
          />
          <Steps>
            {result.lines.map((line, index) => (
              <MathBlock key={index} tex={line} />
            ))}
          </Steps>
        </>
      ) : (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">Corrige los campos marcados para ver el resultado.</p>
      )}
    </ToolLayout>
  )
}

type Num = Parsed<number>

function headline(mode: Mode, x: Num, a: Num, b: Num, p: Num) {
  if (mode === "quantile") return p.ok ? `x \\text{ tal que } P(X\\le x)=${texNumber(p.value)}` : ""
  if (mode === "between") return a.ok && b.ok ? `P(${texNumber(a.value)}\\le X\\le ${texNumber(b.value)})` : ""
  if (!x.ok) return ""
  return mode === "ge" ? `P(X\\ge ${texNumber(x.value)})` : `P(X\\le ${texNumber(x.value)})`
}

function tailLines(df: number, x: number, mode: "le" | "ge", probability: number): string[] {
  if (mode === "le") return [`P(\\chi^2_{${df}}\\le ${texNumber(x)})=F_{${df}}(${texNumber(x)})=${texNumber(probability)}`]
  return [
    `P(\\chi^2_{${df}}\\ge ${texNumber(x)})=1-F_{${df}}(${texNumber(x)})=${texNumber(probability)}`,
    `\\text{Se calcula con la cola derecha de la gamma incompleta, sin restar, para no perder cifras.}`,
  ]
}

function betweenLines(df: number, a: number, b: number, probability: number): string[] {
  const cdf = (t: number) => chiSquareQuery(df, { type: "le", x: t })
  return [
    `P(${texNumber(a)}\\le \\chi^2_{${df}}\\le ${texNumber(b)})=F_{${df}}(${texNumber(b)})-F_{${df}}(${texNumber(a)})=${texNumber(cdf(b))}-${texNumber(cdf(a))}=${texNumber(probability)}`,
  ]
}

function quantileLines(df: number, p: number, x: number): string[] {
  return [`x=F_{${df}}^{-1}(${texNumber(p)})=\\chi^2_{${df};\\,${texNumber(p)}}=${texNumber(x)}`, `P(X\\ge ${texNumber(x)})=${texNumber(1 - p)}`]
}
