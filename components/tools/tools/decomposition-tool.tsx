"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { toNumber } from "@/lib/tools/algebra/fraction"
import { parseMatrix } from "@/lib/tools/algebra/matrix"
import { realMatrixTex } from "@/lib/tools/algebra/real-tex"
import { cholesky, luDecomposition, multiplyReal, qrDecomposition, transposeReal, type Real } from "@/lib/tools/numeric/decompositions"

const METHODS = [
  { value: "lu", label: "LU con pivoteo parcial (PA = LU)" },
  { value: "cholesky", label: "Cholesky (A = LLᵀ)" },
  { value: "qr", label: "QR (Householder)" },
] as const

const DEFAULTS = { metodo: "lu", a: "2 1 1\n4 -6 0\n-2 7 2" }

export function DecompositionTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const method = values.metodo === "cholesky" || values.metodo === "qr" ? values.metodo : "lu"
  const parsed = useMemo(() => parseMatrix(values.a), [values.a])
  const matrix = useMemo(() => (parsed.ok ? parsed.value.map((row) => row.map(toNumber)) : null), [parsed])
  const error = !parsed.ok
    ? parsed.error
    : method === "qr"
      ? parsed.value.length < parsed.value[0].length
        ? "Para QR hacen falta al menos tantas filas como columnas."
        : null
      : parsed.value.length !== parsed.value[0].length
        ? "La matriz tiene que ser cuadrada."
        : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Descomposición" value={method} onChange={(v) => setValue("metodo", v)} options={METHODS} />
          <TextAreaField label="Matriz A" value={values.a} onChange={(v) => setValue("a", v)} error={error} hint="Una fila por línea, valores separados por espacios; hasta 8×8." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {matrix && !error ? <Results a={matrix} method={method} /> : <InvalidNotice>Corrige la matriz para ver el resultado.</InvalidNotice>}
    </ToolLayout>
  )
}

function Results({ a, method }: { a: Real; method: "lu" | "cholesky" | "qr" }) {
  if (method === "cholesky") {
    const result = cholesky(a)
    if (!result.ok) return <ResultCard label="Cholesky" value="No se puede factorizar" detail={result.error} />
    return (
      <>
        <ResultCard label="Cholesky" value="A = L·Lᵀ" detail="A es simétrica y definida positiva." />
        <MathBlock tex={`L=${realMatrixTex(result.l)}`} />
        <MathBlock tex={`LL^{T}=${realMatrixTex(multiplyReal(result.l, transposeReal(result.l)))}`} />
        <Steps title="Cómo se calcula">
          <MathBlock tex="l_{jj}=\sqrt{a_{jj}-\sum_{k<j}l_{jk}^2},\qquad l_{ij}=\frac{1}{l_{jj}}\Big(a_{ij}-\sum_{k<j}l_{ik}l_{jk}\Big)\quad(i>j)" />
        </Steps>
      </>
    )
  }
  if (method === "qr") {
    const { q, r, rankDeficient } = qrDecomposition(a)
    return (
      <>
        <ResultCard label="Descomposición QR" value="A = Q·R" detail={rankDeficient ? "Las columnas de A son dependientes: R tiene algún cero en la diagonal." : "Q con columnas ortonormales y R triangular superior."} />
        <MathBlock tex={`Q=${realMatrixTex(q)}`} />
        <MathBlock tex={`R=${realMatrixTex(r)}`} />
        <Steps title="Cómo se calcula">
          <p>Cada reflexión de Householder anula las entradas bajo la diagonal de una columna.</p>
          <MathBlock tex="H=I-2\frac{vv^{T}}{v^{T}v},\qquad R=H_{n}\cdots H_1A,\qquad Q=H_1\cdots H_{n}" />
          <p>Los signos se ajustan para que la diagonal de R no sea negativa.</p>
        </Steps>
      </>
    )
  }
  const { l, u, permutation, swaps, singular } = luDecomposition(a)
  const p = permutation.map((row) => permutation.map((_, j) => (j === row ? 1 : 0)))
  const product = u.reduce((value, row, i) => value * row[i], swaps % 2 ? -1 : 1)
  return (
    <>
      <ResultCard label="Descomposición LU" value="P·A = L·U" detail={`${swaps === 0 ? "Sin intercambios de filas" : `${swaps} ${swaps === 1 ? "intercambio" : "intercambios"} de filas`}${singular ? " · A es singular" : ""}.`} />
      <MathBlock tex={`P=${realMatrixTex(p)}`} />
      <MathBlock tex={`L=${realMatrixTex(l)}`} />
      <MathBlock tex={`U=${realMatrixTex(u)}`} />
      <Steps title="Cómo se usa">
        <p>En cada columna se sube como pivote la entrada de mayor valor absoluto y se anulan las de debajo; los multiplicadores forman L.</p>
        <MathBlock tex={`Ax=b\\iff Ly=Pb,\\ Ux=y\\qquad\\det A=(-1)^{${swaps}}\\prod u_{ii}=${String(Number((singular ? 0 : product).toPrecision(6))).replace(".", "{,}")}`} />
      </Steps>
    </>
  )
}
