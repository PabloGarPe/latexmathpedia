"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { numbers } from "@/components/tools/tools/matrix-input"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseMatrix } from "@/lib/tools/algebra/matrix"
import { realMatrixTex } from "@/lib/tools/algebra/real-tex"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { multiplyReal, qrDecomposition, type Real } from "@/lib/tools/numeric/decompositions"
import { gramSchmidt, orthogonalityError } from "@/lib/tools/numeric/orthogonal"

const VARIANTS = [
  { value: "modificado", label: "Modificado" },
  { value: "clasico", label: "Clásico" },
] as const

// La matriz de Läuchli: columnas casi iguales.
const DEFAULTS = { a: "1 1 1\n1e-8 0 0\n0 1e-8 0\n0 0 1e-8", variante: "modificado" }
const MAX_STEPS_SHOWN = 30

export function GramSchmidtTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const variant = values.variante === "clasico" ? "clasico" : "modificado"
  const parsed = useMemo(() => parseMatrix(values.a), [values.a])
  const tall = parsed.ok && parsed.value.length >= parsed.value[0].length

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Matriz A (vectores en columnas)" value={values.a} onChange={(v) => setValue("a", v)} error={!parsed.ok ? parsed.error : !tall ? "Hacen falta al menos tantas filas como columnas." : null} hint="Admite fracciones y notación científica (1e-8)." />
          <SelectField label="Variante (detalle)" value={variant} onChange={(v) => setValue("variante", v)} options={VARIANTS} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok && tall ? <Results a={numbers(parsed.value)} variant={variant} /> : <InvalidNotice>Corrige la matriz para ver el resultado.</InvalidNotice>}
    </ToolLayout>
  )
}

const residual = (a: Real, q: Real, r: Real) => {
  const product = multiplyReal(q, r)
  return Math.hypot(...a.flatMap((row, i) => row.map((value, j) => value - product[i][j])))
}

function Results({ a, variant }: { a: Real; variant: "clasico" | "modificado" }) {
  const classic = gramSchmidt(a, "clasico")
  const modified = gramSchmidt(a, "modificado")
  const householder = qrDecomposition(a)
  const chosen = variant === "clasico" ? classic : modified
  const rows = [
    { key: "clasico", name: "Gram-Schmidt clásico", ...classic },
    { key: "modificado", name: "Gram-Schmidt modificado", ...modified },
    { key: "householder", name: "Householder (referencia)", ...householder },
  ]

  return (
    <>
      <ResultCard
        label={`Pérdida de ortogonalidad ‖QᵀQ − I‖ (${variant === "clasico" ? "clásico" : "modificado"})`}
        value={formatNumber(orthogonalityError(chosen.q), 3)}
        detail={chosen.dependent ? "Alguna columna es combinación de las anteriores: en su lugar queda una columna de ceros." : "Con aritmética exacta sería 0."}
      />
      <DataTable
        caption="Las tres formas de calcular QR en coma flotante"
        columns={["Método", "‖QᵀQ − I‖", "‖A − QR‖"]}
        rows={rows.map((row) => ({ key: row.key, highlighted: row.key === variant, cells: [row.name, formatNumber(orthogonalityError(row.q), 3), formatNumber(residual(a, row.q, row.r), 3)] }))}
      />
      <MathBlock tex={`Q=${realMatrixTex(chosen.q)}`} />
      <MathBlock tex={`R=${realMatrixTex(chosen.r)}`} />
      <Steps>
        <MathBlock tex={variant === "clasico" ? "r_{ij}=q_i^Ta_j,\\qquad v_j=a_j-\\sum_{i<j}r_{ij}q_i" : "v_j\\leftarrow a_j;\\quad r_{ij}=q_i^Tv_j,\\quad v_j\\leftarrow v_j-r_{ij}q_i\\quad(i<j)"} />
        {chosen.steps.slice(0, MAX_STEPS_SHOWN).map((step, i) => (
          <MathBlock key={i} tex={`r_{${step.against + 1}${step.column + 1}}=${texNumber(step.coefficient)},\\qquad v_{${step.column + 1}}=(${step.remainder.map((v) => texNumber(v, 4)).join(",\\ ")})`} />
        ))}
        {chosen.r.map((row, j) => (
          <MathBlock key={`n${j}`} tex={`r_{${j + 1}${j + 1}}=\\|v_{${j + 1}}\\|=${texNumber(row[j])}`} />
        ))}
      </Steps>
    </>
  )
}
