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
import { chiSquarePdf } from "@/lib/tools/stats/chi-square"
import { sampleCurve } from "@/lib/tools/stats/curve"
import { parseConfidence, parseIntegerIn, parsePositive } from "@/lib/tools/stats/inputs"
import { varianceInterval, type VarianceInterval } from "@/lib/tools/stats/variance"

const DATA = [
  { value: "var", label: "Cuasivarianza de la muestra (s²)" },
  { value: "sd", label: "Cuasidesviación típica de la muestra (s)" },
] as const

const DEFAULTS = { dato: "var", s: "16", n: "25", nivel: "95" }
const MAX_N = 1_000_000

export function VarianceIntervalTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const isSd = values.dato === "sd"

  const spread = useMemo(() => parsePositive(values.s, isSd ? "s" : "s²"), [values.s, isSd])
  const n = useMemo(() => parseIntegerIn(values.n, "n", 2, MAX_N), [values.n])
  const level = useMemo(() => parseConfidence(values.nivel), [values.nivel])

  const variance = spread.ok ? (isSd ? spread.value ** 2 : spread.value) : null
  const result = useMemo(
    () => (variance != null && n.ok && level.ok ? varianceInterval({ variance, n: n.value, confidence: level.value }) : null),
    [variance, n, level],
  )

  const curve = useMemo(() => {
    if (!result) return []
    const to = Math.max(result.df + 4.5 * Math.sqrt(2 * result.df), result.chiUpper * 1.2)
    return sampleCurve((x) => chiSquarePdf(result.df, x), result.df === 1 ? to / 400 : 0, to)
  }, [result])

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Dato de la muestra" value={isSd ? "sd" : "var"} onChange={(v) => setValue("dato", v)} options={DATA} />
          <NumberField
            label={isSd ? "Cuasidesviación típica (s)" : "Cuasivarianza (s²)"}
            value={values.s}
            onChange={(v) => setValue("s", v)}
            error={spread.ok ? null : spread.error}
            hint="La que divide entre n − 1."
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
      {result && level.ok ? (
        <>
          <ResultCard
            label={`Intervalo de confianza al ${formatNumber(level.value * 100)} % para la varianza σ²`}
            value={`(${formatNumber(result.varianceLower)} ; ${formatNumber(result.varianceUpper)})`}
            detail={`Para la desviación típica σ: (${formatNumber(result.sdLower)} ; ${formatNumber(result.sdUpper)})`}
          />
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Grados de libertad" value={String(result.df)} />
            <Stat label="χ² inferior (α/2)" value={formatNumber(result.chiLower)} />
            <Stat label="χ² superior (1 − α/2)" value={formatNumber(result.chiUpper)} />
          </div>
          <DistributionChart
            data={{ kind: "continuous", curve, shade: [result.chiLower, result.chiUpper] }}
            label={`Curva de la χ² con ${result.df} grados de libertad: la zona central de probabilidad ${formatNumber(level.value, 4)}, entre ${formatNumber(result.chiLower, 4)} y ${formatNumber(result.chiUpper, 4)}`}
          />
          <Steps>
            {steps(result, level.value).map((line, index) => (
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

function steps(result: VarianceInterval, level: number): string[] {
  const alpha = 1 - level
  const df = result.df
  return [
    `1-\\alpha=${texNumber(level)}\\ \\Rightarrow\\ \\alpha=${texNumber(alpha)},\\qquad n-1=${df}`,
    `\\chi^2_{${df};\\,\\alpha/2}=\\chi^2_{${df};\\,${texNumber(alpha / 2)}}=${texNumber(result.chiLower)},\\qquad \\chi^2_{${df};\\,1-\\alpha/2}=\\chi^2_{${df};\\,${texNumber(1 - alpha / 2)}}=${texNumber(result.chiUpper)}`,
    `\\sigma^2\\in\\left(\\frac{(n-1)s^2}{\\chi^2_{1-\\alpha/2}},\\ \\frac{(n-1)s^2}{\\chi^2_{\\alpha/2}}\\right)=\\left(\\frac{${df}\\cdot ${texNumber(result.variance)}}{${texNumber(result.chiUpper)}},\\ \\frac{${df}\\cdot ${texNumber(result.variance)}}{${texNumber(result.chiLower)}}\\right)=\\left(${texNumber(result.varianceLower)};\\ ${texNumber(result.varianceUpper)}\\right)`,
    `\\sigma\\in\\left(\\sqrt{${texNumber(result.varianceLower)}},\\ \\sqrt{${texNumber(result.varianceUpper)}}\\right)=\\left(${texNumber(result.sdLower)};\\ ${texNumber(result.sdUpper)}\\right)`,
  ]
}
