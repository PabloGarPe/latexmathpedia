"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { fractionTex } from "@/lib/tools/algebra/fraction"
import { evaluateMatrixExpression, NAMES } from "@/lib/tools/algebra/matrix-expression"
import { matrixTex, parseMatrix, type Matrix } from "@/lib/tools/algebra/matrix"

const DEFAULTS = { e: "2A - B^T C", a: "1 2\n3 4", b: "0 1\n1 0", c: "1 0\n2 1", d: "" }
const KEYS = ["a", "b", "c", "d"] as const

export function MatrixOperationsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = KEYS.map((k) => (values[k].trim() ? parseMatrix(values[k]) : null))
  const env = useMemo(() => {
    const out: Record<string, Matrix> = {}
    parsed.forEach((p, i) => {
      if (p && p.ok) out[NAMES[i]] = p.value
    })
    return out
  }, [values.a, values.b, values.c, values.d]) // eslint-disable-line react-hooks/exhaustive-deps
  const result = useMemo(() => evaluateMatrixExpression(values.e, env), [values.e, env])
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Expresión" value={values.e} onChange={(v) => setValue("e", v)} error={result.ok ? null : result.error} hint="Suma, resta, producto (A B o A*B), A^T, A^-1, A^3, 2A, A/2 y paréntesis." />
          {KEYS.map((k, i) => {
            const p = parsed[i]
            return <TextAreaField key={k} label={`Matriz ${NAMES[i]}`} value={values[k]} onChange={(v) => setValue(k, v)} rows={3} error={p && !p.ok ? p.error : null} hint={i === 0 ? "Una fila por línea, valores separados por espacios. Admite fracciones y decimales." : undefined} />
          })}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {result.ok ? (
        <>
          <ResultCard
            statement={<MathBlock tex={values.e.replace(/\^T/g, "^{\\mathsf T}").replace(/\^-1/g, "^{-1}")} />}
            label="Resultado"
            value={result.value.kind === "scalar" ? fractionTex(result.value.value) : `Matriz ${result.value.value.length}×${result.value.value[0].length}`}
            detail="Con fracciones exactas."
          />
          <MathBlock tex={result.value.kind === "scalar" ? fractionTex(result.value.value) : matrixTex(result.value.value)} />
          {result.steps.length > 0 && (
            <details className="rounded-lg border p-3">
              <summary className="cursor-pointer text-sm font-medium">Operaciones intermedias ({result.steps.length})</summary>
              <div className="mt-2 space-y-2">
                {result.steps.map((s, i) => (
                  <div key={i}>
                    <p className="text-sm text-muted-foreground">
                      {i + 1}. {s.text}
                    </p>
                    <MathBlock tex={s.tex} />
                  </div>
                ))}
              </div>
            </details>
          )}
        </>
      ) : (
        <InvalidNotice />
      )}
      <Callout>Las matrices se llaman A, B, C y D. El producto exige que las columnas de la primera igualen las filas de la segunda, y la suma, matrices del mismo tamaño. Para el determinante, el rango o la forma escalonada hay otra herramienta.</Callout>
    </ToolLayout>
  )
}
