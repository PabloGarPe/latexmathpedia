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
import { numbers } from "@/components/tools/tools/matrix-input"
import { IMAGE_SIZE, ImageCompression, PRESETS, type Preset } from "@/components/tools/tools/svd-image"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseMatrix } from "@/lib/tools/algebra/matrix"
import { realMatrixTex } from "@/lib/tools/algebra/real-tex"
import { formatNumber, texNumber } from "@/lib/tools/format"
import type { Real } from "@/lib/tools/numeric/decompositions"
import { completeBasis, lowRank, pseudoinverse, svd } from "@/lib/tools/numeric/orthogonal"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "matriz", label: "SVD y pseudoinversa de una matriz" },
  { value: "imagen", label: "Comprimir una imagen (rango k)" },
] as const

const DEFAULTS = { modo: "matriz", a: "1 2\n3 4\n5 6", k: "1", imagen: "carita", ki: "8" }

export function SvdTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = values.modo === "imagen" ? "imagen" : "matriz"
  const preset: Preset = PRESETS.find((item) => item.value === values.imagen)?.value ?? "carita"
  const parsed = useMemo(() => parseMatrix(values.a), [values.a])
  const limit = parsed.ok ? Math.min(parsed.value.length, parsed.value[0].length) : 8
  const k = parseIntegerIn(values.k, "k", 1, limit)
  const ki = parseIntegerIn(values.ki, "k", 1, IMAGE_SIZE)

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres ver" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "matriz" ? (
            <>
              <TextAreaField label="Matriz A" value={values.a} onChange={(v) => setValue("a", v)} error={parsed.ok ? null : parsed.error} hint="Una fila por línea; puede ser rectangular." />
              <NumberField label="Rango k de la aproximación" value={values.k} onChange={(v) => setValue("k", v)} error={k.ok ? null : k.error} />
            </>
          ) : (
            <>
              <SelectField label="Imagen" value={preset} onChange={(v) => setValue("imagen", v)} options={PRESETS} />
              <NumberField label="Rango k" value={values.ki} onChange={(v) => setValue("ki", v)} error={ki.ok ? null : ki.error} />
              <input type="range" min={1} max={IMAGE_SIZE} value={ki.ok ? ki.value : 1} onChange={(event) => setValue("ki", event.target.value)} aria-label="Rango k" className="w-full accent-primary" />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "imagen" ? (
        ki.ok ? <ImageCompression preset={preset} rank={ki.value} /> : <InvalidNotice />
      ) : parsed.ok && k.ok ? (
        <Results a={numbers(parsed.value)} k={k.value} />
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

const transposed = (m: Real) => m[0].map((_, j) => m.map((row) => row[j]))
// Añade columnas ortonormales hasta tener una matriz cuadrada.
const square = (m: Real) => transposed(completeBasis(transposed(m), m.length, m.length))

function Results({ a, k }: { a: Real; k: number }) {
  const decomposition = svd(a)
  const { u, s, v, rank } = decomposition
  const m = a.length
  const n = a[0].length
  const p = Math.min(m, n)
  const plus = pseudoinverse(decomposition)
  const approximation = lowRank(decomposition, k)
  const diagonal = (rows: number, columns: number) => Array.from({ length: rows }, (_, i) => Array.from({ length: columns }, (_, j) => (i === j && i < s.length ? s[i] : 0)))

  return (
    <>
      <ResultCard label="Valores singulares" value={s.map((value) => formatNumber(value, 6)).join("; ")} detail={`rango ${rank}`} />
      <StatGrid>
        <Stat label="‖A‖₂ = σ₁" value={formatNumber(s[0], 6)} />
        <Stat label="‖A‖_F" value={formatNumber(Math.hypot(...s), 6)} />
        <Stat label="κ₂ = σ₁/σᵣ" value={rank ? formatNumber(s[0] / s[rank - 1], 6) : "—"} />
      </StatGrid>
      <DataTable
        caption="SVD reducida: cada valor singular con sus vectores"
        columns={["i", "σᵢ", "uᵢ", "vᵢ"]}
        rows={s.map((value, i) => ({
          key: i,
          highlighted: i < k,
          cells: [i + 1, formatNumber(value, 8), `(${u.map((row) => formatNumber(row[i], 4)).join("; ")})`, `(${v.map((row) => formatNumber(row[i], 4)).join("; ")})`],
        }))}
      />
      <MathBlock tex={`A^{+}=${realMatrixTex(plus)}`} />
      <MathBlock tex={`A_{${k}}=${realMatrixTex(approximation)}`} />
      <p className="text-sm text-muted-foreground">
        Eckart-Young: ninguna matriz de rango {k} está más cerca de A. ‖A − A_{k}‖₂ = {formatNumber(s[k] ?? 0, 6)} y ‖A − A_{k}‖_F = {formatNumber(Math.hypot(...s.slice(k)), 6)}.
      </p>
      <Steps title="SVD completa y cómo se obtiene">
        <MathBlock tex={`A=U\\Sigma V^T,\\qquad U_{${m}\\times ${m}}=${realMatrixTex(square(u), 4)}`} />
        <MathBlock tex={`\\Sigma_{${m}\\times ${n}}=${realMatrixTex(diagonal(m, n), 4)},\\qquad V_{${n}\\times ${n}}=${realMatrixTex(square(v), 4)}`} />
        <MathBlock tex={`\\text{Reducida: }U_{${m}\\times ${p}}=${realMatrixTex(u, 4)}`} />
        <MathBlock tex={`\\sigma_i=\\sqrt{\\lambda_i(A^TA)}:\\quad ${s.map((value) => `\\sqrt{${texNumber(value * value)}}`).join(",\\ ")}`} />
        <MathBlock tex={"A^{+}=V\\Sigma^{+}U^T,\\qquad A_k=\\sum_{i=1}^{k}\\sigma_iu_iv_i^T"} />
        <p>Los valores y vectores se calculan con rotaciones de Jacobi sobre las columnas, sin formar AᵀA.</p>
      </Steps>
    </>
  )
}
