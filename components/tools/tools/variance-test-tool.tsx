"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { TestResults } from "@/components/tools/test-results"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { texNumber } from "@/lib/tools/format"
import { CHI_SQUARE_MAX_DF, chiSquarePdf } from "@/lib/tools/stats/chi-square"
import { sampleCurve } from "@/lib/tools/stats/curve"
import { varianceTest } from "@/lib/tools/stats/hypothesis"
import type { Alternative } from "@/lib/tools/stats/inference"
import { parseIntegerIn, parseOpenProbability, parsePositive } from "@/lib/tools/stats/inputs"

const DATA = [
  { value: "s", label: "La cuasidesviación típica (s)" },
  { value: "s2", label: "La cuasivarianza (s²)" },
] as const
const ALTERNATIVES = [
  { value: "two", label: "H₁: σ² ≠ σ₀² (bilateral)" },
  { value: "less", label: "H₁: σ² < σ₀² (cola izquierda)" },
  { value: "greater", label: "H₁: σ² > σ₀² (cola derecha)" },
] as const

const DEFAULTS = { dato: "s2", s: "30", sigma0: "20", n: "20", alt: "greater", alpha: "0,05" }
const SIGN = { two: "\\ne", less: "<", greater: ">" } as const

export function VarianceTestTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const squared = values.dato !== "s"
  const alternative: Alternative = values.alt === "less" || values.alt === "greater" ? values.alt : "two"

  const s = parsePositive(values.s, squared ? "s²" : "s")
  const sigma0 = parsePositive(values.sigma0, squared ? "σ₀²" : "σ₀")
  const n = parseIntegerIn(values.n, "n", 2, CHI_SQUARE_MAX_DF)
  const alpha = parseOpenProbability(values.alpha, "α")
  const ready = s.ok && sigma0.ok && n.ok && alpha.ok

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Dato de dispersión" value={squared ? "s2" : "s"} onChange={(v) => setValue("dato", v)} options={DATA} />
          <NumberField label={squared ? "Cuasivarianza de la muestra (s²)" : "Cuasidesviación de la muestra (s)"} value={values.s} onChange={(v) => setValue("s", v)} error={s.ok ? null : s.error} />
          <NumberField label={squared ? "Varianza en H₀ (σ₀²)" : "Desviación típica en H₀ (σ₀)"} value={values.sigma0} onChange={(v) => setValue("sigma0", v)} error={sigma0.ok ? null : sigma0.error} />
          <NumberField label="Tamaño de la muestra (n)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          <SelectField label="Hipótesis alternativa" value={alternative} onChange={(v) => setValue("alt", v)} options={ALTERNATIVES} />
          <NumberField label="Nivel de significación (α)" value={values.alpha} onChange={(v) => setValue("alpha", v)} error={alpha.ok ? null : alpha.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ready ? (
        (() => {
          const variance = squared ? s.value : s.value ** 2
          const sigma0Squared = squared ? sigma0.value : sigma0.value ** 2
          const result = varianceTest({ variance, sigma0Squared, n: n.value, alternative, alpha: alpha.value })
          const to = Math.max(result.df + 4.5 * Math.sqrt(2 * result.df), result.statistic * 1.2, ...result.critical.map((value) => value * 1.25))
          return (
            <TestResults
              outcome={result}
              alpha={alpha.value}
              statisticLabel={`Estadístico χ² (${result.df} g. l.)`}
              curve={sampleCurve((x) => chiSquarePdf(result.df, x), result.df === 1 ? to / 400 : 0, to, 240)}
              distributionName={`χ² con ${result.df} grados de libertad`}
              steps={[
                `H_0:\\ \\sigma^2=${texNumber(sigma0Squared)}\\qquad H_1:\\ \\sigma^2 ${SIGN[alternative]} ${texNumber(sigma0Squared)}`,
                `\\chi^2=\\frac{(n-1)s^2}{\\sigma_0^2}=\\frac{${result.df}\\cdot ${texNumber(variance)}}{${texNumber(sigma0Squared)}}=${texNumber(result.statistic)}`,
              ]}
            />
          )
        })()
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}
