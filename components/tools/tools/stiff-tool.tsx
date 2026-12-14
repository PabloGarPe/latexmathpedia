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
import { parseMatrix } from "@/lib/tools/algebra/matrix"
import { formatNumber, texNumber } from "@/lib/tools/format"
import { amplification, stabilityRegion } from "@/lib/tools/numeric/multistep"
import { applyMatrix, eigenvalues, exponential, maxStableStep, ONE_STEP_METHODS, solveLinear, stiffnessRatio, type Matrix2, type OneStepId, type Vector2 } from "@/lib/tools/numeric/stiff"
import { parsePositive } from "@/lib/tools/stats/inputs"

const DEFAULTS = { a: "-7 -3\n6 2", y0: "1 0", h: "0,6", fin: "6", metodo: "euler" }
const MAX_STEPS = 2000

function parseSystem(text: string): { ok: true; value: Matrix2 } | { ok: false; error: string } {
  const parsed = parseMatrix(text, 2)
  if (!parsed.ok) return parsed
  if (parsed.value.length !== 2 || parsed.value[0].length !== 2) return { ok: false, error: "La matriz tiene que ser 2×2." }
  return { ok: true, value: numbers(parsed.value) as Matrix2 }
}

export function StiffTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const method: OneStepId = ONE_STEP_METHODS.find((item) => item.id === values.metodo)?.id ?? "euler"
  const matrix = useMemo(() => parseSystem(values.a), [values.a])
  const start = parseVector(values.y0, 2, 1)
  const h = parsePositive(values.h, "h")
  const end = parsePositive(values.fin, "El tiempo final")
  const steps = h.ok && end.ok ? Math.round(end.value / h.value) : 0
  const stepsError = h.ok && end.ok && (steps < 1 || steps > MAX_STEPS) ? `Salen ${steps} pasos: tiene que haber entre 1 y ${MAX_STEPS}.` : null

  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Matriz A de y′ = Ay" value={values.a} onChange={(v) => setValue("a", v)} rows={2} error={matrix.ok ? null : matrix.error} />
          <TextField label="y(0)" value={values.y0} onChange={(v) => setValue("y0", v)} error={start.ok ? null : start.error} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Paso h" value={values.h} onChange={(v) => setValue("h", v)} error={h.ok ? stepsError : h.error} />
            <NumberField label="Hasta t =" value={values.fin} onChange={(v) => setValue("fin", v)} error={end.ok ? null : end.error} />
          </div>
          <SelectField label="Método" value={method} onChange={(v) => setValue("metodo", v)} options={ONE_STEP_METHODS.map(({ id, label }) => ({ value: id, label }))} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {matrix.ok && start.ok && h.ok && end.ok && !stepsError ? (
        <Results a={matrix.value} start={start.value as Vector2} h={h.value} n={steps} method={method} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

const complexText = ({ re, im }: { re: number; im: number }) => (Math.abs(im) < 1e-12 ? formatNumber(re, 5) : `${formatNumber(re, 5)} ${im < 0 ? "−" : "+"} ${formatNumber(Math.abs(im), 5)}i`)
const stepText = (value: number) => (value === Infinity ? "Cualquiera" : value === 0 ? "Ninguno" : `h ≤ ${formatNumber(value, 5)}`)

function Results({ a, start, h, n, method }: { a: Matrix2; start: Vector2; h: number; n: number; method: OneStepId }) {
  const item = ONE_STEP_METHODS.find((entry) => entry.id === method)!
  const lambdas = eigenvalues(a)
  const points = lambdas.map((lambda) => ({ re: h * lambda.re, im: h * lambda.im }))
  const factors = points.map((z) => amplification(method, z))
  const stable = factors.every((factor) => factor <= 1 + 1e-9)
  const ratio = stiffnessRatio(lambdas)
  const solution = solveLinear(method, a, start, h, n)
  if (!solution) return <InvalidNotice>Con este h la ecuación implícita no tiene solución única (I − hA es singular): cambia el paso.</InvalidNotice>
  const last = solution[solution.length - 1]
  const time = (solution.length - 1) * h
  const exact = applyMatrix(exponential(a, time), start)
  const samples = Array.from({ length: 201 }, (_, i) => ({ t: (time * i) / 200, y: applyMatrix(exponential(a, (time * i) / 200), start) }))
  // La región, en una ventana que contenga el disco de Euler y los puntos hλ.
  const reach = Math.max(3.5, ...points.map((z) => Math.min(20, Math.max(Math.abs(z.re), Math.abs(z.im)) * 1.2)))
  const window = { x: [-reach, reach * 0.6] as [number, number], y: [-reach * 0.7, reach * 0.7] as [number, number] }

  return (
    <>
      <ResultCard
        statement={<MathBlock tex={`\\lambda_1=${texNumber(lambdas[0].re, 5)}${lambdas[0].im ? `${texNumber(lambdas[0].im, 5)}i` : ""},\\quad \\lambda_2=${texNumber(lambdas[1].re, 5)}${lambdas[1].im ? `+${texNumber(lambdas[1].im, 5)}i` : ""},\\quad ${item.tex}`} />}
        label={`${item.label} con h = ${formatNumber(h)}`}
        value={stable ? "Estable" : "Inestable"}
        detail={stable ? "Todos los hλ están en la región de estabilidad: las perturbaciones no crecen." : "Algún hλ queda fuera de la región: la solución aproximada crece aunque la exacta no lo haga."}
      />
      <StatGrid>
        <Stat label="Paso máximo estable" value={stepText(maxStableStep(method, lambdas))} />
        <Stat label="Cociente de rigidez" value={ratio == null ? "—" : formatNumber(ratio, 4)} />
      </StatGrid>
      <DataTable
        caption="Cada autovalor, el punto hλ y el factor |R(hλ)| por el que se multiplica su componente en cada paso"
        columns={["λ", "hλ", "|R(hλ)|", "¿Dentro?"]}
        rows={lambdas.map((lambda, i) => ({ key: i, cells: [complexText(lambda), complexText(points[i]), formatNumber(factors[i], 5), factors[i] <= 1 + 1e-9 ? "Sí" : "No"] }))}
      />
      <PlotChart
        label="Región de estabilidad absoluta del método y los puntos hλ"
        square
        window={window}
        // La malla es más amplia que la ventana porque los ejes se ensanchan para mantener la escala.
        rects={stabilityRegion(method, { x: [-4 * reach, 4 * reach], y: [-2 * reach, 2 * reach] }, 400, 200)}
        series={[{ label: "hλ", ...SERIES_STYLES[4], dots: true, points: points.map((z) => ({ x: z.re, y: z.im })) }]}
      />
      {[0, 1].map((component) => (
        <PlotChart
          key={component}
          label={`Componente y${component + 1}: exacta y aproximada`}
          xLabel="t"
          height={220}
          series={[
            { label: `y${component + 1} exacta`, ...SERIES_STYLES[0], points: samples.map((s) => ({ x: s.t, y: s.y[component] })) },
            { label: `y${component + 1} aproximada`, ...SERIES_STYLES[1], markers: true, points: solution.map((y, i) => ({ x: i * h, y: y[component] })) },
          ]}
        />
      ))}
      <DataTable
        caption={`Iteraciones Yₙ₊₁ = R(hA)·Yₙ. En t = ${formatNumber(time)} el error máximo es ${formatNumber(Math.max(Math.abs(last[0] - exact[0]), Math.abs(last[1] - exact[1])), 3)}`}
        columns={["n", "tₙ", "y₁", "y₂"]}
        rows={solution.map((y, i) => ({ key: i, cells: [i, formatNumber(i * h), formatNumber(y[0], 8), formatNumber(y[1], 8)] }))}
      />
      <Steps>
        <MathBlock tex={`z_{n+1}-y_{n+1}=R(hA)\\,(z_n-y_n),\\qquad R(hA)v_j=R(h\\lambda_j)\\,v_j`} />
        <MathBlock tex={`\\text{estable}\\iff h\\lambda_j\\in D=\\{z\\in\\mathbb C:\\ \\lvert R(z)\\rvert\\le 1\\}\\ \\ \\forall j`} />
        <p>Un problema es rígido (stiff) cuando hay componentes que decaen a ritmos muy distintos: la más rápida obliga a usar un paso muy corto aunque ya no se note, salvo que el método sea implícito.</p>
      </Steps>
    </>
  )
}
