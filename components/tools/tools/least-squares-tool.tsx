"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { numbers, parseAugmented } from "@/components/tools/tools/matrix-input"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { fractionText, toNumber, type Fraction } from "@/lib/tools/algebra/fraction"
import { matrixTex, type Matrix } from "@/lib/tools/algebra/matrix"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { conditioning, distance, floatingSolutions, leastSquares } from "@/lib/tools/numeric/least-squares"

const DEFAULTS = { s: "1 1 1\n1 2 2\n1 3 2" }

export function LeastSquaresTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const system = useMemo(() => parseAugmented(values.s, 6), [values.s])

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Sistema [A | b]" value={values.s} onChange={(v) => setValue("s", v)} error={system.ok ? null : system.error} hint="Una ecuación por línea: coeficientes y término independiente." rows={7} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {system.ok ? <Results a={system.a} b={system.b} /> : <InvalidNotice>Corrige el sistema para ver el resultado.</InvalidNotice>}
    </ToolLayout>
  )
}

const vectorText = (v: Fraction[]) => `(${v.map((x) => (fractionText(x).length > 12 ? formatNumber(toNumber(x), 8) : fractionText(x))).join("; ")})`
const column = (v: Fraction[]) => matrixTex(v.map((x) => [x]))

function Results({ a, b }: { a: Matrix; b: Fraction[] }) {
  const exact = useMemo(() => leastSquares(a, b), [a, b])
  const real = numbers(a)
  const floating = floatingSolutions(real, b.map(toNumber))
  const condition = conditioning(real)
  const infinite = exact.kernel.length > 0

  return (
    <>
      <ResultCard
        label={infinite ? "Solución de mínimos cuadrados de norma mínima" : "Solución de mínimos cuadrados"}
        value={vectorText(exact.x)}
        detail={exact.compatible ? "El sistema es compatible: el residuo es 0." : `‖b − Ax‖₂ = ${formatNumber(Math.sqrt(toNumber(exact.residualSquared)), 8)}`}
      />
      {infinite && (
        <p className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
          A no tiene rango máximo (rango {exact.rank} de {a[0].length}): hay infinitas soluciones, x más cualquier vector del núcleo {exact.kernel.map(vectorText).join(", ")}.
        </p>
      )}
      <StatGrid>
        <Stat label="κ₂(A) = σ_máx/σ_mín" value={formatNumber(condition.condition, 5)} />
        <Stat label="κ₂(AᵀA) = κ₂(A)²" value={formatNumber(condition.normalCondition, 5)} />
        <Stat label="Proyección de b sobre Col A" value={vectorText(exact.projection)} />
        <Stat label="Residuo b − Ax" value={vectorText(exact.residual)} />
      </StatGrid>
      <DataTable
        caption="En coma flotante: ecuaciones normales (Cholesky) frente a QR, comparadas con la solución exacta"
        columns={["Método", "Solución", "Error relativo"]}
        rows={[
          { key: "normal", cells: ["Ecuaciones normales", floating.normal ? `(${floating.normal.map((v) => formatNumber(v, 8)).join("; ")})` : "No se puede: AᵀA no sale definida positiva", floating.normal ? formatNumber(distance(floating.normal, exact.x), 3) : "—"] },
          { key: "qr", cells: ["QR (Householder)", floating.qr ? `(${floating.qr.map((v) => formatNumber(v, 8)).join("; ")})` : "No se puede: A no tiene rango máximo", floating.qr ? formatNumber(distance(floating.qr, exact.x), 3) : "—"] },
        ]}
      />
      <Steps>
        <MathBlock tex={`A^TA\\,x=A^Tb:\\qquad ${matrixTex(exact.normal)}x=${column(exact.rhs)}`} />
        <MathBlock tex={`x=${column(exact.x)},\\qquad Ax=${column(exact.projection)},\\qquad r=${column(exact.residual)}`} />
        <MathBlock tex={`\\|r\\|_2=\\sqrt{${texNumber(toNumber(exact.residualSquared))}},\\qquad A^Tr=0`} />
        <p>Con QR se resuelve Rx = Qᵀb sin formar AᵀA, así que el error depende de κ(A) y no de su cuadrado. Prueba con una matriz de columnas casi iguales.</p>
      </Steps>
    </>
  )
}
