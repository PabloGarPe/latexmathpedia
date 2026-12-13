"use client"

import { useMemo } from "react"
import { NumberField, SelectField } from "@/components/tools/fields"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DistributionChart } from "@/components/tools/distribution-chart"
import { IntervalBar } from "@/components/tools/interval-bar"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { sampleCurve } from "@/lib/tools/stats/curve"
import { parseConfidence, parseIntegerIn, parsePositive, parseReal } from "@/lib/tools/stats/inputs"
import { normalPdf } from "@/lib/tools/stats/normal"
import { studentPdf } from "@/lib/tools/stats/student"
import { twoMeans, type TwoMeans, type TwoMeansAlternative, type TwoMeansMethod } from "@/lib/tools/stats/two-means"

const METHODS = [
  { value: "welch", label: "Varianzas desconocidas, no necesariamente iguales (Welch)" },
  { value: "pooled", label: "Varianzas desconocidas pero iguales (varianza combinada)" },
  { value: "z", label: "Desviaciones típicas de las poblaciones conocidas (normal)" },
] as const
const ALTERNATIVES = [
  { value: "two", label: "H₁: μ₁ − μ₂ ≠ d₀ (bilateral)" },
  { value: "less", label: "H₁: μ₁ − μ₂ < d₀ (cola izquierda)" },
  { value: "greater", label: "H₁: μ₁ − μ₂ > d₀ (cola derecha)" },
] as const

const DEFAULTS = { metodo: "welch", m1: "52", s1: "8", n1: "36", m2: "48", s2: "10", n2: "40", d0: "0", alt: "two", nivel: "95" }
const MAX_N = 1_000_000_000
const SIGN = { two: "\\ne", less: "<", greater: ">" } as const

const isMethod = (value: string): value is TwoMeansMethod => METHODS.some((method) => method.value === value)

