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
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { multiply, parseMatrix, type Matrix } from "@/lib/tools/algebra/matrix"
import { realMatrixTex } from "@/lib/tools/algebra/real-tex"
import { fractionTex } from "@/lib/tools/algebra/fraction"
import { formatNumber } from "@/lib/tools/format"
import { parseNumberList } from "@/lib/tools/parse-number"
import { parseIntegerIn, parseReal } from "@/lib/tools/stats/inputs"
import { bestRankApproximation, equivalenceChain, parallelogram, radiusAgainstNorms, rootSequence, toReal, unitBall, vectorNorm } from "@/lib/tools/numeric/vector-norms"
import { spectralRadius } from "@/lib/tools/numeric/iterative"

const MODES = [
  { value: "vectorial", label: "Normas de un vector y bola unidad" },
  { value: "radio", label: "Radio espectral frente a las normas" },
  { value: "rango", label: "Aproximación de rango menor (Eckart-Young)" },
] as const
type Mode = (typeof MODES)[number]["value"]

const DEFAULTS = { modo: "vectorial", x: "3 -4 12", y: "1 0 0", p: "3", a: "0,5 10\n0 0,5", b2: "0 1\n0 0", k: "1" }
const MAX_LENGTH = 8
const POWER_STEPS = [1, 2, 3, 5, 10, 20, 50, 100, 200]

