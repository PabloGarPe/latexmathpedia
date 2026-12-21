"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { PlotChart, SERIES_STYLES } from "@/components/tools/plot-chart"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import { IterativeBounds } from "@/components/tools/tools/iterative-bounds-panel"
import { numbers, parseAugmented, parseVector } from "@/components/tools/tools/matrix-input"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { fraction, isZero, parseFraction, toNumber, type Fraction } from "@/lib/tools/algebra/fraction"
import { matrixTex, type Matrix } from "@/lib/tools/algebra/matrix"
import { realMatrixTex } from "@/lib/tools/algebra/real-tex"
import { formatNumber } from "@/lib/tools/format"
import { NORM_KINDS, type NormKind } from "@/lib/tools/numeric/conditioning"
import {
  exactSolution,
  iterate,
  iterationMatrix,
  MAX_SYSTEM,
  optimalOmega,
  spectralRadius,
  strictlyDiagonallyDominant,
  symmetricPositiveDefinite,
  type IterativeMethod,
} from "@/lib/tools/numeric/iterative"
import { parseIntegerIn, parsePositive } from "@/lib/tools/stats/inputs"

const METHODS = [
  { value: "jacobi", label: "Jacobi" },
  { value: "gauss-seidel", label: "Gauss-Seidel" },
  { value: "sor", label: "SOR (sobrerrelajación)" },
] as const

const NORM_OPTIONS = NORM_KINDS.map((item) => ({ value: item.value, label: `Norma ${item.label}` }))
const DEFAULTS = { s: "4 -1 0 3\n-1 4 -1 2\n0 -1 4 3", x0: "", metodo: "gauss-seidel", omega: "1,1", tol: "0,000001", max: "50", norma: "inf" }
const MAX_ITERATIONS = 200

