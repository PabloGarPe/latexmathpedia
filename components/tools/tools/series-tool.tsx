"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { analyzeSeries, partialSums, parseTerm, type Term } from "@/lib/tools/analysis/series"
import { formatNumber } from "@/lib/tools/format"

const DEFAULTS = { an: "(-1)^(n+1)/n" }

export function SeriesTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const term = useMemo(() => parseTerm(values.an), [values.an])
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Término general aₙ (n ≥ 1)" value={values.an} onChange={(v) => setValue("an", v)} error={term.ok ? null : term.error} hint="Con n, + − * / ^, sin, cos, exp, ln, sqrt, abs, pi y e. Por ejemplo 1/n^2, (-1)^n/n o n^2/2^n." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {term.ok ? <Results a={term.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ a }: { a: Term }) {
  const r = useMemo(() => analyzeSeries(a), [a])
  const sums = useMemo(() => partialSums(a, [1, 2, 3, 5, 10, 20, 50, 100, 1000, 5000]), [a])
  return (
    <>
      <ResultCard label="Carácter de la serie Σ aₙ" value={r.overall === "sin decidir" ? "Sin decidir" : r.overall[0].toUpperCase() + r.overall.slice(1)} detail={`${r.explanation}${r.estimatedSum !== null ? ` Suma estimada ≈ ${formatNumber(r.estimatedSum, 8)} (aceleración de Aitken sobre las sumas parciales).` : ""}`} />
      <DataTable caption="Criterios" columns={["Criterio", "Valor", "Resultado", "Qué dice"]} rows={r.criteria.map((c) => ({ key: c.name, cells: [c.name, c.value === null ? "—" : formatNumber(c.value, 6), c.verdict, c.detail] }))} />
      <DataTable caption="Sumas parciales" columns={["n", "aₙ", "Sₙ = a₁ + … + aₙ"]} rows={sums.map((s) => ({ key: s.n, cells: [String(s.n), formatNumber(s.term, 6), formatNumber(s.sum, 10)] }))} />
      <Callout>Es un estudio numérico con los primeros 5000 términos: «converge» significa «se comporta como una serie convergente», no es una demostración. Si Σ|aₙ| converge, la serie es absolutamente convergente; si Σaₙ converge pero Σ|aₙ| no, lo es solo condicionalmente.</Callout>
    </>
  )
}
