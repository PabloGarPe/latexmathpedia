"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { TestResults } from "@/components/tools/test-results"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { sampleCurve } from "@/lib/tools/stats/curve"
import { proportionTest, twoProportionsTest } from "@/lib/tools/stats/hypothesis"
import type { Alternative } from "@/lib/tools/stats/inference"
import { parseIntegerIn, parseOpenProbability } from "@/lib/tools/stats/inputs"
import { normalPdf } from "@/lib/tools/stats/normal"

const SAMPLES = [
  { value: "una", label: "Una muestra frente a p₀" },
  { value: "dos", label: "Comparar dos muestras" },
] as const

const DEFAULTS = { muestras: "una", x: "60", n: "100", x2: "30", n2: "90", p0: "0,5", alt: "two", alpha: "0,05" }
const MAX_N = 1_000_000_000
const SIGN = { two: "\\ne", less: "<", greater: ">" } as const

const curveFor = (statistic: number) => {
  const half = Math.min(10, Math.max(4, Math.abs(statistic) * 1.2))
  return sampleCurve((x) => normalPdf(0, 1, x), -half, half)
}

export function ProportionTestTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const two = values.muestras === "dos"
  const alternative: Alternative = values.alt === "less" || values.alt === "greater" ? values.alt : "two"

  const n = parseIntegerIn(values.n, two ? "n₁" : "n", 1, MAX_N)
  const x = parseIntegerIn(values.x, two ? "x₁" : "x", 0, n.ok ? n.value : MAX_N)
  const n2 = parseIntegerIn(values.n2, "n₂", 1, MAX_N)
  const x2 = parseIntegerIn(values.x2, "x₂", 0, n2.ok ? n2.value : MAX_N)
  const p0 = parseOpenProbability(values.p0, "p₀")
  const alpha = parseOpenProbability(values.alpha, "α")

  const left = two ? "p₁ − p₂" : "p"
  const right = two ? "0" : "p₀"
  const alternatives = [
    { value: "two" as const, label: `H₁: ${left} ≠ ${right} (bilateral)` },
    { value: "less" as const, label: `H₁: ${left} < ${right} (cola izquierda)` },
    { value: "greater" as const, label: `H₁: ${left} > ${right} (cola derecha)` },
  ]

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Tipo de contraste" value={two ? "dos" : "una"} onChange={(v) => setValue("muestras", v)} options={SAMPLES} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label={two ? "Éxitos (x₁)" : "Éxitos (x)"} value={values.x} onChange={(v) => setValue("x", v)} error={x.ok ? null : x.error} />
            <NumberField label={two ? "Tamaño (n₁)" : "Tamaño (n)"} value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
            {two && (
              <>
                <NumberField label="Éxitos (x₂)" value={values.x2} onChange={(v) => setValue("x2", v)} error={x2.ok ? null : x2.error} />
                <NumberField label="Tamaño (n₂)" value={values.n2} onChange={(v) => setValue("n2", v)} error={n2.ok ? null : n2.error} />
              </>
            )}
          </div>
          {!two && <NumberField label="Proporción de la hipótesis nula (p₀)" value={values.p0} onChange={(v) => setValue("p0", v)} error={p0.ok ? null : p0.error} />}
          <SelectField label="Hipótesis alternativa" value={alternative} onChange={(v) => setValue("alt", v)} options={alternatives} />
          <NumberField label="Nivel de significación (α)" value={values.alpha} onChange={(v) => setValue("alpha", v)} error={alpha.ok ? null : alpha.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!(x.ok && n.ok && alpha.ok) || (two ? !(x2.ok && n2.ok) : !p0.ok) ? (
        <InvalidNotice />
      ) : two && x2.ok && n2.ok ? (
        (() => {
          const result = twoProportionsTest({ successes1: x.value, n1: n.value, successes2: x2.value, n2: n2.value, alternative, alpha: alpha.value })
          return (
            <TestResults
              outcome={result}
              alpha={alpha.value}
              statisticLabel="Estadístico z"
              extra={[
                { label: "Proporciones muestrales", value: `${formatNumber(result.p1, 4)} y ${formatNumber(result.p2, 4)}` },
              ]}
              curve={curveFor(result.statistic)}
              distributionName="Normal estándar"
              warning={result.normalApproximationOk ? null : "Las muestras son pequeñas para la aproximación normal: toma el resultado con reservas."}
              steps={[
                `H_0:\\ p_1=p_2\\qquad H_1:\\ p_1 ${SIGN[alternative]} p_2`,
                `\\hat p_1=\\frac{${x.value}}{${n.value}}=${texNumber(result.p1)},\\quad \\hat p_2=\\frac{${x2.value}}{${n2.value}}=${texNumber(result.p2)},\\quad \\hat p=\\frac{${x.value + x2.value}}{${n.value + n2.value}}=${texNumber(result.pooled)}`,
                `z=\\frac{\\hat p_1-\\hat p_2}{\\sqrt{\\hat p(1-\\hat p)\\left(\\frac1{n_1}+\\frac1{n_2}\\right)}}=${texNumber(result.statistic)}`,
              ]}
            />
          )
        })()
      ) : p0.ok ? (
        (() => {
          const result = proportionTest({ successes: x.value, n: n.value, p0: p0.value, alternative, alpha: alpha.value })
          return (
            <TestResults
              outcome={result}
              alpha={alpha.value}
              statisticLabel="Estadístico z"
              extra={[{ label: "Proporción muestral", value: formatNumber(result.proportion) }]}
              curve={curveFor(result.statistic)}
              distributionName="Normal estándar"
              warning={result.normalApproximationOk ? null : "np₀ o n(1 − p₀) es menor que 5: la aproximación normal no es fiable."}
              steps={[
                `H_0:\\ p=${texNumber(p0.value)}\\qquad H_1:\\ p ${SIGN[alternative]} ${texNumber(p0.value)}`,
                `\\hat p=\\frac{${x.value}}{${n.value}}=${texNumber(result.proportion)}`,
                `z=\\frac{\\hat p-p_0}{\\sqrt{p_0(1-p_0)/n}}=\\frac{${texNumber(result.proportion)}-${texNumber(p0.value)}}{${texNumber(result.standardError)}}=${texNumber(result.statistic)}`,
              ]}
            />
          )
        })()
      ) : null}
    </ToolLayout>
  )
}
