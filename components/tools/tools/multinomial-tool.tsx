"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { parseNumber } from "@/lib/tools/parse-number"
import { multinomial } from "@/lib/tools/stats/probability"

const DEFAULTS = { p: "0,5 0,3 0,2", k: "2 1 1" }
const MAX_N = 1000

const list = (text: string) => text.trim().split(/[\s;]+/).filter(Boolean)

export function MultinomialTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const pCells = list(values.p).map(parseNumber)
  const kCells = list(values.k).map(parseNumber)
  const probabilities = pCells.every((x) => x != null) ? (pCells as number[]) : null
  const counts = kCells.every((x) => x != null) ? (kCells as number[]) : null
  const pError = !probabilities ? "Escribe números separados por espacios." : probabilities.length < 2 ? "Hacen falta al menos 2 categorías." : probabilities.some((p) => p < 0 || p > 1) ? "Cada pᵢ está entre 0 y 1." : Math.abs(probabilities.reduce((s, x) => s + x, 0) - 1) > 1e-9 ? `Las pᵢ suman ${formatNumber(probabilities.reduce((s, x) => s + x, 0))}, tienen que sumar 1.` : null
  const kError = !counts ? "Escribe números separados por espacios." : counts.some((k) => !Number.isInteger(k) || k < 0) ? "Cada kᵢ es un entero ≥ 0." : probabilities && counts.length !== probabilities.length ? "Tiene que haber tantos kᵢ como pᵢ." : counts.reduce((s, x) => s + x, 0) > MAX_N ? `n = Σkᵢ como máximo ${MAX_N}.` : null
  const report = !pError && !kError && probabilities && counts ? multinomial(counts, probabilities) : null
  const f = formatNumber
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Probabilidades p₁ … pₘ" value={values.p} onChange={(v) => setValue("p", v)} error={pError} hint="Suman 1: la probabilidad de cada categoría en una prueba." />
          <TextField label="Resultado buscado k₁ … kₘ" value={values.k} onChange={(v) => setValue("k", v)} error={kError} hint="Cuántas veces sale cada categoría; n es su suma." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!report ? (
        <InvalidNotice>{pError ?? kError ?? ""}</InvalidNotice>
      ) : (
        <>
          <ResultCard label="P(X₁ = k₁, …, Xₘ = kₘ)" statement={<span className="font-mono text-sm">{`n = ${report.n}`}</span>} value={report.pmf < 1e-4 ? report.pmf.toExponential(4).replace(".", ",") : f(report.pmf)} detail={`Es n!/(k₁!…kₘ!)·p₁^k₁…pₘ^kₘ.`} />
          <DataTable
            caption="Cada componente es una binomial B(n, pᵢ)"
            columns={["Categoría", "pᵢ", "kᵢ", "E[Xᵢ] = npᵢ", "Var(Xᵢ)"]}
            rows={report.probabilities.map((p, i) => ({ key: `${i}`, cells: [`X${i + 1}`, f(p), String(counts![i]), f(report.means[i]), f(report.variances[i])] }))}
          />
          <DataTable
            caption="Covarianza Cov(Xᵢ, Xⱼ) = −n pᵢ pⱼ y correlación (siempre negativa)"
            columns={["", ...report.probabilities.map((_, j) => `X${j + 1}`)]}
            rows={report.covariance.map((row, i) => ({ key: `c${i}`, cells: [`X${i + 1}`, ...row.map((c, j) => (i === j ? f(c) : `${f(c)} (ρ = ${f(report.correlation[i][j])})`))] }))}
          />
          <Callout>Las componentes no son independientes: si una sube, las demás tienen que bajar porque suman n.</Callout>
        </>
      )}
    </ToolLayout>
  )
}
