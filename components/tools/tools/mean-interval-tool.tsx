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
import { meanInterval, type MeanInterval } from "@/lib/tools/stats/inference"
import { parseConfidence, parseIntegerIn, parsePositive, parseReal } from "@/lib/tools/stats/inputs"
import { normalPdf } from "@/lib/tools/stats/normal"
import { studentPdf } from "@/lib/tools/stats/student"

const SIGMA = [
  { value: "desconocida", label: "Desconocida: uso la de la muestra (s) → t de Student" },
  { value: "conocida", label: "Conocida (σ) → normal" },
] as const

const DEFAULTS = { media: "50", sd: "10", n: "25", sigma: "desconocida", nivel: "95" }
const MAX_N = 1_000_000_000

export function MeanIntervalTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const sigmaKnown = values.sigma === "conocida"

  const mean = useMemo(() => parseReal(values.media, "La media"), [values.media])
  const sd = useMemo(() => parsePositive(values.sd, sigmaKnown ? "σ" : "s"), [values.sd, sigmaKnown])
  const n = useMemo(() => parseIntegerIn(values.n, "n", 2, MAX_N), [values.n])
  const level = useMemo(() => parseConfidence(values.nivel), [values.nivel])

  const result = useMemo(
    () =>
      mean.ok && sd.ok && n.ok && level.ok
        ? meanInterval({ mean: mean.value, sd: sd.value, n: n.value, confidence: level.value, sigmaKnown })
        : null,
    [mean, sd, n, level, sigmaKnown],
  )

  const curve = useMemo(() => {
    if (!result) return []
    const half = Math.min(10, Math.max(4, result.critical * 1.4))
    return sampleCurve((x) => (result.df == null ? normalPdf(0, 1, x) : studentPdf(result.df, x)), -half, half)
  }, [result])

  return (
    <ToolLayout
      inputs={
        <>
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
          <NumberField
            label="Nivel de confianza (%)"
            value={values.nivel}
            onChange={(v) => setValue("nivel", v)}
            error={level.ok ? null : level.error}
            hint="95, 99… o en tanto por uno: 0,95."
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {result && mean.ok && sd.ok && n.ok && level.ok ? (
        <>
          <ResultCard
            label={`Intervalo de confianza al ${formatNumber(level.value * 100)} % para la media`}
            value={`(${formatNumber(result.lower)} ; ${formatNumber(result.upper)})`}
            detail={`x̄ ± margen de error = ${formatNumber(mean.value)} ± ${formatNumber(result.margin)}`}
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Margen de error" value={formatNumber(result.margin)} />
            <Stat label="Error típico (s/√n)" value={formatNumber(result.standardError)} />
            <Stat label={result.df == null ? "Valor crítico z" : `Valor crítico t (${result.df} g. l.)`} value={formatNumber(result.critical)} />
          </div>
          <DistributionChart
            data={{ kind: "continuous", curve, shade: [-result.critical, result.critical], marker: 0 }}
            label={`${result.df == null ? "Normal estándar" : `t de Student con ${result.df} grados de libertad`}: la zona central de probabilidad ${formatNumber(level.value, 4)}, entre −${formatNumber(result.critical, 4)} y ${formatNumber(result.critical, 4)}`}
          />
          <Steps>
            {steps(result, mean.value, sd.value, n.value, level.value).map((line, index) => (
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

function steps(result: MeanInterval, mean: number, sd: number, n: number, level: number): string[] {
  const alpha = 1 - level
  const sigma = result.df == null ? "\\sigma" : "s"
  const critical =
    result.df == null
      ? `z_{1-\\alpha/2}=z_{${texNumber(1 - alpha / 2)}}=${texNumber(result.critical)}`
      : `t_{n-1;\\,1-\\alpha/2}=t_{${result.df};\\,${texNumber(1 - alpha / 2)}}=${texNumber(result.critical)}`
  return [
    `1-\\alpha=${texNumber(level)}\\ \\Rightarrow\\ \\alpha=${texNumber(alpha)},\\qquad ${critical}`,
    `\\text{Error típico}=\\frac{${sigma}}{\\sqrt n}=\\frac{${texNumber(sd)}}{\\sqrt{${n}}}=${texNumber(result.standardError)}`,
    `\\text{Margen de error}=${result.df == null ? "z" : "t"}\\cdot\\frac{${sigma}}{\\sqrt n}=${texNumber(result.critical)}\\cdot ${texNumber(result.standardError)}=${texNumber(result.margin)}`,
    `\\bar x\\pm\\text{margen}=${texNumber(mean)}\\pm ${texNumber(result.margin)}=\\left(${texNumber(result.lower)};\\ ${texNumber(result.upper)}\\right)`,
  ]
}
