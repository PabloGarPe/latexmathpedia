"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { analyzeSorts, groupsAt, MAX_CARDS, MAX_PARTICIPANTS, parseSorts, type CardSortingResult } from "@/lib/tools/hci/card-sorting"
import { parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = {
  s: "Frutas: manzana, pera, naranja\nVerduras: lechuga, tomate\nLácteos: leche, queso\n\n---\nFruta: manzana, pera, naranja, tomate\nHortalizas: lechuga\nDe la nevera: leche, queso\n\n---\nFresco: manzana, pera, lechuga, tomate\nBebidas y derivados: leche, queso\nCítricos: naranja",
  u: "50",
}

const percent = (value: number) => `${Math.round(value * 100)} %`

export function CardSortingTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const outcome = useMemo(() => {
    const parsed = parseSorts(values.s)
    if (!parsed.ok) return parsed
    const analysis = analyzeSorts(parsed.value)
    return analysis.ok ? { ok: true as const, value: { analysis: analysis.value, participants: parsed.value.length } } : analysis
  }, [values.s])
  const threshold = parseReal(values.u, "El umbral")
  const thresholdError = threshold.ok && (threshold.value < 0 || threshold.value > 100) ? "Va entre 0 y 100." : !threshold.ok ? threshold.error : null
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField
            label="Clasificaciones de los participantes"
            value={values.s}
            onChange={(v) => setValue("s", v)}
            rows={14}
            hint={`Un grupo por línea («Nombre: tarjeta, tarjeta») y una línea --- entre participantes. Hasta ${MAX_CARDS} tarjetas y ${MAX_PARTICIPANTS} participantes.`}
          />
          <NumberField label="Umbral de acuerdo (%)" value={values.u} onChange={(v) => setValue("u", v)} error={thresholdError} hint="Se unen los grupos que, de media, juntan al menos este porcentaje de participantes." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!outcome.ok ? <InvalidNotice>{outcome.error}</InvalidNotice> : thresholdError || !threshold.ok ? <InvalidNotice>{thresholdError}</InvalidNotice> : <Results result={outcome.value.analysis} participants={outcome.value.participants} threshold={threshold.value / 100} />}
    </ToolLayout>
  )
}

function Results({ result, participants, threshold }: { result: CardSortingResult; participants: number; threshold: number }) {
  const groups = groupsAt(result, threshold)
  const name = (i: number) => result.cards[i]
  return (
    <>
      <ResultCard
        label={`Grupos con un acuerdo de al menos ${percent(threshold)}`}
        value={`${groups.length} grupo${groups.length === 1 ? "" : "s"}`}
        detail={
          <span className="block space-y-0.5">
            {groups.map((group, i) => (
              <span key={i} className="block">
                {group.map(name).join(", ")}
              </span>
            ))}
          </span>
        }
      />
      <StatGrid>
        <Stat label="Participantes" value={String(participants)} />
        <Stat label="Tarjetas" value={String(result.cards.length)} />
        <Stat label="Grupos por participante" value={result.groupsPerParticipant.toFixed(1).replace(".", ",")} />
      </StatGrid>
      {result.incomplete > 0 && <p className="text-sm text-muted-foreground">{result.incomplete} participante(s) no clasificaron todas las tarjetas: las que faltan cuentan como tarjetas sueltas.</p>}
      <DataTable
        caption="Matriz de similitud: porcentaje de participantes que pusieron juntas las dos tarjetas"
        columns={["Tarjeta", ...result.cards]}
        rows={result.cards.map((card, i) => ({
          key: card,
          cells: [card, ...result.similarity[i].map((value, j) => (i === j ? "—" : percent(value)))],
        }))}
      />
      <Steps title="Uniones del agrupamiento jerárquico (enlace medio)">
        <DataTable
          caption="De mayor a menor acuerdo: en cada paso se unen los dos grupos con más similitud media"
          columns={["Paso", "Grupo A", "Grupo B", "Acuerdo medio"]}
          rows={result.merges.map((merge, i) => ({ key: i, cells: [String(i + 1), merge.left.map(name).join(", "), merge.right.map(name).join(", "), percent(merge.similarity)] }))}
        />
      </Steps>
    </>
  )
}