export function TwoMeansTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const method: TwoMeansMethod = isMethod(values.metodo) ? values.metodo : "welch"
  const alternative: TwoMeansAlternative = values.alt === "less" || values.alt === "greater" ? values.alt : "two"
  const sdName = method === "z" ? "σ" : "s"

  const m1 = useMemo(() => parseReal(values.m1, "x̄₁"), [values.m1])
  const m2 = useMemo(() => parseReal(values.m2, "x̄₂"), [values.m2])
  const s1 = useMemo(() => parsePositive(values.s1, `${sdName}₁`), [values.s1, sdName])
  const s2 = useMemo(() => parsePositive(values.s2, `${sdName}₂`), [values.s2, sdName])
  const n1 = useMemo(() => parseIntegerIn(values.n1, "n₁", 2, MAX_N), [values.n1])
  const n2 = useMemo(() => parseIntegerIn(values.n2, "n₂", 2, MAX_N), [values.n2])
  const d0 = useMemo(() => parseReal(values.d0, "d₀"), [values.d0])
  const level = useMemo(() => parseConfidence(values.nivel), [values.nivel])

  const result = useMemo(
    () =>
      m1.ok && m2.ok && s1.ok && s2.ok && n1.ok && n2.ok && d0.ok && level.ok
        ? twoMeans({
            a: { mean: m1.value, sd: s1.value, n: n1.value },
            b: { mean: m2.value, sd: s2.value, n: n2.value },
            method,
            confidence: level.value,
            hypothesizedDifference: d0.value,
            alternative,
          })
        : null,
    [m1, m2, s1, s2, n1, n2, d0, level, method, alternative],
  )

  const curve = useMemo(() => {
    if (!result) return []
    const half = Math.min(10, Math.max(4, Math.abs(result.testCritical) * 1.4, Math.abs(result.statistic) * 1.2))
    return sampleCurve((x) => (result.df == null ? normalPdf(0, 1, x) : studentPdf(result.df, x)), -half, half)
  }, [result])

  const bar = useMemo(() => {
    if (!result) return null
    const low = Math.min(result.lower, 0)
    const high = Math.max(result.upper, 0)
    const pad = (high - low) * 0.15 || 1
    return [low - pad, high + pad] as [number, number]
  }, [result])

  const alpha = level.ok ? 1 - level.value : 0
  const ready = result && bar && m1.ok && m2.ok && s1.ok && s2.ok && n1.ok && n2.ok && d0.ok && level.ok
  const distribution = result?.df == null ? "Normal estándar" : `t de Student con ${formatNumber(result.df, 5)} grados de libertad`

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Tipo de comparación" value={method} onChange={(v) => setValue("metodo", v)} options={METHODS} />
          <fieldset className="space-y-3 rounded-lg border p-3">
            <legend className="px-1 text-sm font-medium">Muestra 1</legend>
            <NumberField label="Media (x̄₁)" value={values.m1} onChange={(v) => setValue("m1", v)} error={m1.ok ? null : m1.error} />
            <div className="grid grid-cols-2 gap-3">
              <NumberField label={`Desv. típica (${sdName}₁)`} value={values.s1} onChange={(v) => setValue("s1", v)} error={s1.ok ? null : s1.error} />
              <NumberField label="Tamaño (n₁)" value={values.n1} onChange={(v) => setValue("n1", v)} error={n1.ok ? null : n1.error} />
            </div>
          </fieldset>
          <fieldset className="space-y-3 rounded-lg border p-3">
            <legend className="px-1 text-sm font-medium">Muestra 2</legend>
            <NumberField label="Media (x̄₂)" value={values.m2} onChange={(v) => setValue("m2", v)} error={m2.ok ? null : m2.error} />
            <div className="grid grid-cols-2 gap-3">
              <NumberField label={`Desv. típica (${sdName}₂)`} value={values.s2} onChange={(v) => setValue("s2", v)} error={s2.ok ? null : s2.error} />
              <NumberField label="Tamaño (n₂)" value={values.n2} onChange={(v) => setValue("n2", v)} error={n2.ok ? null : n2.error} />
            </div>
          </fieldset>
          {method !== "z" && <p className="-mt-1 text-xs text-muted-foreground">Usa la cuasidesviación típica (la que divide entre n − 1).</p>}
          <SelectField label="Hipótesis alternativa" value={alternative} onChange={(v) => setValue("alt", v)} options={ALTERNATIVES} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Diferencia en H₀ (d₀)" value={values.d0} onChange={(v) => setValue("d0", v)} error={d0.ok ? null : d0.error} hint="Casi siempre 0." />
            <NumberField label="Confianza (%)" value={values.nivel} onChange={(v) => setValue("nivel", v)} error={level.ok ? null : level.error} hint="α = 1 − confianza." />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ready ? (
        <>
          <ResultCard
            label={`Intervalo de confianza al ${formatNumber(level.value * 100)} % para μ₁ − μ₂`}
            value={`(${formatNumber(result.lower)} ; ${formatNumber(result.upper)})`}
            detail={`Diferencia observada x̄₁ − x̄₂ = ${formatNumber(result.difference)} ± ${formatNumber(result.margin)}`}
          />
          <IntervalBar
            domain={bar}
            lower={result.lower}
            upper={result.upper}
            estimate={result.difference}
            label={`Intervalo de confianza de la diferencia de medias, de ${formatNumber(result.lower, 4)} a ${formatNumber(result.upper, 4)}, con la diferencia observada ${formatNumber(result.difference, 4)}`}
          />
          <ResultCard
            peek={false}
            label={`Contraste con α = ${formatNumber(alpha)}`}
            value={result.reject ? "Se rechaza H₀" : "No se rechaza H₀"}
            detail={`p-valor = ${formatNumber(result.pValue)} ${result.reject ? "<" : "≥"} α = ${formatNumber(alpha)}`}
          />
          <StatGrid>
            <Stat label={result.kind === "z" ? "Estadístico z" : "Estadístico t"} value={formatNumber(result.statistic)} />
            <Stat label="Error típico de la diferencia" value={formatNumber(result.standardError)} />
            {result.df != null && <Stat label="Grados de libertad" value={formatNumber(result.df, 6)} />}
            <Stat label={alternative === "two" ? "Valores críticos" : "Valor crítico"} value={alternative === "two" ? `±${formatNumber(result.testCritical)}` : formatNumber(result.testCritical)} />
          </StatGrid>
          <DistributionChart
            data={{ kind: "continuous", curve, shade: result.rejection, marker: result.statistic }}
            label={`${distribution} con la región de rechazo sombreada y el estadístico ${formatNumber(result.statistic, 4)} marcado`}
          />
          <Steps>
            {steps(result, {
              m1: m1.value,
              s1: s1.value,
              n1: n1.value,
              m2: m2.value,
              s2: s2.value,
              n2: n2.value,
              d0: d0.value,
              level: level.value,
              alternative,
            }).map((line, index) => (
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

type StepInput = { m1: number; s1: number; n1: number; m2: number; s2: number; n2: number; d0: number; level: number; alternative: TwoMeansAlternative }

function steps(result: TwoMeans, input: StepInput): string[] {
  const { m1, s1, n1, m2, s2, n2, d0, level, alternative } = input
  const alpha = 1 - level
  const name = result.kind
  const n = (value: number) => texNumber(value)
  const dist = result.df == null ? "Z" : `T_{${texNumber(result.df)}}`
  const subscript = result.df == null ? "" : `${texNumber(result.df)};\\,`

  const standardError =
    result.method === "pooled"
      ? [
          `s_p=\\sqrt{\\frac{(n_1-1)s_1^2+(n_2-1)s_2^2}{n_1+n_2-2}}=\\sqrt{\\frac{${n1 - 1}\\cdot ${n(s1 * s1)}+${n2 - 1}\\cdot ${n(s2 * s2)}}{${n1 + n2 - 2}}}=${n(result.pooledSd ?? NaN)}`,
          `\\text{EE}=s_p\\sqrt{\\frac1{n_1}+\\frac1{n_2}}=${n(result.pooledSd ?? NaN)}\\sqrt{\\frac1{${n1}}+\\frac1{${n2}}}=${n(result.standardError)},\\qquad \\nu=n_1+n_2-2=${result.df}`,
        ]
      : [
          `\\text{EE}=\\sqrt{\\frac{${result.method === "z" ? "\\sigma" : "s"}_1^2}{n_1}+\\frac{${result.method === "z" ? "\\sigma" : "s"}_2^2}{n_2}}=\\sqrt{\\frac{${n(s1 * s1)}}{${n1}}+\\frac{${n(s2 * s2)}}{${n2}}}=${n(result.standardError)}${result.method === "welch" ? `,\\qquad \\nu=\\frac{\\left(\\frac{s_1^2}{n_1}+\\frac{s_2^2}{n_2}\\right)^2}{\\frac{(s_1^2/n_1)^2}{n_1-1}+\\frac{(s_2^2/n_2)^2}{n_2-1}}=${n(result.df ?? NaN)}` : ""}`,
        ]

  const critical =
    alternative === "two"
      ? `${name}_{${subscript}1-\\alpha/2}=${n(Math.abs(result.testCritical))}\\ \\Rightarrow\\ \\text{se rechaza si }|${name}|>${n(Math.abs(result.testCritical))}`
      : alternative === "less"
        ? `${name}_{${subscript}\\alpha}=${n(result.testCritical)}\\ \\Rightarrow\\ \\text{se rechaza si }${name}<${n(result.testCritical)}`
        : `${name}_{${subscript}1-\\alpha}=${n(result.testCritical)}\\ \\Rightarrow\\ \\text{se rechaza si }${name}>${n(result.testCritical)}`
  const pValue =
    alternative === "two"
      ? `p=2\\,P(${dist}\\ge |${n(result.statistic)}|)=${n(result.pValue)}`
      : alternative === "less"
        ? `p=P(${dist}\\le ${n(result.statistic)})=${n(result.pValue)}`
        : `p=P(${dist}\\ge ${n(result.statistic)})=${n(result.pValue)}`

  return [
    `\\text{Diferencia observada: }\\bar x_1-\\bar x_2=${n(m1)}-${n(m2)}=${n(result.difference)}`,
    ...standardError,
    `H_0:\\ \\mu_1-\\mu_2=${n(d0)}\\qquad H_1:\\ \\mu_1-\\mu_2 ${SIGN[alternative]} ${n(d0)}\\qquad \\alpha=${n(alpha)}`,
    `${name}=\\frac{(\\bar x_1-\\bar x_2)-d_0}{\\text{EE}}=\\frac{${n(result.difference)}-${n(d0)}}{${n(result.standardError)}}=${n(result.statistic)}`,
    critical,
    pValue,
    result.reject
      ? `\\text{Como }p<\\alpha\\text{ (y }${name}\\text{ cae en la región de rechazo): se rechaza }H_0.`
      : `\\text{Como }p\\ge\\alpha\\text{ (y }${name}\\text{ no cae en la región de rechazo): no se rechaza }H_0.`,
    `\\text{Intervalo: }(\\bar x_1-\\bar x_2)\\pm ${name}_{${subscript}1-\\alpha/2}\\,\\text{EE}=${n(result.difference)}\\pm ${n(result.intervalCritical)}\\cdot ${n(result.standardError)}=\\left(${n(result.lower)};\\ ${n(result.upper)}\\right)`,
  ]
}
