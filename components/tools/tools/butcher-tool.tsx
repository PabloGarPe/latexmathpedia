"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { PICKER_DEFAULTS, rationalTex, resolveTableau, TableauPicker, tableauTex } from "@/components/tools/tools/tableau-picker"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { amplificationRK, aStability, kind, order, orderConditions, satisfiesRowSum, scalarAutonomousOrder, stabilityFunction, type Tableau, type TableauTex } from "@/lib/tools/numeric/butcher"
import { realLimit, regionRects } from "@/lib/tools/numeric/multistep"

export function ButcherTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(PICKER_DEFAULTS, initial)
  const table = useMemo(() => resolveTableau(values), [values])

  return (
    <ToolLayout
      inputs={
        <>
          <TableauPicker values={values} setValue={setValue} error={table.ok ? null : table.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {table.ok ? <Results tableau={table.value} tex={table.tex} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

// a₀ + a₁z + a₂z² + …
function polynomialTex(coefficients: number[]) {
  const terms = coefficients.flatMap((value, k) => {
    if (value === 0) return []
    const power = k === 0 ? "" : k === 1 ? "z" : `z^{${k}}`
    const size = Math.abs(value)
    const number = k > 0 && Math.abs(size - 1) < 1e-9 ? "" : rationalTex(size)
    return [`${value < 0 ? "-" : "+"}${number}${power}`]
  })
  return terms.join("").replace(/^\+/, "") || "0"
}

const yesNo = (value: boolean) => (value ? "Sí" : "No")

function Results({ tableau, tex }: { tableau: Tableau; tex: TableauTex }) {
  const conditions = orderConditions(tableau)
  const p = order(tableau)
  const scalar = scalarAutonomousOrder(tableau)
  const rowSum = satisfiesRowSum(tableau)
  const stages = tableau.b.length
  const type = kind(tableau)
  const r = stabilityFunction(tableau)
  const stability = aStability(r)
  const inside = (z: { re: number; im: number }) => amplificationRK(r, z) <= 1 + 1e-9
  const limit = realLimit(inside)
  // Un explícito no pasa de orden q; en los demás, 4 es solo hasta donde se comprueba.
  const orderText = p === 0 ? "No es consistente" : p === 4 && !(type === "explícito" && stages <= 4) ? "4 o más" : String(p)
  const rFraction = r.q.length === 1 ? polynomialTex(r.p) : `\\frac{${polynomialTex(r.p)}}{${polynomialTex(r.q)}}`

  return (
    <>
      <ResultCard statement={<MathBlock tex={tableauTex(tex)} />} label="Orden del método (se comprueba hasta 4)" value={orderText} detail={`Método ${type} de ${stages} ${stages === 1 ? "etapa" : "etapas"}`} />
      <StatGrid>
        <Stat label="Suma de filas" value={yesNo(rowSum)} />
        <Stat label="Consistente (Σbᵢ = 1)" value={yesNo(conditions[0].holds)} />
        <Stat label="A-estable" value={yesNo(stability.a)} />
        <Stat label="L-estable" value={yesNo(stability.l)} />
        <Stat label="Intervalo real de estabilidad" value={limit == null ? "Todo ℝ⁻ (hasta −50)" : `[${formatNumber(limit, 5)}; 0]`} />
        {scalar !== p && <Stat label="Orden si y′ = f(y) es escalar" value={String(scalar)} />}
      </StatGrid>
      {!rowSum && (
        <p className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
          No cumple cᵢ = Σⱼaᵢⱼ: las condiciones de orden se evalúan con las sumas de filas y valen para problemas autónomos. Con y′ = f(t, y) el orden puede ser menor y el resultado cambia al pasar a un sistema autónomo.
        </p>
      )}
      <DataTable
        caption="Condiciones de orden: una por cada árbol (diferencial elemental)"
        columns={["Condición", "Orden", "Diferencial", "Valor", "Debe valer", "¿Se cumple?"]}
        rows={conditions.map((item) => ({
          key: item.tex,
          cells: [<MathBlock key="c" tex={item.tex} display={false} />, item.order, <MathBlock key="d" tex={item.differential} display={false} />, formatNumber(item.value, 6), item.targetTex, yesNo(item.holds)],
        }))}
      />
      <ResultCard statement={<MathBlock tex={`R(z)=${rFraction}`} />} label="Función de estabilidad" value={r.q.length === 1 ? `Polinomio de grado ${r.p.length - 1}` : "Función racional"} detail={Number.isFinite(stability.atInfinity) ? `|R(z)| → ${formatNumber(stability.atInfinity, 4)} cuando |z| → ∞` : "|R(z)| no está acotada: la región de estabilidad es acotada"} />
      <PlotChart
        label="Región de estabilidad absoluta: z = hλ con |R(z)| ≤ 1 (sombreada)"
        square
        height={360}
        window={{ x: [-5, 3], y: [-4, 4] }}
        // La malla es más ancha que la ventana porque los ejes se ensanchan para mantener la escala.
        rects={regionRects(inside, { x: [-14, 12], y: [-8, 8] }, 390, 240)}
        series={[]}
      />
      <Steps>
        <MathBlock tex={`k_i=f\\Big(t_n+c_ih,\\,y_n+h\\sum_ja_{ij}k_j\\Big),\\qquad y_{n+1}=y_n+h\\sum_ib_ik_i`} />
        <MathBlock tex={`R(z)=1+z\\,b^T(I-zA)^{-1}\\mathbb 1=\\frac{\\det(I-z(A-\\mathbb 1b^T))}{\\det(I-zA)}`} />
        <p>A-estable significa que la región contiene todo el semiplano Re z ≤ 0; L-estable, que además R(z) → 0 en el infinito.</p>
      </Steps>
    </>
  )
}
