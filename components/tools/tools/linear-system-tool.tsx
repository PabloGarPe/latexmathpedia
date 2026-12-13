"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { MatrixSteps } from "@/components/tools/matrix-steps"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { fractionTex, isOne, isZero, neg, sign, type Fraction } from "@/lib/tools/algebra/fraction"
import { matrixTex, MAX_SIDE, parseMatrix, solveSystem, type Matrix } from "@/lib/tools/algebra/matrix"

const DEFAULTS = { m: "2 1 -1 8\n-3 -1 2 -11\n-2 1 2 -3" }

const NAMES = {
  SCD: { title: "Compatible determinado", detail: "Tiene una única solución." },
  SCI: { title: "Compatible indeterminado", detail: "Tiene infinitas soluciones." },
  SI: { title: "Incompatible", detail: "No tiene solución." },
} as const

const unknown = (index: number) => `x_{${index + 1}}`

// «x₁ = 2 − λ₁ + 3λ₂»
function parametric(index: number, particular: Fraction, basis: Fraction[][]) {
  const terms: string[] = isZero(particular) ? [] : [fractionTex(particular)]
  basis.forEach((vector, k) => {
    const c = vector[index]
    if (isZero(c)) return
    const magnitude = sign(c) < 0 ? neg(c) : c
    const prefix = sign(c) < 0 ? "-" : terms.length ? "+" : ""
    terms.push(`${prefix}${isOne(magnitude) ? "" : fractionTex(magnitude)}\\lambda_{${k + 1}}`)
  })
  return `${unknown(index)}=${terms.join("") || "0"}`
}

export function LinearSystemTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = useMemo(() => parseMatrix(values.m, MAX_SIDE + 1), [values.m])
  const error = !parsed.ok ? parsed.error : parsed.value[0].length < 2 ? "Cada fila necesita al menos un coeficiente y el término independiente." : null

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Matriz ampliada (A | b)" value={values.m} onChange={(v) => setValue("m", v)} error={error} hint="Una ecuación por línea: los coeficientes y, al final, el término independiente. Admite fracciones." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok && !error ? <Results augmented={parsed.value} /> : <InvalidNotice>Corrige el sistema para ver el resultado.</InvalidNotice>}
    </ToolLayout>
  )
}

function Results({ augmented }: { augmented: Matrix }) {
  const result = solveSystem(augmented)
  const { n, kind } = result
  const equations = augmented.length
  return (
    <>
      <ResultCard label={`Sistema de ${equations} ${equations === 1 ? "ecuación" : "ecuaciones"} y ${n} ${n === 1 ? "incógnita" : "incógnitas"}`} value={NAMES[kind].title} detail={NAMES[kind].detail} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="rango(A)" value={String(result.rankA)} />
        <Stat label="rango(A | b)" value={String(result.rankAb)} />
        <Stat label="Incógnitas" value={String(n)} />
      </div>
      <MathBlock
        tex={
          kind === "SI"
            ? `\\operatorname{rg}(A)=${result.rankA}<\\operatorname{rg}(A|b)=${result.rankAb}\\ \\Rightarrow\\ \\text{incompatible}`
            : kind === "SCD"
              ? `\\operatorname{rg}(A)=\\operatorname{rg}(A|b)=${result.rankA}=n\\ \\Rightarrow\\ \\text{solución única}`
              : `\\operatorname{rg}(A)=\\operatorname{rg}(A|b)=${result.rankA}<n=${n}\\ \\Rightarrow\\ ${n - result.rankA}\\ \\text{parámetro(s)}`
        }
      />
      {result.particular && (
        <div className="rounded-xl border p-3">
          {Array.from({ length: n }, (_, i) => (
            <MathBlock key={i} tex={parametric(i, result.particular![i], result.basis)} />
          ))}
          {result.free.length > 0 && <p className="text-center text-sm text-muted-foreground">Con λ cualesquiera: corresponden a las incógnitas libres {result.free.map((j) => `x${j + 1}`).join(", ")}.</p>}
        </div>
      )}
      <MathBlock tex={`\\text{Forma reducida: }${matrixTex(result.reduced, n)}`} />
      <MatrixSteps start={augmented} steps={result.steps} augmentedAt={n} />
    </>
  )
}
