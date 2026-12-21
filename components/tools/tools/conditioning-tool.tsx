"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { toNumber, type Fraction } from "@/lib/tools/algebra/fraction"
import { parseMatrix, type Matrix } from "@/lib/tools/algebra/matrix"
import { realMatrixTex } from "@/lib/tools/algebra/real-tex"
import { formatNumber } from "@/lib/tools/format"
import { analysePerturbation, conditionNumbers, determinantReal, nearestSingular, NORM_KINDS, worstCase, type NormKind } from "@/lib/tools/numeric/conditioning"
import { toReal, vectorNorm } from "@/lib/tools/numeric/vector-norms"

const MODES = [
  { value: "db", label: "Perturbar b (Δb)" },
  { value: "da", label: "Perturbar A y b (ΔA y Δb)" },
  { value: "singular", label: "Distancia a las matrices singulares" },
] as const
type Mode = (typeof MODES)[number]["value"]

const NORM_OPTIONS = NORM_KINDS.map((item) => ({ value: item.value, label: `Norma ${item.label}` }))
const DEFAULTS = { modo: "db", a: "1 1\n1 1,01", b: "2 2,01", db: "0 -0,01", da: "0 0\n0 0,0001", norma: "inf" }
const MAX_SIDE = 6

// Un vector de n fracciones (un valor por componente, separados por espacios).
function parseFractionVector(text: string, n: number): { ok: true; value: Fraction[] } | { ok: false; error: string } {
  const parsed = parseMatrix(text, 100)
  if (!parsed.ok) return parsed
  if (parsed.value.length !== 1 || parsed.value[0].length !== n) return { ok: false, error: `Hacen falta ${n} valores separados por espacios.` }
  return { ok: true, value: parsed.value[0] }
}

