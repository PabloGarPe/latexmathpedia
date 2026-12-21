"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { CholeskyIterationResults, LdltResults, LuNoPivotResults, QrFullResults, SOLVE_METHODS, SolveResults, type SolveVia } from "@/components/tools/tools/decomposition-modes"
import { parseVector } from "@/components/tools/tools/matrix-input"
import { toNumber } from "@/lib/tools/algebra/fraction"
import { parseMatrix, type Matrix } from "@/lib/tools/algebra/matrix"
import { realMatrixTex } from "@/lib/tools/algebra/real-tex"
import { cholesky, luDecomposition, multiplyReal, qrDecomposition, transposeReal, type Real } from "@/lib/tools/numeric/decompositions"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const METHODS = [
  { value: "lu", label: "LU con pivoteo parcial (PA = LU)" },
  { value: "lu-sin-pivoteo", label: "LU sin pivoteo (matrices elementales)" },
  { value: "ldlt", label: "LDLᵀ (simétricas)" },
  { value: "cholesky", label: "Cholesky (A = GGᵀ)" },
  { value: "qr", label: "QR reducida (Householder)" },
  { value: "qr-completa", label: "QR completa (Q de m×m)" },
  { value: "resolver", label: "Resolver Ax = b con la factorización" },
  { value: "iteracion-cholesky", label: "Iteración de Cholesky (A → GᵀG)" },
] as const
type Method = (typeof METHODS)[number]["value"]

const DEFAULTS = { metodo: "lu", a: "2 1 1\n4 -6 0\n-2 7 2", b: "1 2 3", via: "lu", iter: "20" }
const MAX_ITERATIONS = 100

const SQUARE_MODES: Method[] = ["lu", "lu-sin-pivoteo", "ldlt", "cholesky", "resolver", "iteracion-cholesky"]

export function DecompositionTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const method: Method = METHODS.find((item) => item.value === values.metodo)?.value ?? "lu"
  const via: SolveVia = SOLVE_METHODS.find((item) => item.value === values.via)?.value ?? "lu"
  const parsed = useMemo(() => parseMatrix(values.a), [values.a])
  const matrix = useMemo(() => (parsed.ok ? parsed.value.map((row) => row.map(toNumber)) : null), [parsed])
  const n = parsed.ok ? parsed.value.length : 0
  const vector = useMemo(() => (parsed.ok ? parseVector(values.b, n, 0) : null), [parsed, n, values.b])
  const iterations = parseIntegerIn(values.iter, "El número de iteraciones", 1, MAX_ITERATIONS)
  const error = !parsed.ok
    ? parsed.error
    : method === "qr"
      ? parsed.value.length < parsed.value[0].length
        ? "Para QR reducida hacen falta al menos tantas filas como columnas."
        : null
      : SQUARE_MODES.includes(method) && parsed.value.length !== parsed.value[0].length
        ? "La matriz tiene que ser cuadrada."
        : null
  const solving = method === "resolver"
  const vectorError = solving && vector && !vector.ok ? vector.error : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Descomposición" value={method} onChange={(v) => setValue("metodo", v)} options={METHODS} />
          <TextAreaField label="Matriz A" value={values.a} onChange={(v) => setValue("a", v)} error={error} hint="Una fila por línea, valores separados por espacios; hasta 8×8." />
          {solving && (
            <>
              <TextField label="Vector b" value={values.b} onChange={(v) => setValue("b", v)} error={vectorError} hint="Un valor por ecuación, separados por espacios." />
              <SelectField label="Resolver con" value={via} onChange={(v) => setValue("via", v)} options={SOLVE_METHODS} />
            </>
          )}
          {method === "iteracion-cholesky" && <NumberField label="Iteraciones" value={values.iter} onChange={(v) => setValue("iter", v)} error={iterations.ok ? null : iterations.error} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok && matrix && !error ? (
        <Results exact={parsed.value} a={matrix} method={method} b={vector?.ok && parsed.ok ? exactVector(values.b, n) : null} via={via} iterations={iterations.ok ? iterations.value : null} vectorError={vectorError} />
      ) : (
        <InvalidNotice>Corrige la matriz para ver el resultado.</InvalidNotice>
      )}
    </ToolLayout>
  )
}

// Las fracciones exactas de b (vacío: 1, 2, 3…).
function exactVector(text: string, n: number) {
  const parsed = parseMatrix(text.trim() === "" ? Array.from({ length: n }, (_, i) => String(i + 1)).join(" ") : text, 100)
  return parsed.ok && parsed.value.length === 1 && parsed.value[0].length === n ? parsed.value[0] : null
}

function Results({ exact, a, method, b, via, iterations, vectorError }: { exact: Matrix; a: Real; method: Method; b: Matrix[number] | null; via: SolveVia; iterations: number | null; vectorError: string | null }) {
  if (method === "lu-sin-pivoteo") return <LuNoPivotResults a={exact} />
  if (method === "ldlt") return <LdltResults a={exact} />
  if (method === "qr-completa") return <QrFullResults a={exact} />
  if (method === "resolver") return b && !vectorError ? <SolveResults a={exact} b={b} via={via} /> : <InvalidNotice>Corrige el vector b para ver el resultado.</InvalidNotice>
  if (method === "iteracion-cholesky") return iterations ? <CholeskyIterationResults a={exact} iterations={iterations} /> : <InvalidNotice>Corrige el número de iteraciones.</InvalidNotice>
  if (method === "cholesky") {
    const result = cholesky(a)
    if (!result.ok) return <ResultCard label="Cholesky" value="No se puede factorizar" detail={result.error} />
    return (
      <>
        <ResultCard label="Cholesky" value="A = G·Gᵀ" detail="A es simétrica y definida positiva; G tiene la diagonal positiva." />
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
        <ResultCard label="Descomposición QR reducida" value="A = Q·R" detail={rankDeficient ? "Las columnas de A son dependientes: R tiene algún cero en la diagonal." : "Q con columnas ortonormales y R triangular superior."} />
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
  return (
    <>
      <ResultCard label="Descomposición LU" value="P·A = L·U" detail={`${swaps === 0 ? "Sin intercambios de filas" : `${swaps} ${swaps === 1 ? "intercambio" : "intercambios"} de filas`}${singular ? " · A es singular" : ""}.`} />
      <MathBlock tex={`P=${realMatrixTex(p)}`} />
      <MathBlock tex={`L=${realMatrixTex(l)}`} />
      <MathBlock tex={`U=${realMatrixTex(u)}`} />
      <Steps title="Cómo se calcula">
        <p>En cada columna se sube como pivote la entrada de mayor valor absoluto y se anulan las de debajo; los multiplicadores forman L.</p>
      </Steps>
    </>
  )
}
