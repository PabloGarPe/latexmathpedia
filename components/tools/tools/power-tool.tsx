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
import { numbers, parseVector } from "@/components/tools/tools/matrix-input"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { eigen } from "@/lib/tools/algebra/eigen"
import { parseMatrix, type Matrix } from "@/lib/tools/algebra/matrix"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { convergenceRatio, powerIteration, type PowerVariant } from "@/lib/tools/numeric/power-method"
import { parseIntegerIn, parsePositive, parseReal } from "@/lib/tools/stats/inputs"

const VARIANTS = [
  { value: "potencia", label: "Potencia (autovalor dominante)" },
  { value: "inversa", label: "Potencia inversa (el de menor módulo)" },
  { value: "desplazada", label: "Inversa con desplazamiento (el más cercano a σ)" },
] as const

const DEFAULTS = { a: "4 1 2\n1 3 0\n2 0 5", x0: "1 1 1", metodo: "potencia", sigma: "3,4", tol: "0,00000001", max: "100" }
const MAX_SIDE_POWER = 6
const MAX_ITERATIONS = 300

export function PowerTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const variant: PowerVariant = VARIANTS.find((item) => item.value === values.metodo)?.value ?? "potencia"
  const matrix = useMemo(() => parseMatrix(values.a, MAX_SIDE_POWER), [values.a])
  const square = matrix.ok && matrix.value.length === matrix.value[0].length
  const x0 = matrix.ok ? parseVector(values.x0, matrix.value.length, 1) : null
  const sigma = parseReal(values.sigma, "σ")
  const tolerance = parsePositive(values.tol, "La tolerancia")
  const max = parseIntegerIn(values.max, "El máximo de iteraciones", 1, MAX_ITERATIONS)

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Matriz A" value={values.a} onChange={(v) => setValue("a", v)} error={!matrix.ok ? matrix.error : !square ? "La matriz tiene que ser cuadrada." : null} hint={`Una fila por línea, hasta ${MAX_SIDE_POWER}×${MAX_SIDE_POWER}.`} />
          <SelectField label="Método" value={variant} onChange={(v) => setValue("metodo", v)} options={VARIANTS} />
          {variant === "desplazada" && <NumberField label="Desplazamiento σ" value={values.sigma} onChange={(v) => setValue("sigma", v)} error={sigma.ok ? null : sigma.error} />}
          <TextField label="Vector inicial" value={values.x0} onChange={(v) => setValue("x0", v)} error={x0 && !x0.ok ? x0.error : null} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Tolerancia" value={values.tol} onChange={(v) => setValue("tol", v)} error={tolerance.ok ? null : tolerance.error} />
            <NumberField label="Máx. iteraciones" value={values.max} onChange={(v) => setValue("max", v)} error={max.ok ? null : max.error} />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {matrix.ok && square && x0?.ok && sigma.ok && tolerance.ok && max.ok ? (
        <Results matrix={matrix.value} x0={x0.value} variant={variant} shift={sigma.value} tolerance={tolerance.value} max={max.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

function Results({ matrix, x0, variant, shift, tolerance, max }: { matrix: Matrix; x0: number[]; variant: PowerVariant; shift: number; tolerance: number; max: number }) {
  const spectrum = useMemo(() => eigen(matrix).eigenvalues.flatMap((value) => Array.from({ length: value.algebraic }, () => value.approx)), [matrix])
  const a = numbers(matrix)
  const { rows, converged, problem } = powerIteration(a, x0, variant, shift, tolerance, max)
  const last = rows[rows.length - 1]
  const ratio = convergenceRatio(spectrum, variant, shift)
  // El autovalor al que debería ir, para medir el error.
  const real = spectrum.filter((value) => Math.abs(value.im) < 1e-12).map((value) => value.re)
  const target = real.length ? real.reduce((best, value) => (Math.abs(value - last.lambda) < Math.abs(best - last.lambda) ? value : best)) : null

  return (
    <>
      <ResultCard
        label={converged ? `Autovalor aproximado tras ${last.k} iteraciones` : `Sin converger tras ${last.k} iteraciones`}
        value={formatNumber(last.lambda, 10)}
        detail={`Autovector: (${last.vector.map((v) => formatNumber(v, 6)).join("; ")})`}
      />
      {(problem || !converged) && (
        <p role="alert" className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
          {problem ?? "No se ha estabilizado: puede que haya dos autovalores del mismo módulo (incluidos complejos conjugados) o que la razón esté muy cerca de 1."}
        </p>
      )}
      <StatGrid>
        <Stat label="Razón de convergencia |μ₂/μ₁|" value={ratio == null ? "—" : formatNumber(ratio, 5)} />
        <Stat label="Autovalores de A" value={spectrum.map((v) => (Math.abs(v.im) < 1e-12 ? formatNumber(v.re, 4) : `${formatNumber(v.re, 3)}${v.im < 0 ? "−" : "+"}${formatNumber(Math.abs(v.im), 3)}i`)).join("; ")} />
      </StatGrid>
      {target != null && (
        <PlotChart
          yLog
          label="Error del cociente de Rayleigh frente al número de iteración"
          xLabel="iteración k"
          series={[{ label: "|λₖ − λ|", markers: true, ...SERIES_STYLES[0], points: rows.map((row) => ({ x: row.k, y: Math.abs(row.lambda - target) })) }]}
        />
      )}
      <DataTable
        caption="Iteraciones: vector normalizado (norma infinito) y cociente de Rayleigh"
        columns={["k", "λₖ", "|λₖ − λₖ₋₁|", ...x0.map((_, i) => `x${i + 1}`)]}
        rows={rows.map((row) => ({ key: row.k, cells: [row.k, formatNumber(row.lambda, 10), row.k === 0 ? "—" : formatNumber(row.change, 3), ...row.vector.map((v) => formatNumber(v, 6))] }))}
      />
      <Steps>
        <MathBlock
          tex={
            variant === "potencia"
              ? "y^{(k)}=Ax^{(k-1)},\\qquad x^{(k)}=\\frac{y^{(k)}}{\\|y^{(k)}\\|_\\infty}"
              : `(A${variant === "desplazada" ? `-${texNumber(shift)}I` : ""})\\,y^{(k)}=x^{(k-1)},\\qquad x^{(k)}=\\frac{y^{(k)}}{\\|y^{(k)}\\|_\\infty}`
          }
        />
        <MathBlock tex={"\\lambda_k=\\frac{x^{(k)T}Ax^{(k)}}{x^{(k)T}x^{(k)}}"} />
        <p>Los μ son los autovalores de la matriz que se multiplica en cada paso: los de A, los de A⁻¹ o los de (A − σI)⁻¹.</p>
      </Steps>
    </>
  )
}
