"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { DistributionChart } from "@/components/tools/distribution-chart"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, formatPercent, texNumber } from "@/lib/tools/format"
import { approximations, type Approximation } from "@/lib/tools/stats/approximations"
import { BINOMIAL_MAX_N, binomialPmf, type DiscreteQuery } from "@/lib/tools/stats/binomial"
import { buildDiscreteQuery, DISCRETE_MODES, discreteWindow, isDiscreteMode, parseCount, queryRange, queryTex } from "@/lib/tools/stats/discrete-form"
import { parseReal } from "@/lib/tools/stats/inputs"
import { normalPdf } from "@/lib/tools/stats/normal"

const DEFAULTS = { n: "40", p: "0,3", modo: "le", k: "10", a: "9", b: "15" }

export function ApproximationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = isDiscreteMode(values.modo) ? values.modo : "le"

  const n = parseCount(values.n, BINOMIAL_MAX_N, "n")
  const size = n.ok && n.value < 1 ? { ok: false as const, error: "n tiene que ser al menos 1." } : n
  const real = parseReal(values.p, "p")
  const p = real.ok && !(real.value > 0 && real.value < 1) ? { ok: false as const, error: "p es una probabilidad entre 0 y 1, sin incluirlos." } : real
  const query = buildDiscreteQuery(mode, values.k, values.a, values.b, size.ok ? size.value : BINOMIAL_MAX_N)

  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Número de pruebas (n)" value={values.n} onChange={(v) => setValue("n", v)} error={size.ok ? null : size.error} />
          <NumberField label="Probabilidad de éxito (p)" value={values.p} onChange={(v) => setValue("p", v)} error={p.ok ? null : p.error} hint="Decimal o fracción." />
          <SelectField label="Calcular" value={mode} onChange={(v) => setValue("modo", v)} options={DISCRETE_MODES} />
          {mode === "between" ? (
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="a" value={values.a} onChange={(v) => setValue("a", v)} error={!query.ok && query.error.startsWith("a") ? query.error : null} />
              <NumberField label="b" value={values.b} onChange={(v) => setValue("b", v)} error={!query.ok && query.error.startsWith("b") ? query.error : null} />
            </div>
          ) : (
            <NumberField label="Valor de k" value={values.k} onChange={(v) => setValue("k", v)} error={query.ok ? null : query.error} />
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {size.ok && p.ok && query.ok ? <Results n={size.value} p={p.value} query={query.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ n, p, query }: { n: number; p: number; query: DiscreteQuery }) {
  const result = approximations(n, p, query)
  const [lo, hi] = queryRange(query, n)
  const [from, to] = discreteWindow({ max: n, mean: result.mean, sd: result.sd, focus: result.mean, limit: 120 })
  const bars = []
  const line = []
  for (let k = from; k <= to; k++) {
    bars.push({ x: k, y: binomialPmf(n, p, k), active: k >= lo && k <= hi })
    line.push(normalPdf(result.mean, result.sd, k))
  }

  const row = (key: string, name: string, approximation: Approximation, ok: boolean) => ({
    key,
    cells: [
      ok ? name : `${name} (poco fiable)`,
      formatNumber(approximation.value),
      formatNumber(approximation.error, 3),
      approximation.relativeError == null ? "—" : formatPercent(approximation.relativeError, 3),
    ],
  })

  return (
    <>
      <ResultCard
        label={<MathBlock tex={`${queryTex(query)}\\ \\text{(exacta)}`} display={false} />}
        value={formatNumber(result.exact)}
        detail={`Normal con corrección por continuidad: ${formatNumber(result.corrected.value)}`}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Stat label="np y n(1 − p) ≥ 5 (normal)" value={`${formatNumber(n * p)} y ${formatNumber(n * (1 - p))}: ${result.normalOk ? "se cumple" : "no se cumple"}`} />
        <Stat label="n ≥ 30 y p ≤ 0,1 (Poisson)" value={result.poissonOk ? "se cumple" : "no se cumple"} />
      </div>
      <DataTable
        caption="Cada aproximación frente al valor exacto de la binomial"
        columns={["Método", "Valor", "Error", "Error relativo"]}
        rows={[
          { key: "exact", highlighted: true, cells: ["Binomial (exacta)", formatNumber(result.exact), "0", "0 %"] },
          row("corrected", "Normal con corrección", result.corrected, result.normalOk),
          row("uncorrected", "Normal sin corrección", result.uncorrected, result.normalOk),
          row("poisson", `Poisson (λ = ${formatNumber(result.mean)})`, result.poisson, result.poissonOk),
        ]}
      />
      <DistributionChart data={{ kind: "discrete", bars, line }} label={`Binomial B(${n}; ${p}) en barras y la densidad normal que la aproxima`} />
      <Steps>
        <MathBlock tex={`X\\sim B(${n};\\,${texNumber(p)})\\approx N(\\mu=np=${texNumber(result.mean)},\\ \\sigma=\\sqrt{np(1-p)}=${texNumber(result.sd)})`} />
        <MathBlock tex={normalLine(queryTex(query), result.corrected, "\\text{con corrección}")} />
        <MathBlock tex={normalLine(queryTex(query), result.uncorrected, "\\text{sin corrección}")} />
        <MathBlock tex={`X\\approx P(\\lambda=np=${texNumber(result.mean)}):\\quad ${queryTex(query)}\\approx ${texNumber(result.poisson.value)}`} />
      </Steps>
    </>
  )
}

function normalLine(label: string, approximation: Approximation, note: string) {
  const [from, to] = approximation.z ?? [-Infinity, Infinity]
  const phi = !Number.isFinite(from)
    ? `\\Phi(${texNumber(to)})`
    : !Number.isFinite(to)
      ? `1-\\Phi(${texNumber(from)})`
      : `\\Phi(${texNumber(to)})-\\Phi(${texNumber(from)})`
  return `${label}\\approx ${phi}=${texNumber(approximation.value)}\\quad(${note})`
}
