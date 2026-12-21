"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { complexTex } from "@/lib/tools/algebra/eigen"
import { fractionTex } from "@/lib/tools/algebra/fraction"
import { matrixTex, parseMatrix, type Matrix } from "@/lib/tools/algebra/matrix"
import { realMatrixTex } from "@/lib/tools/algebra/real-tex"
import { triangularize } from "@/lib/tools/algebra/triangularize"
import { formatNumber } from "@/lib/tools/format"
import { bestRankApproximation, toReal } from "@/lib/tools/numeric/vector-norms"
import {
  adjoint,
  classify,
  departureFromNormality,
  frobeniusC,
  MAX_COMPLEX_SIDE,
  moorePenrose,
  multiplyC,
  parseComplexMatrix,
  productPseudoinverse,
  schur,
  subtractC,
  identityC,
  type CMatrix,
} from "@/lib/tools/numeric/schur"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "schur", label: "Triangularización, Schur y tipo de matriz" },
  { value: "moore", label: "Comprobaciones de la SVD y la pseudoinversa" },
] as const
type Mode = (typeof MODES)[number]["value"]

const DEFAULTS = { modo: "schur", a: "1 2\n-2 1", m: "1 2\n3 4\n4 6", b2: "1 0\n1 1", k: "1" }

const complexMatrixTex = (m: CMatrix) => `\\begin{pmatrix}${m.map((row) => row.map(complexTex).join("&")).join("\\\\")}\\end{pmatrix}`

export function SchurTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.find((item) => item.value === values.modo)?.value ?? "schur"
  const complexA = useMemo(() => parseComplexMatrix(values.a), [values.a])
  const squareError = !complexA.ok ? complexA.error : complexA.value.length !== complexA.value[0].length ? "La matriz tiene que ser cuadrada." : null
  const real = useMemo(() => parseMatrix(values.m), [values.m])
  const second = useMemo(() => parseMatrix(values.b2), [values.b2])
  const k = parseIntegerIn(values.k, "k", 0, real.ok ? Math.min(real.value.length, real.value[0].length) : 8)
  const secondError = !second.ok ? second.error : real.ok && real.value[0].length !== second.value.length ? `B necesita ${real.value[0].length} filas para poder hacer A·B.` : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres ver" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "schur" ? (
            <TextAreaField label="Matriz A" value={values.a} onChange={(v) => setValue("a", v)} error={squareError} hint={`Cuadrada, hasta ${MAX_COMPLEX_SIDE}×${MAX_COMPLEX_SIDE}. Admite complejos sin espacios: 1+2i, -i, 3.`} />
          ) : (
            <>
              <TextAreaField label="Matriz A (real, puede ser rectangular)" value={values.m} onChange={(v) => setValue("m", v)} error={real.ok ? null : real.error} />
              <NumberField label="Rango k de Eckart-Young" value={values.k} onChange={(v) => setValue("k", v)} error={k.ok ? null : k.error} />
              <TextAreaField label="Matriz B (para comparar (AB)⁺ con B⁺A⁺)" value={values.b2} onChange={(v) => setValue("b2", v)} error={secondError} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "schur" ? (
        complexA.ok && !squareError ? <SchurResults a={complexA.value} text={values.a} /> : <InvalidNotice>Corrige la matriz para ver el resultado.</InvalidNotice>
      ) : real.ok ? (
        <MooreResults a={real.value} k={k.ok ? k.value : 1} b={second.ok && !secondError ? second.value : null} />
      ) : (
        <InvalidNotice>Corrige la matriz para ver el resultado.</InvalidNotice>
      )}
    </ToolLayout>
  )
}

function Flag({ label, value }: { label: string; value: boolean }) {
  return <Stat label={label} value={value ? "Sí" : "No"} />
}