export function VectorNormsTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode: Mode = MODES.find((item) => item.value === values.modo)?.value ?? "vectorial"
  const x = parseNumberList(values.x)
  const y = parseNumberList(values.y)
  const p = parseReal(values.p, "p")
  const a = useMemo(() => parseMatrix(values.a), [values.a])
  const b2 = useMemo(() => parseMatrix(values.b2), [values.b2])
  const limit = a.ok ? Math.min(a.value.length, a.value[0].length) : 8
  const k = parseIntegerIn(values.k, "k", 0, limit)

  const xError = x.invalid ? `No entiendo «${x.invalid}».` : x.values.length === 0 ? "Escribe al menos una componente." : x.values.length > MAX_LENGTH ? `Como mucho ${MAX_LENGTH} componentes.` : null
  const yError = y.invalid ? `No entiendo «${y.invalid}».` : y.values.length !== x.values.length ? "y tiene que tener tantas componentes como x." : null
  const pError = !p.ok ? p.error : p.value < 1 ? "p tiene que ser al menos 1 (con p < 1 no es una norma)." : p.value > 200 ? "Como mucho p = 200." : null
  const squareA = a.ok && a.value.length === a.value[0].length
  const aError = !a.ok ? a.error : mode === "radio" && !squareA ? "La matriz tiene que ser cuadrada para tener radio espectral." : null
  const b2Error = !b2.ok ? b2.error : a.ok && b2.value.length !== a.value.length ? "B tiene que ser de la misma dimensión que A." : b2.value.length !== b2.value[0].length ? "B tiene que ser cuadrada." : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres ver" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "vectorial" && (
            <>
              <TextField label="Vector x" value={values.x} onChange={(v) => setValue("x", v)} error={xError} hint="Componentes separadas por espacios." />
              <TextField label="Vector y (para la regla del paralelogramo)" value={values.y} onChange={(v) => setValue("y", v)} error={yError} />
              <NumberField label="p de la norma ‖·‖ₚ" value={values.p} onChange={(v) => setValue("p", v)} error={pError} />
            </>
          )}
          {mode !== "vectorial" && (
            <TextAreaField label="Matriz A" value={values.a} onChange={(v) => setValue("a", v)} error={aError} hint="Una fila por línea; hasta 8×8." />
          )}
          {mode === "radio" && <TextAreaField label="Matriz B (para ρ(A+B) y ρ(AB))" value={values.b2} onChange={(v) => setValue("b2", v)} error={b2Error} />}
          {mode === "rango" && <NumberField label="Rango k de la aproximación" value={values.k} onChange={(v) => setValue("k", v)} error={k.ok ? null : k.error} hint="k = 0 da la matriz nula." />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "vectorial" ? (
        !xError && !yError && !pError && p.ok ? <VectorResults x={x.values} y={y.values} p={p.value} /> : <InvalidNotice />
      ) : aError || !a.ok ? (
        <InvalidNotice />
      ) : mode === "radio" ? (
        <RadiusResults a={a.value} b={b2.ok && !b2Error ? b2.value : null} />
      ) : k.ok ? (
        <RankResults a={a.value} k={k.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

const pName = (p: number) => (p === Infinity ? "∞" : String(p).replace(".", ","))
const pTex = (p: number) => (p === Infinity ? "\\infty" : String(p))

function VectorResults({ x, y, p }: { x: number[]; y: number[]; p: number }) {
  const norms = [1, 2, Infinity, p].filter((value, i, list) => list.indexOf(value) === i)
  const chain = equivalenceChain(x)
  const balls = [1, 2, Infinity, p].filter((value, i, list) => list.indexOf(value) === i)
  return (
    <>
      <ResultCard label={`Norma ‖x‖_${pName(p)}`} value={formatNumber(vectorNorm(x, p), 8)} detail={`x = (${x.map((v) => formatNumber(v, 6)).join("; ")})`} statement={<MathBlock tex={`\\|x\\|_{p}=\\Big(\\sum_i|x_i|^{p}\\Big)^{1/p}`} />} />
      <DataTable
        caption="Normas de x"
        columns={["Norma", "Valor"]}
        rows={norms.map((q) => ({ key: String(q), highlighted: q === p, cells: [`‖x‖_${pName(q)}`, formatNumber(vectorNorm(x, q), 8)] }))}
      />
      <DataTable
        caption={`Equivalencia de normas en ℝ${x.length === 1 ? "" : "^" + x.length}: ‖x‖∞ ≤ ‖x‖₂ ≤ ‖x‖₁ ≤ √n‖x‖₂ ≤ n‖x‖∞ (${chain.holds ? "se cumple" : "no se cumple"})`}
        columns={["Cantidad", "Valor"]}
        rows={chain.values.map((item, i) => ({ key: i, cells: [<MathBlock key="t" tex={item.tex} display={false} />, formatNumber(item.value, 8)] }))}
      />
      <PlotChart
        square
        height={300}
        label="Bola unidad en el plano de cada norma"
        series={balls.map((q, i) => ({ label: `‖·‖_${pName(q)} = 1`, ...SERIES_STYLES[i % SERIES_STYLES.length], points: unitBall(q) }))}
      />
      <ParallelogramTable x={x} y={y} norms={norms} />
      <Steps title="Qué dice cada resultado">
        <MathBlock tex="\|x\|_\infty\le\|x\|_2\le\|x\|_1\le\sqrt n\,\|x\|_2\le n\,\|x\|_\infty" />
        <p>La bola unidad de la norma 1 es un rombo, la de la 2 un círculo y la del ∞ un cuadrado; las de p entre 1 y 2 y entre 2 y ∞ van entre ellas. Todas las normas de ℝⁿ son equivalentes: acotan las mismas sucesiones.</p>
        <MathBlock tex="\|x+y\|^2+\|x-y\|^2=2\|x\|^2+2\|y\|^2\iff\text{la norma sale de un producto escalar}" />
        <p>Solo la norma 2 cumple la regla del paralelogramo para todos los x e y; con x = e₁ e y = e₂ fallan la 1 y la ∞.</p>
      </Steps>
    </>
  )
}

function ParallelogramTable({ x, y, norms }: { x: number[]; y: number[]; norms: number[] }) {
  return (
    <DataTable
      caption="Regla del paralelogramo con x e y: ‖x+y‖² + ‖x−y‖² frente a 2‖x‖² + 2‖y‖²"
      columns={["Norma", "‖x+y‖² + ‖x−y‖²", "2‖x‖² + 2‖y‖²", "¿Se cumple?"]}
      rows={norms.map((q) => {
        const result = parallelogram(x, y, q)
        return { key: String(q), cells: [`‖·‖_${pName(q)}`, formatNumber(result.left, 8), formatNumber(result.right, 8), result.holds ? "Sí" : "No"] }
      })}
    />
  )
}

function RadiusResults({ a, b }: { a: Matrix; b: Matrix | null }) {
  const info = useMemo(() => radiusAgainstNorms(a), [a])
  const real = useMemo(() => toReal(a), [a])
  const sequence = useMemo(() => rootSequence(real, POWER_STEPS), [real])
  const rows = [
    { key: "one", name: "‖A‖₁", value: info.one, induced: true },
    { key: "two", name: "‖A‖₂", value: info.two, induced: true },
    { key: "infinity", name: "‖A‖∞", value: info.infinity, induced: true },
    { key: "frobenius", name: "‖A‖_F (no inducida)", value: info.frobenius, induced: false },
  ]
  const radiusB = b ? spectralRadius(b) : null
  const sum = b ? spectralRadius(a.map((row, i) => row.map((value, j) => addFraction(value, b[i][j])))) : null
  const product = b ? spectralRadius(multiply(a, b)) : null
  const radius = info.radius
  return (
    <>
      <ResultCard
        label="Radio espectral ρ(A)"
        value={formatNumber(radius, 8)}
        detail={`${info.normal ? "A es normal: ‖A‖₂ = ρ(A)." : "A no es normal: puede haber normas bastante mayores que ρ(A)."} ${rows.some((row) => row.induced && row.value < 1) ? "" : radius < 1 ? "Ninguna norma inducida (1, 2, ∞) baja de 1, aunque ρ(A) < 1 (Aᵏ → 0 igualmente)." : ""}`}
        statement={<MathBlock tex={`\\rho(A)=\\max_i|\\lambda_i|,\\qquad A=${realMatrixTex(real)}`} />}
      />
      <DataTable
        caption="ρ(A) ≤ ‖A‖ para toda norma matricial inducida"
        columns={["Norma", "Valor", "ρ(A) ≤ ‖A‖"]}
        rows={rows.map((row) => ({ key: row.key, cells: [row.name, formatNumber(row.value, 8), radius <= row.value * (1 + 1e-9) + 1e-12 ? "Sí" : "No"] }))}
      />
      <DataTable
        caption="‖Aᵏ‖^{1/k} tiende a ρ(A) con cualquier norma (despacio si A no es normal)"
        columns={["k", "Norma 1", "Norma 2", "Norma ∞", "Frobenius"]}
        rows={sequence.map((row) => ({ key: row.k, cells: [row.k, formatNumber(row.one, 6), formatNumber(row.two, 6), formatNumber(row.infinity, 6), formatNumber(row.frobenius, 6)] }))}
      />
      <PlotChart
        label="‖Aᵏ‖^{1/k} frente a k, con ρ(A)"
        xLabel="k"
        series={[
          { label: "Norma 1", ...SERIES_STYLES[0], points: sequence.map((row) => ({ x: row.k, y: row.one })) },
          { label: "Norma 2", ...SERIES_STYLES[1], points: sequence.map((row) => ({ x: row.k, y: row.two })) },
          { label: "Norma ∞", ...SERIES_STYLES[2], points: sequence.map((row) => ({ x: row.k, y: row.infinity })) },
          { label: "ρ(A)", dash: "5 4", ...SERIES_STYLES[3], points: [{ x: 1, y: radius }, { x: 200, y: radius }] },
        ]}
      />
      {b && radiusB != null && sum != null && product != null && (
        <>
          <DataTable
            caption="ρ no es una norma: no cumple la desigualdad triangular ni es submultiplicativa"
            columns={["Cantidad", "Valor"]}
            rows={[
              { key: "a", cells: ["ρ(A)", formatNumber(radius, 8)] },
              { key: "b", cells: ["ρ(B)", formatNumber(radiusB, 8)] },
              { key: "sum", highlighted: sum > radius + radiusB + 1e-9, cells: ["ρ(A + B)", formatNumber(sum, 8)] },
              { key: "sum2", cells: ["ρ(A) + ρ(B)", formatNumber(radius + radiusB, 8)] },
              { key: "prod", highlighted: product > radius * radiusB + 1e-9, cells: ["ρ(AB)", formatNumber(product, 8)] },
              { key: "prod2", cells: ["ρ(A)·ρ(B)", formatNumber(radius * radiusB, 8)] },
            ]}
          />
          <StatGrid>
            <Stat label="ρ(A + B) ≤ ρ(A) + ρ(B)" value={sum <= radius + radiusB + 1e-9 ? "Se cumple" : "Falla"} />
            <Stat label="ρ(AB) ≤ ρ(A)·ρ(B)" value={product <= radius * radiusB + 1e-9 ? "Se cumple" : "Falla"} />
          </StatGrid>
        </>
      )}
      <Steps title="Qué dice cada resultado">
        <MathBlock tex="\rho(A)\le\|A\|\ \text{(inducida)},\qquad \rho(A)=\lim_{k\to\infty}\|A^k\|^{1/k},\qquad \|A\|_2=\rho(A)\ \text{si A es normal}" />
        <p>
          ρ(A) es el ínfimo de las normas inducidas, pero no es una norma: A = <MathBlock display={false} tex={`\\begin{pmatrix}0&1\\\\0&0\\end{pmatrix}`} /> y B = <MathBlock display={false} tex={`\\begin{pmatrix}0&0\\\\1&0\\end{pmatrix}`} /> tienen ρ = 0 y ρ(A + B) = 1.
        </p>
        <MathBlock tex={`A=${matrixText(a)}`} />
      </Steps>
    </>
  )
}

const addFraction = (x: Matrix[number][number], y: Matrix[number][number]) => ({ n: x.n * y.d + y.n * x.d, d: x.d * y.d })
const matrixText = (a: Matrix) => `\\begin{pmatrix}${a.map((row) => row.map(fractionTex).join("&")).join("\\\\")}\\end{pmatrix}`

function RankResults({ a, k }: { a: Matrix; k: number }) {
  const real = useMemo(() => toReal(a), [a])
  const result = useMemo(() => bestRankApproximation(real, k), [real, k])
  const sigma = result.singularValues
  const all = useMemo(() => Array.from({ length: sigma.length + 1 }, (_, i) => bestRankApproximation(real, i)), [real, sigma.length])
  return (
    <>
      <ResultCard
        label={`Error ‖A − A_${k}‖₂ de la mejor aproximación de rango ${k}`}
        value={formatNumber(result.spectralError, 8)}
        detail={`Coincide con σ_${k + 1} = ${formatNumber(result.predictedSpectral, 8)} (Eckart-Young).`}
        statement={<MathBlock tex={`\\|A-A_k\\|_2=\\sigma_{k+1},\\qquad \\|A-A_k\\|_F=\\sqrt{\\sigma_{k+1}^2+\\cdots+\\sigma_r^2}`} />}
      />
      <StatGrid>
        <Stat label={`‖A − A_${k}‖_F`} value={formatNumber(result.frobeniusError, 8)} />
        <Stat label="√(σ²ₖ₊₁ + … + σ²ᵣ)" value={formatNumber(result.predictedFrobenius, 8)} />
        <Stat label="Valores singulares" value={sigma.map((value) => formatNumber(value, 5)).join("; ")} />
      </StatGrid>
      <MathBlock tex={`A_{${k}}=${realMatrixTex(result.approximation)}`} />
      <DataTable
        caption="El error real de la mejor aproximación de cada rango k frente a lo que predice el teorema"
        columns={["k", "‖A−Aₖ‖₂ real", "σₖ₊₁", "‖A−Aₖ‖_F real", "√Σσᵢ²"]}
        rows={all.map((item, i) => ({ key: i, highlighted: i === k, cells: [i, formatNumber(item.spectralError, 8), formatNumber(item.predictedSpectral, 8), formatNumber(item.frobeniusError, 8), formatNumber(item.predictedFrobenius, 8)] }))}
      />
      <Steps title="Por qué es la mejor">
        <MathBlock tex="A=\sum_{i=1}^{r}\sigma_iu_iv_i^{T},\qquad A_k=\sum_{i=1}^{k}\sigma_iu_iv_i^{T},\qquad \min_{\operatorname{rg}B\le k}\|A-B\|_2=\sigma_{k+1}" />
        <p>Ninguna matriz de rango como mucho k está más cerca de A (en la norma 2 ni en la de Frobenius) que A_k.</p>
      </Steps>
    </>
  )
}
