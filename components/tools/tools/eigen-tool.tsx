"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { complexTex, eigen, polynomialTex, type Eigenvalue } from "@/lib/tools/algebra/eigen"
import { fractionTex, ZERO } from "@/lib/tools/algebra/fraction"
import { matrixTex, parseMatrix, type Matrix } from "@/lib/tools/algebra/matrix"

const DEFAULTS = { a: "4 1 0\n1 4 0\n0 0 2" }

const columnTex = (entries: string[]) => `\\begin{pmatrix}${entries.join("\\\\")}\\end{pmatrix}`

const vectorsTex = (value: Eigenvalue) =>
  (value.exactVectors ? value.exactVectors.map((vector) => columnTex(vector.map(fractionTex))) : value.vectors.map((vector) => columnTex(vector.map(complexTex)))).join(",\\ ")

export function EigenTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = useMemo(() => parseMatrix(values.a), [values.a])
  const error = !parsed.ok ? parsed.error : parsed.value.length !== parsed.value[0].length ? "La matriz tiene que ser cuadrada." : null

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Matriz A (cuadrada)" value={values.a} onChange={(v) => setValue("a", v)} error={error} hint="Una fila por línea. Admite fracciones y decimales; hasta 8×8." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok && !error ? <Results matrix={parsed.value} /> : <InvalidNotice>Corrige la matriz para ver el resultado.</InvalidNotice>}
    </ToolLayout>
  )
}

function Results({ matrix }: { matrix: Matrix }) {
  const result = useMemo(() => eigen(matrix), [matrix])
  const n = matrix.length

  // Columnas de P y diagonal de D, en el mismo orden (solo si diagonaliza).
  const columns = result.eigenvalues.flatMap((value) =>
    value.vectors.map((vector, k) => ({
      tex: value.exactVectors ? value.exactVectors[k].map(fractionTex) : vector.map(complexTex),
      eigenvalue: value.exact ? fractionTex(value.exact) : value.tex,
    })),
  )
  const p = Array.from({ length: n }, (_, i) => columns.map((column) => column.tex[i]).join(" & ")).join("\\\\")
  const d = columns.map((column, i) => columns.map((_, j) => (i === j ? column.eigenvalue : fractionTex(ZERO))).join(" & ")).join("\\\\")

  return (
    <>
      <ResultCard
        label="¿Es diagonalizable?"
        value={result.diagonalizableOverReals ? "Sí, sobre ℝ" : result.diagonalizable ? "Solo sobre ℂ" : "No"}
        detail={
          result.diagonalizable
            ? result.diagonalizableOverReals
              ? result.symmetric
                ? "Es simétrica: siempre diagonaliza, con autovectores ortogonales entre autovalores distintos."
                : "Las multiplicidades geométricas coinciden con las algebraicas."
              : "Tiene autovalores complejos, así que no diagonaliza sobre los reales."
            : "Algún autovalor tiene menos autovectores independientes que su multiplicidad."
        }
      />
      <MathBlock tex={`p(\\lambda)=\\det(\\lambda I-A)=${polynomialTex(result.characteristic)}`} />
      <DataTable
        caption="Autovalores con sus multiplicidades algebraica (en el polinomio) y geométrica (dimensión del subespacio propio)"
        columns={["Autovalor", "Valor aproximado", "Mult. algebraica", "Mult. geométrica"]}
        rows={result.eigenvalues.map((value, i) => ({
          key: i,
          highlighted: value.geometric < value.algebraic,
          cells: [<MathBlock key="v" tex={value.tex} display={false} />, <MathBlock key="a" tex={complexTex(value.approx)} display={false} />, value.algebraic, value.geometric],
        }))}
      />
      <div className="rounded-xl border p-3">
        <h2 className="text-sm font-semibold">Autovectores</h2>
        {result.eigenvalues.map((value, i) => (
          <MathBlock key={i} tex={`\\lambda=${value.tex}:\\quad ${vectorsTex(value)}`} />
        ))}
      </div>
      {result.diagonalizable && (
        <div className="rounded-xl border p-3">
          <h2 className="text-sm font-semibold">Diagonalización: P⁻¹AP = D</h2>
          <MathBlock tex={`P=\\left(\\begin{array}{${"r".repeat(n)}}${p}\\end{array}\\right),\\qquad D=\\left(\\begin{array}{${"r".repeat(n)}}${d}\\end{array}\\right)`} />
          {!result.allExact && <p className="text-center text-xs text-muted-foreground">Los autovectores de autovalores no racionales van en decimales.</p>}
        </div>
      )}
      <Steps>
        <MathBlock tex={`A=${matrixTex(matrix)}`} />
        <p>1. El polinomio característico se calcula de forma exacta (método de Faddeev-LeVerrier).</p>
        <p>2. Sus raíces son los autovalores; las repetidas se separan con el máximo común divisor de p y su derivada, sin comparar decimales.</p>
        <p>3. Para cada autovalor λ, los autovectores son las soluciones no nulas de (A − λI)v = 0.</p>
        <p>4. A diagonaliza si, para cada autovalor, hay tantos autovectores independientes como indica su multiplicidad.</p>
      </Steps>
    </>
  )
}
