"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { chaseFromText } from "@/lib/tools/db/chase"
import { formatFd } from "@/lib/tools/db/normalization"

const DEFAULTS = { attrs: "A B C D E", fds: "A -> C\nB -> C\nC -> D\nD E -> C\nC E -> A", desc: "A D, A B, B E, C D E, A E" }

export function ChaseTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = useMemo(() => chaseFromText(values.attrs, values.fds, values.desc), [values.attrs, values.fds, values.desc])
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Atributos de la relación R" value={values.attrs} onChange={(v) => setValue("attrs", v)} hint="Separados por espacios o comas; «ABCDE» son cinco atributos." />
          <TextAreaField label="Dependencias funcionales" value={values.fds} onChange={(v) => setValue("fds", v)} rows={5} hint="Una por línea: «A B -> C»." error={!parsed.ok && /Dependencia|dependencia/.test(parsed.error) ? parsed.error : null} />
          <TextField label="Descomposición" value={values.desc} onChange={(v) => setValue("desc", v)} error={!parsed.ok && !/Dependencia|dependencia/.test(parsed.error) ? parsed.error : null} hint="Los esquemas separados por comas: «A D, A B, B E»." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {parsed.ok ? <Results data={parsed.value} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ data }: { data: Extract<ReturnType<typeof chaseFromText>, { ok: true }>["value"] }) {
  const { attrs, schemas, result } = data
  const grid = (rows: string[][], winner: number | null) => ({
    columns: ["Esquema", ...attrs],
    rows: rows.map((r, i) => ({ key: i, cells: [`R${i + 1} (${attrs.filter((_, j) => schemas[i] & (1 << j)).join("")})`, ...r], highlighted: winner === i })),
  })
  const final = grid(result.final, result.winner)
  const initial = grid(result.initial, null)
  return (
    <>
      <ResultCard
        label="Test del tableau (chase)"
        value={result.lossless ? "Sin pérdida de información" : "Con pérdida de información"}
        detail={result.lossless ? `La fila ${result.winner! + 1} queda con todos los símbolos distinguidos: la reunión natural de los esquemas recupera exactamente R.` : "Ninguna fila queda toda distinguida: la reunión de los esquemas puede dar tuplas que no estaban en R."}
      />
      <DataTable caption="Tableau final" columns={final.columns} rows={final.rows} />
      <Steps title={`Pasos del algoritmo (${result.steps.length})`}>
        <DataTable caption="Tableau inicial (aX = distinguido, bᵢX = no distinguido)" columns={initial.columns} rows={initial.rows} />
        {result.steps.map((s, i) => (
          <p key={i}>
            <strong>{i + 1}.</strong> {formatFd(s.fd, attrs)}: {s.description}
          </p>
        ))}
      </Steps>
      <Callout>Una descomposición es sin pérdida si y solo si el tableau acaba con una fila toda distinguida. Para dos esquemas basta: R₁ ∩ R₂ → R₁ − R₂ o R₁ ∩ R₂ → R₂ − R₁.</Callout>
    </>
  )
}
