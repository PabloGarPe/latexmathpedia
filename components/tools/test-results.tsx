"use client"

import { DistributionChart } from "@/components/tools/distribution-chart"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { formatNumber, texNumber } from "@/lib/tools/format"
import type { TestOutcome } from "@/lib/tools/stats/hypothesis"

// Resultado de un contraste: decisión, estadístico, p-valor, valores críticos, la región de rechazo
// dibujada sobre la distribución del estadístico y los pasos.
export function TestResults({
  outcome,
  alpha,
  statisticLabel,
  extra = [],
  curve,
  distributionName,
  steps,
  warning,
  children,
}: {
  outcome: TestOutcome
  alpha: number
  statisticLabel: string
  extra?: { label: string; value: string }[]
  // Densidad del estadístico en el tramo que se dibuja.
  curve: { x: number; y: number }[]
  distributionName: string
  // Planteamiento y cálculo en LaTeX; la regla de decisión se añade aquí.
  steps: string[]
  // Aviso cuando la aproximación no es fiable.
  warning?: string | null
  children?: React.ReactNode
}) {
  return (
    <>
      <ResultCard
        label={`Decisión con α = ${formatNumber(alpha)}`}
        value={outcome.reject ? "Se rechaza H₀" : "No se rechaza H₀"}
        detail={`p-valor = ${formatNumber(outcome.pValue)} ${outcome.reject ? "<" : "≥"} α = ${formatNumber(alpha)}`}
      />
      {warning && <p className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm">{warning}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label={statisticLabel} value={formatNumber(outcome.statistic)} />
        <Stat label="p-valor" value={formatNumber(outcome.pValue)} />
        <Stat
          label={outcome.critical.length > 1 ? "Valores críticos" : "Valor crítico"}
          value={outcome.critical.map((value) => formatNumber(value)).join(" y ")}
        />
        {extra.map((item) => (
          <Stat key={item.label} label={item.label} value={item.value} />
        ))}
      </div>
      <DistributionChart
        data={{ kind: "continuous", curve, shade: outcome.rejection, marker: outcome.statistic }}
        label={`${distributionName} con la región de rechazo sombreada y el estadístico ${formatNumber(outcome.statistic, 4)} marcado`}
      />
      <Steps>
        {[
          ...steps,
          outcome.reject
            ? `p=${texNumber(outcome.pValue)}<\\alpha=${texNumber(alpha)}\\ \\Rightarrow\\ \\text{se rechaza }H_0`
            : `p=${texNumber(outcome.pValue)}\\ge\\alpha=${texNumber(alpha)}\\ \\Rightarrow\\ \\text{no se rechaza }H_0`,
        ].map((line, index) => (
          <MathBlock key={index} tex={line} />
        ))}
      </Steps>
      {children}
    </>
  )
}
