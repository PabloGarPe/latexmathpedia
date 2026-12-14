"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { applyFormula, balancedStep, DIFFERENCE_FORMULAS, differenceFormula, errorSweep, type DifferenceFormula } from "@/lib/tools/numeric/differentiation"
import { compileDifferentiable, type DifferentiableFunction } from "@/lib/tools/numeric/taylor"
import { parsePositive, parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { f: "exp(x)", x: "1", h: "0,1", formula: "centrada-3" }

export function DifferentiationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const fn = useMemo(() => compileDifferentiable(values.f), [values.f])
  const x = parseReal(values.x, "x")
  const h = parsePositive(values.h, "h")
  const formula = differenceFormula(values.formula) ?? DIFFERENCE_FORMULAS[2]

  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Función f(x)" value={values.f} onChange={(v) => setValue("f", v)} error={fn.ok ? null : fn.error} hint="Ej.: exp(x), sin(x), ln(1 + x^2)." />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Punto x" value={values.x} onChange={(v) => setValue("x", v)} error={x.ok ? null : x.error} />
            <NumberField label="Paso h" value={values.h} onChange={(v) => setValue("h", v)} error={h.ok ? null : h.error} />
          </div>
          <SelectField label="Fórmula" value={formula.id} onChange={(v) => setValue("formula", v)} options={DIFFERENCE_FORMULAS.map(({ id, name }) => ({ value: id, label: name }))} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {fn.ok && x.ok && h.ok ? <Results f={fn.value} x={x.value} h={h.value} formula={formula} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ f, x, h, formula }: { f: DifferentiableFunction; x: number; h: number; formula: DifferenceFormula }) {
  const exact = f.derivative(x, formula.derivative)
  const value = applyFormula(formula, f.value, x, h)
  const symbol = formula.derivative === 1 ? "f'" : "f''"

  if (!Number.isFinite(exact) || !Number.isFinite(value)) {
    return <ResultCard label="Derivada aproximada" value="No se puede calcular" detail="f o su derivada no están definidas en x o en alguno de los puntos de la fórmula." />
  }

  const sweep = errorSweep(formula, f.value, x, exact).filter((row) => Number.isFinite(row.error))
  const best = sweep.reduce((a, b) => (b.error < a.error ? b : a), sweep[0])

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`${symbol}(${texNumber(x)})\\approx ${formula.tex}`} />}
        label={`${formula.name} con h = ${formatNumber(h)}`}
        value={formatNumber(value, 12)}
        detail={`Valor exacto ${formatNumber(exact, 12)} · error ${formatNumber(Math.abs(value - exact), 3)}`}
      />
      <StatGrid>
        <Stat label="Orden de truncamiento" value={`O(h${formula.order > 1 ? `^${formula.order}` : ""})`} />
        <Stat label="Mejor h probada" value={best ? formatNumber(best.h, 3) : "—"} />
        <Stat label="h teórica, ε^(1/(p+d))" value={formatNumber(balancedStep(formula), 3)} />
      </StatGrid>
      <PlotChart
        xLog
        yLog
        label="Error de la fórmula frente a h en escala logarítmica: a la derecha domina el truncamiento y a la izquierda el redondeo"
        xLabel="h"
        series={[
          { label: formula.name, markers: true, ...SERIES_STYLES[0], points: sweep.map((row) => ({ x: row.h, y: row.error })) },
          { label: "Esta h", className: "fill-foreground", dots: true, points: [{ x: h, y: Math.abs(value - exact) }] },
        ]}
      />
      <DataTable
        caption="Todas las fórmulas con la h elegida"
        columns={["Fórmula", "Aproximación", "Error", "Orden observado"]}
        rows={DIFFERENCE_FORMULAS.map((other) => {
          const target = f.derivative(x, other.derivative)
          const [coarse, fine] = [h, h / 2].map((step) => Math.abs(applyFormula(other, f.value, x, step) - target))
          // Por debajo de este nivel manda el redondeo y el cociente no dice nada.
          const noise = (1e-13 * Math.max(1, Math.abs(target))) / h ** other.derivative
          return {
            key: other.id,
            highlighted: other.id === formula.id,
            cells: [other.name, formatNumber(applyFormula(other, f.value, x, h), 10), formatNumber(coarse, 3), coarse > noise && fine > noise ? formatNumber(Math.log2(coarse / fine), 3) : "—"],
          }
        })}
      />
      <DataTable
        caption="Error frente a h: al reducirlo baja hasta que el redondeo empieza a dominar"
        columns={["h", "Aproximación", "Error"]}
        rows={sweep.filter((_, i) => i % 2 === 0).map((row) => ({ key: row.h, highlighted: row.h === best.h, cells: [formatNumber(row.h, 2), formatNumber(applyFormula(formula, f.value, x, row.h), 12), formatNumber(row.error, 3)] }))}
      />
      <Steps>
        <MathBlock tex={`${symbol}(x)\\approx ${formula.tex},\\qquad \\text{error}=O(h^{${formula.order}})`} />
        {formula.offsets.map((offset) => (
          <MathBlock key={offset} tex={`f(${texNumber(x + offset * h)})=${texNumber(f.value(x + offset * h), 12)}`} />
        ))}
        <p>El redondeo de cada f(x) es del orden de ε ≈ 2,2·10⁻¹⁶ y se divide por h{formula.derivative === 2 ? "²" : ""}: por eso una h demasiado pequeña empeora el resultado.</p>
      </Steps>
    </>
  )
}
