"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { PlotChart, type PlotSeries } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { parseIntegerIn, parsePositive, parseReal } from "@/lib/tools/stats/inputs"
import { power, powerCurve, pValue, sampleSizeForPower, type Alternative } from "@/lib/tools/stats/power"

const ALTERNATIVES = [
  { value: "greater", label: "H₁: μ > μ₀ (unilateral derecha)" },
  { value: "less", label: "H₁: μ < μ₀ (unilateral izquierda)" },
  { value: "two", label: "H₁: μ ≠ μ₀ (bilateral)" },
] as const

const DEFAULTS = { alt: "greater", mu0: "0", mu1: "0,5", sigma: "1", n: "25", alpha: "0,05", target: "0,8", obs: "" }
const f = formatNumber

export function TestPowerTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const alternative = (ALTERNATIVES.some((a) => a.value === values.alt) ? values.alt : "greater") as Alternative
  const mu0 = parseReal(values.mu0, "μ₀")
  const mu1 = parseReal(values.mu1, "μ₁")
  const sigma = parsePositive(values.sigma, "σ")
  const n = parseIntegerIn(values.n, "n", 1, 1_000_000)
  const alphaValue = Number(values.alpha.replace(",", "."))
  const target = parsePositive(values.target, "La potencia deseada")
  const observed = values.obs.trim() === "" ? null : parseReal(values.obs, "La media observada")
  const first = [mu0, mu1, sigma, n].find((x) => !x.ok)
  const valid = mu0.ok && mu1.ok && sigma.ok && n.ok && alphaValue > 0 && alphaValue < 1

  const input = valid ? { mu0: mu0.value, mu1: mu1.value, sigma: sigma.value, n: n.value, alpha: alphaValue, alternative } : null
  const result = input ? power(input) : null
  const series = useMemo<PlotSeries[]>(() => {
    if (!input) return []
    const span = Math.max(3.5 * (input.sigma / Math.sqrt(input.n)), Math.abs(input.mu1 - input.mu0) * 1.6)
    return [
      { label: "Función de potencia", points: powerCurve(input, input.mu0 - span, input.mu0 + span), className: "stroke-primary fill-primary" },
      { label: "Valor de μ₁", points: [{ x: input.mu1, y: power(input).power }], className: "stroke-amber-600 fill-amber-600", dots: true },
    ]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values.mu0, values.mu1, values.sigma, values.n, values.alpha, alternative])
  const needed = input && target.ok && target.value < 1 ? sampleSizeForPower({ mu0: input.mu0, mu1: input.mu1, sigma: input.sigma, alpha: input.alpha, alternative }, target.value) : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Hipótesis alternativa" value={alternative} onChange={(v) => setValue("alt", v)} options={ALTERNATIVES} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Media bajo H₀ (μ₀)" value={values.mu0} onChange={(v) => setValue("mu0", v)} error={mu0.ok ? null : mu0.error} />
            <NumberField label="Media bajo H₁ (μ₁)" value={values.mu1} onChange={(v) => setValue("mu1", v)} error={mu1.ok ? null : mu1.error} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Desviación σ (conocida)" value={values.sigma} onChange={(v) => setValue("sigma", v)} error={sigma.ok ? null : sigma.error} />
            <NumberField label="Tamaño n" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          </div>
          <NumberField label="Nivel de significación α" value={values.alpha} onChange={(v) => setValue("alpha", v)} error={alphaValue > 0 && alphaValue < 1 ? null : "α entre 0 y 1."} />
          <NumberField label="Potencia deseada" value={values.target} onChange={(v) => setValue("target", v)} error={target.ok && target.value < 1 ? null : "Entre 0 y 1."} />
          <NumberField label="Media observada (opcional, para el p-valor)" value={values.obs} onChange={(v) => setValue("obs", v)} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!result || !input ? (
        <InvalidNotice>{first && !first.ok ? first.error : "Revisa α."}</InvalidNotice>
      ) : (
        <>
          <ResultCard
            label="Potencia 1 − β en μ = μ₁"
            statement={<span className="font-mono text-sm">{`Se rechaza H₀ si ${result.upper != null ? `X̄ > ${f(result.upper)}` : ""}${result.upper != null && result.lower != null ? " o " : ""}${result.lower != null ? `X̄ < ${f(result.lower)}` : ""}`}</span>}
            value={f(result.power)}
            detail={`β = P(error de tipo II) = ${f(result.beta)}. Error estándar σ/√n = ${f(result.standardError)}.`}
          />
          <StatGrid>
            <Stat label="Tamaño real (= α)" value={f(result.size)} />
            <Stat label="Potencia (1 − β)" value={f(result.power)} />
            <Stat label={`n para potencia ${f(target.ok ? target.value : 0)}`} value={needed == null ? "—" : String(needed)} />
            {observed?.ok && <Stat label="p-valor" value={f(pValue(input, observed.value))} />}
          </StatGrid>
          <PlotChart series={series} label="Función de potencia del contraste" xLabel="μ verdadera" window={{ x: undefined, y: [0, 1] }} />
          {alternative !== "two" && <Callout>Con hipótesis simple H₁: μ = μ₁, esta región crítica es la del lema de Neyman-Pearson: el test más potente de tamaño α.</Callout>}
        </>
      )}
    </ToolLayout>
  )
}
