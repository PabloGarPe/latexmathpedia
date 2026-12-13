"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { MatrixSteps } from "@/components/tools/matrix-steps"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { fractionTex, fractionText, toNumber } from "@/lib/tools/algebra/fraction"
import { determinant, identity, inverse, matrixTex, parseMatrix, rref, type Matrix } from "@/lib/tools/algebra/matrix"
import { formatNumber } from "@/lib/tools/format"

const OPERATIONS = [
  { value: "determinante", label: "Determinante" },
  { value: "inversa", label: "Matriz inversa" },
  { value: "rango", label: "Rango y forma escalonada reducida" },
] as const

const DEFAULTS = { op: "determinante", a: "2 1 1\n4 -6 0\n-2 7 2" }

export function MatrixTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const operation = values.op === "inversa" || values.op === "rango" ? values.op : "determinante"
  const parsed = useMemo(() => parseMatrix(values.a), [values.a])
  const square = parsed.ok && parsed.value.length === parsed.value[0].length
  const error = !parsed.ok ? parsed.error : operation !== "rango" && !square ? "Para esta operación la matriz tiene que ser cuadrada." : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Calcular" value={operation} onChange={(v) => setValue("op", v)} options={OPERATIONS} />
          <TextAreaField label="Matriz A" value={values.a} onChange={(v) => setValue("a", v)} error={error} hint="Una fila por línea, valores separados por espacios. Admite fracciones (1/3) y decimales." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok && !error ? <Results matrix={parsed.value} operation={operation} /> : <InvalidNotice>Corrige la matriz para ver el resultado.</InvalidNotice>}
    </ToolLayout>
  )
}

function Results({ matrix, operation }: { matrix: Matrix; operation: string }) {
  if (operation === "determinante") {
    const result = determinant(matrix)
    const diagonal = result.triangular.map((row, i) => fractionTex(row[i]))
    return (
      <>
        <ResultCard
          label="Determinante"
          value={fractionText(result.value)}
          detail={result.value.d === BigInt(1) ? undefined : `≈ ${formatNumber(toNumber(result.value))}`}
        />
        <MathBlock tex={`\\det${matrixTex(matrix)}=${fractionTex(result.value)}`} />
        <MatrixSteps start={matrix} steps={result.steps}>
          <p>Triangular: el determinante es el producto de la diagonal, cambiado de signo una vez por cada intercambio de filas ({result.swaps}).</p>
          {result.value.n !== BigInt(0) && <MathBlock tex={`\\det A=${result.swaps % 2 ? "-" : ""}\\left(${diagonal.join(")\\cdot(")}\\right)=${fractionTex(result.value)}`} />}
        </MatrixSteps>
      </>
    )
  }
  if (operation === "inversa") {
    const result = inverse(matrix)
    const n = matrix.length
    const augmented = matrix.map((row, i) => [...row, ...identity(n)[i]])
    return (
      <>
        <ResultCard
          label="Matriz inversa"
          value={result.inverse ? "A es invertible" : "A no tiene inversa"}
          detail={result.inverse ? undefined : `Es singular: su rango es ${result.rank}, menor que ${n}.`}
        />
        {result.inverse && <MathBlock tex={`A^{-1}=${matrixTex(result.inverse)}`} />}
        <MatrixSteps start={augmented} steps={result.steps} augmentedAt={n} />
      </>
    )
  }
  const reduced = rref(matrix)
  return (
    <>
      <ResultCard label="Rango" value={String(reduced.pivots.length)} detail={`Matriz de ${matrix.length}×${matrix[0].length}; columnas pivote: ${reduced.pivots.map((c) => c + 1).join(", ") || "ninguna"}.`} />
      <MathBlock tex={`\\operatorname{rref}(A)=${matrixTex(reduced.matrix)}`} />
      <MatrixSteps start={matrix} steps={reduced.steps} />
    </>
  )
}