export function ConditioningTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.find((item) => item.value === values.modo)?.value ?? "db"
  const kind: NormKind = NORM_KINDS.find((item) => item.value === values.norma)?.value ?? "inf"
  const a = useMemo(() => parseMatrix(values.a, MAX_SIDE), [values.a])
  const n = a.ok ? a.value.length : 0
  const squareError = !a.ok ? a.error : a.value.length !== a.value[0].length ? "A tiene que ser cuadrada." : null
  const ready = a.ok && !squareError
  const b = ready ? parseFractionVector(values.b, n) : null
  const db = ready ? parseFractionVector(values.db, n) : null
  const da = useMemo(() => parseMatrix(values.da, MAX_SIDE), [values.da])
  const daError = !da.ok ? da.error : ready && (da.value.length !== n || da.value[0].length !== n) ? `ΔA tiene que ser de ${n}×${n}, como A.` : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres ver" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          <TextAreaField label="Matriz A" value={values.a} onChange={(v) => setValue("a", v)} error={squareError} hint={`Cuadrada, hasta ${MAX_SIDE}×${MAX_SIDE}. Prueba (1 1; 1 1,01).`} />
          {mode !== "singular" && (
            <>
              <TextField label="Vector b" value={values.b} onChange={(v) => setValue("b", v)} error={b && !b.ok ? b.error : null} />
              <TextField label="Perturbación Δb" value={values.db} onChange={(v) => setValue("db", v)} error={db && !db.ok ? db.error : null} />
              {mode === "da" && <TextAreaField label="Perturbación ΔA" value={values.da} onChange={(v) => setValue("da", v)} error={daError} />}
              <SelectField label="Norma" value={kind} onChange={(v) => setValue("norma", v)} options={NORM_OPTIONS} />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!ready ? (
        <InvalidNotice>Corrige la matriz para ver el resultado.</InvalidNotice>
      ) : mode === "singular" ? (
        <SingularResults a={a.value} />
      ) : b?.ok && db?.ok && (mode === "db" || (da.ok && !daError)) ? (
        <PerturbationResults a={a.value} b={b.value} db={db.value} da={mode === "da" && da.ok ? da.value : null} kind={kind} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

const column = (values: number[]) => realMatrixTex(values.map((value) => [value]), 6)

function PerturbationResults({ a, b, db, da, kind }: { a: Matrix; b: Fraction[]; db: Fraction[]; da: Matrix | null; kind: NormKind }) {
  const result = useMemo(() => analysePerturbation(a, b, db, da, kind), [a, b, db, da, kind])
  const conditioning = useMemo(() => conditionNumbers(a), [a])
  const real = useMemo(() => toReal(a), [a])
  const worst = useMemo(() => (conditioning ? worstCase(real, vectorNorm(db.map(toNumber), 2) || 1e-6) : null), [conditioning, real, db])
  if (!result.ok || !conditioning) return <ResultCard label="Error y condicionamiento" value="No se puede" detail={result.ok ? "A es singular." : result.error} />
  const { report } = result
  const symbol = NORM_KINDS.find((item) => item.value === kind)!
  const kappas = NORM_KINDS.map((item) => ({ ...item, kappa: conditioning.kappa[item.value] }))
  const n = a.length
  const relation = (other: number) => conditioning.kappa["2"] / n <= other * (1 + 1e-9) && other <= n * conditioning.kappa["2"] * (1 + 1e-9)
  const withinBounds = report.upper != null && report.errorRel <= report.upper * (1 + 1e-9) && (report.lower == null || report.lower <= report.errorRel * (1 + 1e-9) + 1e-300)
  return (
    <>
      <ResultCard
        label={`Error relativo ‖Δx‖/‖x‖ en la norma ${symbol.label}`}
        value={formatNumber(report.errorRel, 6)}
        detail={
          report.upper == null
            ? "No se cumple la hipótesis ‖A⁻¹‖‖ΔA‖ < 1: la cota no se puede aplicar."
            : `Cota: ${report.lower != null ? `${formatNumber(report.lower, 4)} ≤ ` : ""}error ≤ ${formatNumber(report.upper, 6)} (${withinBounds ? "se cumple" : "no se cumple"}). Se pierden unas ${formatNumber(Math.log10(report.kappa), 3)} cifras.`
        }
        statement={<MathBlock tex={`\\text{Resuelve }Ax=b\\ \\text{y }${da ? "(A+\\Delta A)" : "A"}\\hat x=b+\\Delta b,\\quad \\kappa_{${symbol.tex}}(A)=${formatNumber(report.kappa, 6)}`} />}
      />
      <StatGrid>
        <Stat label="Error absoluto ‖Δx‖" value={formatNumber(report.errorAbs, 6)} />
        <Stat label="Residuo ‖b − Ax̂‖" value={formatNumber(report.residualAbs, 6)} />
        <Stat label="Residuo relativo" value={formatNumber(report.residualRel, 6)} />
        <Stat label="‖Δb‖/‖b‖" value={formatNumber(report.inputRelative.b, 6)} />
        {da && <Stat label="‖ΔA‖/‖A‖" value={formatNumber(report.inputRelative.a, 6)} />}
        <Stat label="Amplificación ‖Δx‖/‖x‖ ÷ ‖Δb‖/‖b‖" value={report.inputRelative.b > 0 ? formatNumber(report.errorRel / report.inputRelative.b, 5) : "—"} />
      </StatGrid>
      <DataTable
        caption="Solución exacta, solución del sistema perturbado y la diferencia"
        columns={["i", "x", "x̂", "Δx = x̂ − x"]}
        rows={report.x.map((value, i) => ({ key: i, cells: [i + 1, formatNumber(value, 8), formatNumber(report.xHat[i], 8), formatNumber(report.dx[i], 6)] }))}
      />
      <DataTable
        caption="Número de condición en cada norma (κ = ‖A‖·‖A⁻¹‖)"
        columns={["Norma", "‖A‖", "‖A⁻¹‖", "κ(A)", "Cifras que se pierden"]}
        rows={kappas.map((item) => ({
          key: item.value,
          highlighted: item.value === kind,
          cells: [item.label, formatNumber(conditioning.normA[item.value], 6), formatNumber(conditioning.normInverse[item.value], 6), formatNumber(item.kappa, 6), formatNumber(Math.log10(item.kappa), 3)],
        }))}
      />
      <StatGrid>
        <Stat label="κ₂/n ≤ κ₁ ≤ n·κ₂" value={relation(conditioning.kappa["1"]) ? "Se cumple" : "No"} />
        <Stat label="κ₂/n ≤ κ∞ ≤ n·κ₂" value={relation(conditioning.kappa.inf) ? "Se cumple" : "No"} />
      </StatGrid>
      {report.hypothesis && (
        <p className="rounded-lg border bg-muted/40 p-3 text-sm">
          Hipótesis ‖A⁻¹‖‖ΔA‖ = {formatNumber(report.hypothesis.value, 6)} {report.hypothesis.holds ? "< 1: A + ΔA sigue siendo invertible y la cota vale." : "≥ 1: A + ΔA podría ser singular y la cota no se puede aplicar."}
        </p>
      )}
      {worst && (
        <DataTable
          caption={`El peor caso de la norma 2 con ‖Δb‖₂ = ${formatNumber(vectorNorm(worst.db, 2), 4)}: la cota κ₂‖Δb‖/‖b‖ se alcanza con igualdad`}
          columns={["Vector", "Valor"]}
          rows={[
            { key: "b", cells: [<MathBlock key="b" tex="b=u_1\ (\text{el que }A\text{ más estira})" display={false} />, <MathBlock key="bv" tex={`(${worst.b.map((v) => formatNumber(v, 5)).join(";\\,")})`} display={false} />] },
            { key: "db", cells: [<MathBlock key="d" tex="\Delta b=\varepsilon u_n\ (\text{el que menos})" display={false} />, <MathBlock key="dv" tex={`(${worst.db.map((v) => formatNumber(v, 5)).join(";\\,")})`} display={false} />] },
            { key: "k", cells: ["κ₂ = σ₁/σₙ", formatNumber(worst.kappa2, 6)] },
          ]}
        />
      )}
      <Steps title="Las cotas">
        <MathBlock tex="\frac{1}{\kappa(A)}\frac{\|\Delta b\|}{\|b\|}\le\frac{\|\Delta x\|}{\|x\|}\le\kappa(A)\frac{\|\Delta b\|}{\|b\|}" />
        <MathBlock tex="\frac{\|\Delta x\|}{\|x\|}\le\frac{\kappa(A)}{1-\kappa(A)\frac{\|\Delta A\|}{\|A\|}}\Big(\frac{\|\Delta b\|}{\|b\|}+\frac{\|\Delta A\|}{\|A\|}\Big)\quad\text{si }\|A^{-1}\|\,\|\Delta A\|<1" />
        <MathBlock tex={`b=${column(b.map(toNumber))},\\quad x=${column(report.x)},\\quad \\hat x=${column(report.xHat)}`} />
        <p>El residuo pequeño no asegura un error pequeño: con κ grande, un x̂ con residuo diminuto puede estar lejos de la solución.</p>
      </Steps>
    </>
  )
}

function SingularResults({ a }: { a: Matrix }) {
  const real = useMemo(() => toReal(a), [a])
  const info = useMemo(() => nearestSingular(real), [real])
  const conditioning = useMemo(() => conditionNumbers(a), [a])
  const determinant = determinantReal(info.nearest)
  return (
    <>
      <ResultCard
        label="Distancia relativa a las matrices singulares δ₂(A)"
        value={formatNumber(info.delta, 6)}
        detail={conditioning ? `δ₂(A) = 1/κ₂(A) = 1/${formatNumber(conditioning.kappa["2"], 6)}. Hay que perturbar A un ${formatNumber(info.delta * 100, 4)} % para hacerla singular.` : "A ya es singular: δ = 0."}
        statement={<MathBlock tex="\delta_2(A)=\min_{S\ \text{singular}}\frac{\|A-S\|_2}{\|A\|_2}=\frac{\sigma_n}{\sigma_1}=\frac{1}{\kappa_2(A)}" />}
      />
      <StatGrid>
        <Stat label="σ₁ = ‖A‖₂" value={formatNumber(info.sigmaMax, 8)} />
        <Stat label="σₙ" value={formatNumber(info.sigmaMin, 8)} />
        <Stat label="‖A − S‖₂" value={formatNumber(info.distance, 8)} />
        <Stat label="det S" value={formatNumber(determinant, 3)} />
      </StatGrid>
      <MathBlock tex={`S=A-\\sigma_nu_nv_n^{T}=${realMatrixTex(info.nearest, 8)}`} />
      <Steps title="Por qué">
        <p>
          Con la SVD A = UΣVᵀ, la matriz S = A − σₙuₙvₙᵀ tiene rango n − 1 (es singular) y ‖A − S‖₂ = σₙ. Ninguna singular está más cerca (Eckart-Young), así que δ₂(A) = σₙ/σ₁ = 1/κ₂(A).
        </p>
        <MathBlock tex="\frac{1}{\kappa(A)}\le\delta(A)\le1\ \text{(cualquier norma inducida)},\qquad A\ \text{singular}\iff\delta(A)=0" />
        <p>Una matriz con κ grande está muy cerca de ser singular: un cambio relativo de 1/κ en sus entradas basta para perder la inversa.</p>
      </Steps>
    </>
  )
}
