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
import { formatNumber, texNumber } from "@/lib/tools/format"
import { sampleCurve } from "@/lib/tools/stats/curve"
import { meanTest, type Alternative, type MeanTest } from "@/lib/tools/stats/inference"
import { parseIntegerIn, parseOpenProbability, parsePositive, parseReal } from "@/lib/tools/stats/inputs"
import { normalPdf } from "@/lib/tools/stats/normal"
import { studentPdf } from "@/lib/tools/stats/student"

const ALTERNATIVES = [
  { value: "two", label: "H₁: μ ≠ μ₀ (bilateral)" },
  { value: "less", label: "H₁: μ < μ₀ (cola izquierda)" },
  { value: "greater", label: "H₁: μ > μ₀ (cola derecha)" },
] as const
const SIGMA = [
  { value: "desconocida", label: "Desconocida: uso la de la muestra (s) → t de Student" },
  { value: "conocida", label: "Conocida (σ) → normal" },
] as const

const DEFAULTS = { mu0: "50", media: "52", sd: "8", n: "36", sigma: "desconocida", alt: "two", alpha: "0,05" }
const MAX_N = 1_000_000_000
const SIGN = { two: "\\ne", less: "<", greater: ">" } as const

export function MeanTestTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const sigmaKnown = values.sigma === "conocida"
  const alternative: Alternative = values.alt === "less" || values.alt === "greater" ? values.alt : "two"

  const mu0 = useMemo(() => parseReal(values.mu0, "μ₀"), [values.mu0])
  const mean = useMemo(() => parseReal(values.media, "La media"), [values.media])
  const sd = useMemo(() => parsePositive(values.sd, sigmaKnown ? "σ" : "s"), [values.sd, sigmaKnown])
  const n = useMemo(() => parseIntegerIn(values.n, "n", 2, MAX_N), [values.n])
  const alpha = useMemo(() => parseOpenProbability(values.alpha, "α"), [values.alpha])

  const result = useMemo(
    () =>
      mu0.ok && mean.ok && sd.ok && n.ok && alpha.ok
        ? meanTest({ mean: mean.value, mu0: mu0.value, sd: sd.value, n: n.value, sigmaKnown, alternative, alpha: alpha.value })
        : null,
    [mu0, mean, sd, n, alpha, sigmaKnown, alternative],
  )

  const curve = useMemo(() => {
    if (!result) return []
    const half = Math.min(10, Math.max(4, Math.abs(result.critical) * 1.4, Math.abs(result.statistic) * 1.2))
    return sampleCurve((x) => (result.df == null ? normalPdf(0, 1, x) : studentPdf(result.df, x)), -half, half)
  }, [result])

  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Valor de la hipótesis nula (μ₀)" value={values.mu0} onChange={(v) => setValue("mu0", v)} error={mu0.ok ? null : mu0.error} hint="H₀: μ = μ₀" />
          <SelectField label="Hipótesis alternativa" value={alternative} onChange={(v) => setValue("alt", v)} options={ALTERNATIVES} />
          <NumberField label="Media de la muestra (x̄)" value={values.media} onChange={(v) => setValue("media", v)} error={mean.ok ? null : mean.error} />
          <SelectField label="Desviación típica de la población" value={values.sigma} onChange={(v) => setValue("sigma", v)} options={SIGMA} />
          <NumberField
            label={sigmaKnown ? "Desviación típica de la población (σ)" : "Desviación típica de la muestra (s)"}
            value={values.sd}
            onChange={(v) => setValue("sd", v)}
            error={sd.ok ? null : sd.error}
            hint={sigmaKnown ? undefined : "La que divide entre n − 1 (cuasidesviación típica)."}
          />
          <NumberField label="Tamaño de la muestra (n)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          <NumberField label="Nivel de significación (α)" value={values.alpha} onChange={(v) => setValue("alpha", v)} error={alpha.ok ? null : alpha.error} hint="Lo habitual: 0,05 (o 0,01)." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {result && mu0.ok && mean.ok && sd.ok && n.ok && alpha.ok ? (
        <>
          <ResultCard
            label={`Decisión con α = ${formatNumber(alpha.value)}`}
            value={result.reject ? "Se rechaza H₀" : "No se rechaza H₀"}
            detail={`p-valor = ${formatNumber(result.pValue)} ${result.reject ? "<" : "≥"} α = ${formatNumber(alpha.value)}`}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Stat label={result.kind === "z" ? "Estadístico z" : `Estadístico t (${result.df} g. l.)`} value={formatNumber(result.statistic)} />
            <Stat label="p-valor" value={formatNumber(result.pValue)} />
            <Stat label={alternative === "two" ? "Valores críticos" : "Valor crítico"} value={alternative === "two" ? `±${formatNumber(result.critical)}` : formatNumber(result.critical)} />
            <Stat label="Error típico" value={formatNumber(result.standardError)} />
          </div>
          <DistributionChart
            data={{ kind: "continuous", curve, shade: result.rejection, marker: result.statistic }}
            label={`${result.df == null ? "Normal estándar" : `t de Student con ${result.df} grados de libertad`} con la región de rechazo sombreada y el estadístico ${formatNumber(result.statistic, 4)} marcado`}
          />
          <Steps>
            {steps(result, mu0.value, mean.value, sd.value, n.value, alpha.value, alternative).map((line, index) => (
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

function steps(result: MeanTest, mu0: number, mean: number, sd: number, n: number, alpha: number, alternative: Alternative): string[] {
  const name = result.kind
  const sigma = result.kind === "z" ? "\\sigma" : "s"
  const dist = result.df == null ? "Z" : `T_{${result.df}}`
  const crit =
    alternative === "two"
      ? `${name}_{${result.df == null ? "" : `${result.df};\\,`}1-\\alpha/2}=${texNumber(Math.abs(result.critical))}\\ \\Rightarrow\\ \\text{se rechaza si }|${name}|>${texNumber(Math.abs(result.critical))}`
      : alternative === "less"
        ? `${name}_{${result.df == null ? "" : `${result.df};\\,`}\\alpha}=${texNumber(result.critical)}\\ \\Rightarrow\\ \\text{se rechaza si }${name}<${texNumber(result.critical)}`
        : `${name}_{${result.df == null ? "" : `${result.df};\\,`}1-\\alpha}=${texNumber(result.critical)}\\ \\Rightarrow\\ \\text{se rechaza si }${name}>${texNumber(result.critical)}`
  const pValue =
    alternative === "two"
      ? `p=2\\,P(${dist}\\ge |${texNumber(result.statistic)}|)=${texNumber(result.pValue)}`
      : alternative === "less"
        ? `p=P(${dist}\\le ${texNumber(result.statistic)})=${texNumber(result.pValue)}`
        : `p=P(${dist}\\ge ${texNumber(result.statistic)})=${texNumber(result.pValue)}`
  return [
    `H_0:\\ \\mu=${texNumber(mu0)}\\qquad H_1:\\ \\mu ${SIGN[alternative]} ${texNumber(mu0)}\\qquad \\alpha=${texNumber(alpha)}`,
    `${name}=\\frac{\\bar x-\\mu_0}{${sigma}/\\sqrt n}=\\frac{${texNumber(mean)}-${texNumber(mu0)}}{${texNumber(sd)}/\\sqrt{${n}}}=${texNumber(result.statistic)}`,
    crit,
    pValue,
    result.reject
      ? `\\text{Como }p<\\alpha\\text{ (y }${name}\\text{ cae en la región de rechazo): se rechaza }H_0.`
      : `\\text{Como }p\\ge\\alpha\\text{ (y }${name}\\text{ no cae en la región de rechazo): no se rechaza }H_0.`,
  ]
}
