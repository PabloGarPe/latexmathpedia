"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { toNumber } from "@/lib/tools/algebra/fraction"
import { inverse, parseMatrix, type Matrix } from "@/lib/tools/algebra/matrix"
import { realMatrixTex } from "@/lib/tools/algebra/real-tex"
import { formatNumber } from "@/lib/tools/format"
import { conditionNumbers, norms } from "@/lib/tools/numeric/decompositions"

const DEFAULTS = { a: "1 1\n1 1,0001" }

export function NormsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = useMemo(() => parseMatrix(values.a), [values.a])

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Matriz A" value={values.a} onChange={(v) => setValue("a", v)} error={parsed.ok ? null : parsed.error} hint="Una fila por línea. El condicionamiento necesita una matriz cuadrada." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok ? <Results matrix={parsed.value} /> : <InvalidNotice>Corrige la matriz para ver el resultado.</InvalidNotice>}
    </ToolLayout>
  )
}

function Results({ matrix }: { matrix: Matrix }) {
  const a = matrix.map((row) => row.map(toNumber))
  const value = norms(a)
  const square = matrix.length === matrix[0].length
  // La inversa exacta evita perder cifras justo en las matrices mal condicionadas.
  const exact = square ? inverse(matrix).inverse : null
  const inverted = exact?.map((row) => row.map(toNumber)) ?? null
  const condition = inverted ? conditionNumbers(a, inverted) : null
  const inverseNorms = inverted ? norms(inverted) : null

  const rows = [
    { key: "one", name: "1 (máxima suma por columnas)", norm: value.one, inverse: inverseNorms?.one, condition: condition?.one },
    { key: "infinity", name: "∞ (máxima suma por filas)", norm: value.infinity, inverse: inverseNorms?.infinity, condition: condition?.infinity },
    { key: "two", name: "2 (espectral)", norm: value.two, inverse: inverseNorms?.two, condition: condition?.two },
    { key: "frobenius", name: "Frobenius", norm: value.frobenius, inverse: inverseNorms?.frobenius, condition: condition?.frobenius },
  ]

  return (
    <>
      <ResultCard
        label="Número de condición κ₂(A)"
        value={!square ? "—" : condition ? formatNumber(condition.two) : "∞"}
        detail={
          !square
            ? "Solo se define aquí para matrices cuadradas."
            : !condition
              ? "A es singular: no tiene inversa."
              : condition.two < 100
                ? "Bien condicionada: los errores en los datos apenas se amplifican."
                : `Mal condicionada: se pueden perder unas ${Math.floor(Math.log10(condition.two))} cifras significativas al resolver Ax = b.`
        }
      />
      <DataTable
        caption="Normas de A y, si es invertible, de su inversa y el número de condición κ = ‖A‖·‖A⁻¹‖"
        columns={["Norma", "‖A‖", "‖A⁻¹‖", "κ(A)"]}
        rows={rows.map((row) => ({
          key: row.key,
          cells: [row.name, formatNumber(row.norm), row.inverse == null ? "—" : formatNumber(row.inverse), row.condition == null ? "—" : formatNumber(row.condition)],
        }))}
      />
      {inverted && <MathBlock tex={`A^{-1}\\approx${realMatrixTex(inverted)}`} />}
    </>
  )
}