function SchurResults({ a, text }: { a: CMatrix; text: string }) {
  const decomposition = useMemo(() => schur(a), [a])
  const kind = useMemo(() => classify(a, decomposition), [a, decomposition])
  const exactMatrix = useMemo(() => {
    const parsed = parseMatrix(text)
    return parsed.ok && parsed.value.length === parsed.value[0].length ? parsed.value : null
  }, [text])
  const exact = useMemo(() => (exactMatrix ? triangularize(exactMatrix) : null), [exactMatrix])
  const { u, t, eigenvalues } = decomposition
  const n = a.length
  const reconstruction = frobeniusC(subtractC(multiplyC(multiplyC(u, t), adjoint(u)), a))
  const unitarity = frobeniusC(subtractC(multiplyC(adjoint(u), u), identityC(n)))
  const departure = departureFromNormality(a, eigenvalues)
  const tags = [
    kind.symmetric ? "simétrica" : kind.hermitian ? "hermítica" : null,
    kind.antisymmetric ? "antisimétrica" : kind.antihermitian ? "antihermítica" : null,
    kind.orthogonal ? "ortogonal" : kind.unitary ? "unitaria" : null,
    kind.normal ? "normal" : "no normal",
    kind.positiveDefinite ? "definida positiva" : kind.positiveSemidefinite ? "semidefinida positiva" : null,
    kind.nilpotent ? "nilpotente" : null,
  ].filter(Boolean)
  return (
    <>
      <ResultCard
        label="Valores propios (la diagonal de T)"
        value={<span className="text-2xl">{eigenvalues.map((value) => complexTex(value).replace(/\{,\}/g, ",")).join(";  ")}</span>}
        detail={`La matriz es ${tags.join(", ")}.${decomposition.converged ? "" : " El algoritmo no ha llegado a converger."}`}
        statement={<MathBlock tex={`A=${complexMatrixTex(a)}`} />}
      />
      <div className="grid gap-2 sm:grid-cols-2">
        <MathBlock tex={`U=${complexMatrixTex(u)}`} />
        <MathBlock tex={`T=${complexMatrixTex(t)}`} />
      </div>
      <StatGrid>
        <Stat label="‖A − UTU*‖_F" value={formatNumber(reconstruction, 3)} />
        <Stat label="‖U*U − I‖_F" value={formatNumber(unitarity, 3)} />
        <Stat label="‖A‖_F² − Σ|λᵢ|²" value={formatNumber(Math.abs(departure) < 1e-9 ? 0 : departure, 6)} />
      </StatGrid>
      <p className="rounded-lg border bg-muted/40 p-3 text-sm">
        {kind.normal
          ? "A es normal (AA* = A*A): por el teorema espectral T es diagonal, con los valores propios en la diagonal, y las columnas de U son una base ortonormal de vectores propios."
          : `A no es normal: T no es diagonal. La desviación de la normalidad ‖A‖_F² − Σ|λᵢ|² = ${formatNumber(departure, 6)} es el tamaño de la parte estrictamente triangular de T (vale 0 si y solo si A es normal).`}
      </p>
      <StatGrid>
        <Flag label="A* = A (hermítica)" value={kind.hermitian} />
        <Flag label="A* = −A (antihermítica)" value={kind.antihermitian} />
        <Flag label="A*A = I (unitaria)" value={kind.unitary} />
        <Flag label="AA* = A*A (normal)" value={kind.normal} />
        <Flag label="Definida positiva" value={kind.positiveDefinite} />
        <Flag label="Nilpotente (todos los λ = 0)" value={kind.nilpotent} />
      </StatGrid>
      {exact && (
        <ExactTriangularization exact={exact} a={exactMatrix!} />
      )}
      <Steps title="Cómo se calcula">
        <p>Se aplica el algoritmo QR con desplazamientos (en aritmética compleja), acumulando las transformaciones unitarias: A = UTU* con U unitaria y T triangular superior.</p>
        <MathBlock tex="A=UTU^{*},\qquad U^*U=I,\qquad \operatorname{diag}(T)=(\lambda_1,\dots,\lambda_n),\qquad \|A\|_F^2=\sum|\lambda_i|^2+\|N\|_F^2" />
        <p>Toda matriz cuadrada compleja tiene una factorización de Schur; las normales son exactamente las que tienen N = 0.</p>
      </Steps>
    </>
  )
}

function ExactTriangularization({ exact, a }: { exact: ReturnType<typeof triangularize>; a: Matrix }) {
  if (!exact.ok) return <p className="rounded-lg border bg-muted/40 p-3 text-sm">Triangularización exacta (con fracciones): {exact.error}</p>
  return (
    <Steps title="Triangularización exacta del curso: T = P⁻¹AP con fracciones">
      <p>Algoritmo del apunte: se toma un valor propio y un vector propio, se completa a una base y se repite con el bloque que queda.</p>
      {exact.steps.map((step, i) => (
        <div key={i} className="space-y-1">
          <p>
            Paso {i + 1} (bloque de {step.size}×{step.size}): λ = <MathBlock display={false} tex={fractionTex(step.eigenvalue)} />, vector propio <MathBlock display={false} tex={`v=${matrixTex(step.vector.map((value) => [value]))}`} />.
          </p>
          <MathBlock tex={`P_{${i + 1}}=${matrixTex(step.basis)},\\qquad P_{${i + 1}}^{-1}BP_{${i + 1}}=${matrixTex(step.transformed)}`} />
        </div>
      ))}
      <MathBlock tex={`P=${matrixTex(exact.p)},\\qquad T=P^{-1}AP=${matrixTex(exact.t)}`} />
      <MathBlock tex={`A=${matrixTex(a)}`} />
      <p>Esta P no es unitaria; la de Schur (arriba) sí, porque ortonormaliza esa base por Gram-Schmidt.</p>
    </Steps>
  )
}

