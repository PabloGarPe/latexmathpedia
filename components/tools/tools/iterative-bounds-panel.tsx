"use client"

import { DataTable } from "@/components/tools/data-table"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { formatNumber } from "@/lib/tools/format"
import { NORM_KINDS, type NormKind } from "@/lib/tools/numeric/conditioning"
import type { Real } from "@/lib/tools/numeric/decompositions"
import { actualIterations, boundsTable, iterationsForTolerance, matrixNormOf, powerNorms } from "@/lib/tools/numeric/iterative-bounds"

// Cotas de error a priori y a posteriori del tema 7 para la iteración x⁽ᵏ⁺¹⁾ = B·x⁽ᵏ⁾ + c.
export function IterativeBounds({
  b,
  xs,
  exact,
  kind,
  epsilon,
  method,
  radius,
}: {
  b: Real
  xs: number[][]
  exact: number[] | null
  kind: NormKind
  epsilon: number
  method: string
  radius: number
}) {
  const symbol = NORM_KINDS.find((item) => item.value === kind)!
  const table = boundsTable(b, xs, exact, kind)
  const { rows, normB, applicable, firstStep } = table
  const guaranteed = applicable ? iterationsForTolerance(normB, firstStep, epsilon) : null
  const needed = exact ? actualIterations(xs, exact, kind, epsilon) : null
  const norms = NORM_KINDS.map((item) => ({ ...item, norm: matrixNormOf(b, item.value) }))
  const plottable = rows.filter((row) => row.error != null && row.error > 0)

  return (
    <section className="space-y-3">
      <h3 className="text-base font-semibold">Cotas de error de {method}</h3>
      <StatGrid>
        {norms.map((item) => (
          <Stat key={item.value} label={`‖B‖${item.value === "inf" ? "∞" : item.value === "1" ? "₁" : "₂"}`} value={formatNumber(item.norm, 6)} />
        ))}
        <Stat label="ρ(B)" value={formatNumber(radius, 6)} />
      </StatGrid>
      {!applicable ? (
        <div className="space-y-2 rounded-lg border bg-muted/40 p-3 text-sm">
          <p>
            Con la norma {symbol.label}, ‖B‖ = {formatNumber(normB, 6)} ≥ 1: <strong>no hay cota</strong> con esta norma
            {radius < 1 ? ` aunque ρ(B) = ${formatNumber(radius, 4)} < 1 y el método converge` : "; además ρ(B) ≥ 1 y el método no converge para cualquier x⁽⁰⁾"}.
          </p>
          {radius < 1 && <PowerTable b={b} />}
        </div>
      ) : (
        <>
          <StatGrid>
            <Stat label={`Iteraciones que garantiza la cota para ε = ${formatNumber(epsilon, 3)}`} value={guaranteed ?? "—"} />
            <Stat label="Iteraciones que hacen falta de verdad" value={needed ?? (exact ? "más de las calculadas" : "—")} />
            <Stat label="‖x⁽¹⁾ − x⁽⁰⁾‖" value={formatNumber(firstStep, 6)} />
          </StatGrid>
          <DataTable
            caption={`Error real frente a las cotas en la norma ${symbol.label}`}
            columns={["k", "‖x* − x⁽ᵏ⁾‖", "A priori", "A posteriori"]}
            rows={rows.map((row) => ({
              key: row.k,
              highlighted: guaranteed === row.k,
              cells: [row.k, row.error == null ? "—" : formatNumber(row.error, 4), formatNumber(row.aPriori ?? NaN, 4), formatNumber(row.aPosteriori ?? NaN, 4)],
            }))}
          />
          {plottable.length > 1 && (
            <PlotChart
              yLog
              label="Error real y cotas a priori y a posteriori frente a k, con el eje vertical logarítmico"
              xLabel="iteración k"
              series={[
                { label: "Error real", markers: true, ...SERIES_STYLES[0], points: plottable.map((row) => ({ x: row.k, y: row.error! })) },
                { label: "A priori", dash: "5 4", ...SERIES_STYLES[1], points: rows.map((row) => ({ x: row.k, y: row.aPriori! })) },
                { label: "A posteriori", dash: "2 3", ...SERIES_STYLES[2], points: rows.map((row) => ({ x: row.k, y: row.aPosteriori! })) },
              ]}
            />
          )}
        </>
      )}
      <Steps title="Las cotas (tema 7)">
        <MathBlock tex="\|x^*-x^{(k)}\|\le\frac{\|B\|^{k}}{1-\|B\|}\,\|x^{(1)}-x^{(0)}\|\quad(\text{a priori})" />
        <MathBlock tex="\|x^*-x^{(k)}\|\le\frac{\|B\|}{1-\|B\|}\,\|x^{(k)}-x^{(k-1)}\|\quad(\text{a posteriori})" />
        <MathBlock tex="\frac{\|B\|^{k}}{1-\|B\|}\|x^{(1)}-x^{(0)}\|<\varepsilon\iff k>\frac{\ln\!\big(\varepsilon(1-\|B\|)/\|x^{(1)}-x^{(0)}\|\big)}{\ln\|B\|}" />
        <p>Valen para cualquier norma vectorial con la norma matricial inducida por ella, y solo si ‖B‖ &lt; 1. La a posteriori usa lo ya calculado y suele ser más ajustada.</p>
      </Steps>
    </section>
  )
}

function PowerTable({ b }: { b: Real }) {
  const rows = powerNorms(b, 6)
  return (
    <DataTable
      caption="‖Bᵐ‖: si ρ(B) < 1, alguna potencia baja de 1 y la cota vale para la iteración con Bᵐ"
      columns={["m", "‖Bᵐ‖₁", "‖Bᵐ‖₂", "‖Bᵐ‖∞"]}
      rows={rows.map((row) => ({ key: row.m, cells: [row.m, formatNumber(row.one, 5), formatNumber(row.two, 5), formatNumber(row.infinity, 5)] }))}
    />
  )
}
