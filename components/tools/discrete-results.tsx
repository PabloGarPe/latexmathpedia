"use client"

import { useMemo } from "react"
import { DataTable } from "@/components/tools/data-table"
import { DistributionChart } from "@/components/tools/distribution-chart"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { formatNumber, formatPercent } from "@/lib/tools/format"
import type { DiscreteQuery } from "@/lib/tools/stats/binomial"
import { discreteWindow, queryRange, queryTex } from "@/lib/tools/stats/discrete-form"
import { discreteSteps } from "@/lib/tools/stats/steps"

const TABLE_ROWS = 41
const CHART_BARS = 160

// Resultados de una distribución discreta (binomial, Poisson): la probabilidad pedida, media y
// varianza, gráfico de barras con la zona calculada, tabla y pasos. Cada distribución aporta sus
// funciones y fórmulas; esto es común.
export function DiscreteResults({
  query,
  probability,
  min = 0,
  max,
  mean,
  variance,
  pmf,
  rangeProbability,
  general,
  substituted,
  chartLabel,
}: {
  query: DiscreteQuery
  probability: number
  // Primer valor posible de la variable (1 o r al contar ensayos).
  min?: number
  max: number
  mean: number
  variance: number
  pmf: (k: number) => number
  rangeProbability: (lo: number, hi: number) => number
  general: string
  substituted: (k: number) => string
  chartLabel: string
}) {
  const sd = Math.sqrt(variance)
  const [first, hi] = queryRange(query, max)
  const lo = Math.max(min, first)
  const focus = Number.isFinite(hi) ? (lo + hi) / 2 : lo

  const chart = useMemo(() => {
    const [start, to] = discreteWindow({ max, mean, sd, focus: mean, limit: CHART_BARS })
    const from = Math.max(min, start)
    const bars = []
    for (let k = from; k <= to; k++) bars.push({ x: k, y: pmf(k), active: k >= lo && k <= hi })
    return bars
  }, [min, max, mean, sd, pmf, lo, hi])

  const table = useMemo(() => {
    const [start, to] = discreteWindow({ max, mean, sd, focus, limit: TABLE_ROWS })
    const from = Math.max(min, start)
    const rows = []
    for (let k = from; k <= to; k++) {
      rows.push({
        key: k,
        highlighted: k >= lo && k <= hi,
        cells: [k, formatNumber(pmf(k)), formatNumber(rangeProbability(0, k)), formatNumber(rangeProbability(k, max))],
      })
    }
    return { rows, from, to }
  }, [min, max, mean, sd, focus, pmf, rangeProbability, lo, hi])

  const steps = useMemo(
    () => discreteSteps({ query, probability, min, max, pmf, rangeProbability, general, substituted }),
    [query, probability, min, max, pmf, rangeProbability, general, substituted],
  )

  return (
    <>
      <ResultCard
        label={<MathBlock tex={queryTex(query)} display={false} />}
        value={formatNumber(probability)}
        detail={`Equivale a un ${formatPercent(probability)}`}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Media" value={formatNumber(mean)} />
        <Stat label="Varianza" value={formatNumber(variance)} />
        <Stat label="Desviación típica" value={formatNumber(sd)} />
      </div>
      <DistributionChart data={{ kind: "discrete", bars: chart }} label={chartLabel} />
      <Steps>
        {steps.map((line, index) => (
          <MathBlock key={index} tex={line} />
        ))}
      </Steps>
      <DataTable
        caption={`Valores de k = ${table.from} a ${table.to}. En color, los que entran en el cálculo.`}
        columns={["k", "P(X = k)", "P(X ≤ k)", "P(X ≥ k)"]}
        rows={table.rows}
      />
    </>
  )
}