function MooreResults({ a, k, b }: { a: Matrix; k: number; b: Matrix | null }) {
  const real = useMemo(() => toReal(a), [a])
  const report = useMemo(() => moorePenrose(real), [real])
  const rank = useMemo(() => bestRankApproximation(real, k), [real, k])
  const product = useMemo(() => (b ? productPseudoinverse(real, toReal(b)) : null), [real, b])
  const [m, n] = [real.length, real[0].length]
  const allHold = report.conditions.every((condition) => condition.error < 1e-9)
  return (
    <>
      <ResultCard
        label="Pseudoinversa de Moore-Penrose A⁺"
        value={allHold ? "Cumple las 4 condiciones" : "No cumple alguna condición"}
        detail={`A es de ${m}×${n} con rango ${report.rank}. A⁺ = VΣ⁺Uᵀ es la única matriz que cumple las cuatro condiciones.`}
        statement={<MathBlock tex={`A=${matrixTex(a)},\\qquad A^{+}=${realMatrixTex(report.pinv, 6)}`} />}
      />
      <DataTable
        caption="Las cuatro condiciones de Moore-Penrose (error máximo entre los dos lados)"
        columns={["Condición", "Error"]}
        rows={report.conditions.map((condition) => ({ key: condition.label, cells: [<MathBlock key="t" display={false} tex={condition.tex} />, formatNumber(condition.error, 3)] }))}
      />
      <DataTable
        caption="Otras comprobaciones"
        columns={["Comprobación", "Resultado"]}
        rows={[
          report.determinant
            ? { key: "det", cells: [<MathBlock key="t" display={false} tex="|\det A|=\prod\sigma_i" />, `${formatNumber(report.determinant.abs, 8)} = ${formatNumber(report.determinant.product, 8)}`] }
            : { key: "det", cells: ["|det A| = Πσᵢ", "Solo para matrices cuadradas"] },
          report.formulaTex
            ? { key: "formula", cells: [<MathBlock key="t" display={false} tex={report.formulaTex} />, `error ${formatNumber(report.formulaError ?? 0, 3)} (rango máximo por ${report.fullColumnRank ? "columnas" : "filas"})`] }
            : { key: "formula", cells: ["A⁺ = (AᵀA)⁻¹Aᵀ o Aᵀ(AAᵀ)⁻¹", "Hace falta rango máximo por columnas o por filas"] },
          { key: "rank", cells: [<MathBlock key="t" display={false} tex={`\\|A-A_{${k}}\\|_2=\\sigma_{${k + 1}}`} />, `${formatNumber(rank.spectralError, 8)} = ${formatNumber(rank.predictedSpectral, 8)}`] },
        ]}
      />
      <StatGrid>
        <Stat label="Valores singulares σ" value={report.singularValues.map((value) => formatNumber(value, 5)).join("; ")} />
        <Stat label="Rango" value={report.rank} />
      </StatGrid>
      {product && (
        <>
          <DataTable
            caption="(AB)⁺ frente a B⁺A⁺: en general no coinciden"
            columns={["Matriz", "Valor"]}
            rows={[
              { key: "left", cells: [<MathBlock key="a" display={false} tex="(AB)^{+}" />, <MathBlock key="b" display={false} tex={realMatrixTex(product.left, 5)} />] },
              { key: "right", cells: [<MathBlock key="a" display={false} tex="B^{+}A^{+}" />, <MathBlock key="b" display={false} tex={realMatrixTex(product.right, 5)} />] },
            ]}
          />
          <p className="rounded-lg border bg-muted/40 p-3 text-sm">
            {product.equal ? "Aquí sí coinciden (por ejemplo, si A es invertible o B es ortogonal)." : `No coinciden (diferencia máxima ${formatNumber(product.difference, 4)}): a diferencia de la inversa, (AB)⁺ ≠ B⁺A⁺ en general.`}
          </p>
        </>
      )}
      <Steps title="Las cuatro condiciones">
        <MathBlock tex="AA^{+}A=A,\qquad A^{+}AA^{+}=A^{+},\qquad (AA^{+})^{*}=AA^{+},\qquad (A^{+}A)^{*}=A^{+}A" />
        <p>
          Si A tiene rango máximo por columnas, A⁺ = (A*A)⁻¹A* y A⁺A = I; si lo tiene por filas, A⁺ = A*(AA*)⁻¹ y AA⁺ = I. Con A invertible, A⁺ = A⁻¹.
        </p>
      </Steps>
    </>
  )
}