export function IterativeTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const method: IterativeMethod = METHODS.find((item) => item.value === values.metodo)?.value ?? "gauss-seidel"
  const system = useMemo(() => parseAugmented(values.s, MAX_SYSTEM), [values.s])
  const square = system.ok && system.a.length === system.a[0].length
  const zeroDiagonal = system.ok && square && system.a.some((row, i) => isZero(row[i]))
  const systemError = !system.ok ? system.error : !square ? "Hacen falta tantas ecuaciones como incógnitas." : zeroDiagonal ? "Hay un 0 en la diagonal: reordena las ecuaciones." : null
  const x0 = system.ok ? parseVector(values.x0, system.a[0].length, 0) : null
  const omega = parseFraction(values.omega)
  const omegaError = !omega || toNumber(omega) <= 0 || toNumber(omega) >= 2 ? "ω tiene que estar entre 0 y 2, sin incluirlos." : null
  const tolerance = parsePositive(values.tol, "La tolerancia")
  const max = parseIntegerIn(values.max, "El máximo de iteraciones", 1, MAX_ITERATIONS)
  const kind: NormKind = NORM_KINDS.find((item) => item.value === values.norma)?.value ?? "inf"

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Sistema [A | b]" value={values.s} onChange={(v) => setValue("s", v)} error={systemError} hint={`Una ecuación por línea: coeficientes y término independiente. Hasta ${MAX_SYSTEM} incógnitas.`} />
          <SelectField label="Método (tabla detallada)" value={method} onChange={(v) => setValue("metodo", v)} options={METHODS} />
          <NumberField label="ω de SOR" value={values.omega} onChange={(v) => setValue("omega", v)} error={omegaError} />
          <TextField label="Vector inicial x⁽⁰⁾ (vacío = ceros)" value={values.x0} onChange={(v) => setValue("x0", v)} error={x0 && !x0.ok ? x0.error : null} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Tolerancia" value={values.tol} onChange={(v) => setValue("tol", v)} error={tolerance.ok ? null : tolerance.error} />
            <NumberField label="Máx. iteraciones" value={values.max} onChange={(v) => setValue("max", v)} error={max.ok ? null : max.error} />
          </div>
          <SelectField label="Norma para las cotas de error" value={kind} onChange={(v) => setValue("norma", v)} options={NORM_OPTIONS} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {system.ok && !systemError && x0?.ok && omega && !omegaError && tolerance.ok && max.ok ? (
        <Results a={system.a} b={system.b} x0={x0.value} method={method} omega={omega} tolerance={tolerance.value} max={max.value} kind={kind} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({ a, b, x0, method, omega, tolerance, max, kind }: { a: Matrix; b: Fraction[]; x0: number[]; method: IterativeMethod; omega: Fraction; tolerance: number; max: number; kind: NormKind }) {
  const theory = useMemo(() => {
    const methods = METHODS.map(({ value, label }) => {
      const iteration = iterationMatrix(a, b, value, omega)
      return { value, label, ...iteration, radius: spectralRadius(iteration.matrix) }
    })
    return { methods, dominant: strictlyDiagonallyDominant(a), spd: symmetricPositiveDefinite(a), best: optimalOmega(a), solution: exactSolution(a, b) }
  }, [a, b, omega])
  const real = numbers(a)
  const rhs = b.map(toNumber)
  const runs = theory.methods.map((item) => ({ ...item, ...iterate(real, rhs, x0, item.value, toNumber(omega), tolerance, max) }))
  const chosen = runs.find((item) => item.value === method)!
  const last = chosen.rows[chosen.rows.length - 1]
  const unknowns = x0.map((_, i) => `x${i + 1}`)

  return (
    <>
      <ResultCard
        label={`${chosen.label}: ${chosen.converged ? `converge en ${last.k} iteraciones` : chosen.diverged ? "diverge" : `no llega a la tolerancia en ${last.k} iteraciones`}`}
        value={chosen.diverged ? "—" : `(${last.x.map((v) => formatNumber(v, 6)).join("; ")})`}
        detail={`ρ(B) = ${formatNumber(chosen.radius, 6)}: ${chosen.radius < 1 ? "converge para cualquier x⁽⁰⁾" : "no converge para cualquier x⁽⁰⁾"}`}
      />
      <StatGrid>
        <Stat label="¿Diagonal estrictamente dominante?" value={theory.dominant ? "Sí" : "No"} />
        <Stat label="¿Simétrica definida positiva?" value={theory.spd ? "Sí" : "No"} />
        <Stat label="ω óptimo (tridiagonal)" value={theory.best == null ? "No aplica" : formatNumber(theory.best, 6)} />
      </StatGrid>
      <p className="rounded-lg border bg-muted/40 p-3 text-sm">
        {theory.dominant
          ? "Por ser A estrictamente diagonal dominante, Jacobi y Gauss-Seidel convergen."
          : theory.spd
            ? "Por ser A simétrica definida positiva, Gauss-Seidel y SOR con 0 < ω < 2 convergen. Jacobi puede no hacerlo."
            : "Ni la dominancia diagonal ni la simetría definida positiva lo aseguran: decide el radio espectral ρ(B) < 1."}
      </p>
      <DataTable
        caption="Comparación de los tres métodos"
        columns={["Método", "ρ(B)", "Iteraciones", "Residuo final"]}
        rows={runs.map((item) => {
          const end = item.rows[item.rows.length - 1]
          return { key: item.value, highlighted: item.value === method, cells: [item.label, formatNumber(item.radius, 6), item.converged ? end.k : item.diverged ? "diverge" : `> ${end.k}`, formatNumber(end.residual, 3)] }
        })}
      />
      <PlotChart
        yLog
        label="Norma infinito del residuo de cada método frente al número de iteración"
        xLabel="iteración k"
        series={runs.map((item, i) => ({ label: item.label, markers: true, ...SERIES_STYLES[i], points: item.rows.map((row) => ({ x: row.k, y: row.residual })) }))}
      />
      <IterativeBounds b={numbers(chosen.matrix)} xs={chosen.rows.map((row) => row.x)} exact={theory.solution} kind={kind} epsilon={tolerance} method={chosen.label} radius={chosen.radius} />
      <DataTable
        caption={`Iteraciones con ${chosen.label}`}
        columns={["k", ...unknowns, "‖b − Ax‖∞"]}
        rows={chosen.rows.map((row) => ({ key: row.k, cells: [row.k, ...row.x.map((v) => formatNumber(v, 7)), formatNumber(row.residual, 3)] }))}
      />
      {theory.solution && <p className="text-sm text-muted-foreground">Solución exacta: ({theory.solution.map((v) => formatNumber(v, 8)).join("; ")}).</p>}
      <Steps title="Matriz de iteración x⁽ᵏ⁺¹⁾ = B x⁽ᵏ⁾ + c">
        <MathBlock tex={"A=D+L+U,\\quad B_J=-D^{-1}(L+U),\\quad B_{GS}=-(D+L)^{-1}U,\\quad B_\\omega=(D+\\omega L)^{-1}\\big((1-\\omega)D-\\omega U\\big)"} />
        {chosen.matrix.flat().every((v) => v.d < fraction(1000).n) ? <MathBlock tex={`B=${matrixTex(chosen.matrix)}`} /> : <MathBlock tex={`B=${realMatrixTex(numbers(chosen.matrix))}`} />}
        <MathBlock tex={`c=${realMatrixTex(chosen.vector.map((v) => [toNumber(v)]))}`} />
      </Steps>
    </>
  )
}
