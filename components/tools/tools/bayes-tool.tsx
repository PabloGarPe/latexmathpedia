"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { parseNumber } from "@/lib/tools/parse-number"
import { bayes } from "@/lib/tools/stats/probability"

const DEFAULTS = { datos: "Máquina A; 0,5; 0,02\nMáquina B; 0,3; 0,03\nMáquina C; 0,2; 0,05" }

// Una línea por suceso: nombre; P(Aᵢ); P(B | Aᵢ). Se separa con «;» (o con espacios, tomando los dos últimos números).
function parseLines(text: string): { ok: true; labels: string[]; priors: number[]; likelihoods: number[] } | { ok: false; error: string } {
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean)
  if (lines.length < 2) return { ok: false, error: "Hacen falta al menos dos sucesos del sistema completo." }
  if (lines.length > 12) return { ok: false, error: "Como máximo 12 sucesos." }
  const labels: string[] = []
  const priors: number[] = []
  const likelihoods: number[] = []
  for (const [i, line] of lines.entries()) {
    const tokens = line.split(/\s+/)
    const cells = line.includes(";") ? line.split(";").map((c) => c.trim()) : tokens.length >= 3 ? [tokens.slice(0, -2).join(" "), tokens[tokens.length - 2], tokens[tokens.length - 1]] : []
    if (cells.length !== 3) return { ok: false, error: `La línea ${i + 1} tiene que ser: nombre; P(Aᵢ); P(B|Aᵢ).` }
    const prior = parseNumber(cells[1])
    const likelihood = parseNumber(cells[2])
    if (prior == null || prior < 0 || prior > 1) return { ok: false, error: `P(Aᵢ) de la línea ${i + 1} no es una probabilidad entre 0 y 1.` }
    if (likelihood == null || likelihood < 0 || likelihood > 1) return { ok: false, error: `P(B|Aᵢ) de la línea ${i + 1} no es una probabilidad entre 0 y 1.` }
    labels.push(cells[0] || `A${i + 1}`)
    priors.push(prior)
    likelihoods.push(likelihood)
  }
  return { ok: true, labels, priors, likelihoods }
}

const pct = (x: number) => `${formatNumber(x * 100)} %`

export function BayesTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = parseLines(values.datos)
  const report = parsed.ok ? bayes(parsed) : null
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Sistema completo de sucesos" value={values.datos} onChange={(v) => setValue("datos", v)} rows={6} error={parsed.ok ? null : parsed.error} hint="Una línea por suceso Aᵢ: nombre; P(Aᵢ); P(B|Aᵢ) separados por «;». Valen decimales (0,02 o 0.02) y fracciones (1/50)." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!parsed.ok || !report ? (
        <InvalidNotice>{parsed.ok ? "" : parsed.error}</InvalidNotice>
      ) : (
        <>
          <ResultCard label="P(B) por la fórmula de la probabilidad total" statement={<span className="font-mono text-sm">P(B) = Σ P(Aᵢ)·P(B|Aᵢ)</span>} value={formatNumber(report.total)} detail={`Es el ${pct(report.total)}.`} />
          {!report.complete && <Callout tone="warning">Las P(Aᵢ) suman {formatNumber(report.priorSum)}, no 1: los Aᵢ no forman un sistema completo y la fórmula de Bayes no es válida así.</Callout>}
          <DataTable
            caption="Fórmula de Bayes: P(Aᵢ | B) = P(Aᵢ)·P(B|Aᵢ) / P(B)"
            columns={["Suceso", "P(Aᵢ)", "P(B|Aᵢ)", "P(Aᵢ ∩ B)", "P(Aᵢ | B)"]}
            rows={parsed.labels.map((label, i) => ({
              key: `${i}`,
              cells: [label, formatNumber(parsed.priors[i]), formatNumber(parsed.likelihoods[i]), formatNumber(report.joint[i]), formatNumber(report.posteriors[i])],
              highlighted: report.posteriors[i] === Math.max(...report.posteriors),
            }))}
          />
          {report.posteriorsNot && (
            <DataTable
              caption="Si B no ocurre: P(Aᵢ | no B)"
              columns={["Suceso", "P(Aᵢ | no B)"]}
              rows={parsed.labels.map((label, i) => ({ key: `n${i}`, cells: [label, formatNumber(report.posteriorsNot![i])] }))}
            />
          )}
        </>
      )}
    </ToolLayout>
  )
}
