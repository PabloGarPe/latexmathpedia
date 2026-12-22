"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { grid, quorum } from "@/lib/tools/db/replication"
import { parseIntegerIn, parseReal } from "@/lib/tools/stats/inputs"

const DEFAULTS = { n: "3", r: "2", w: "2", up: "0,99" }
const pct = (x: number) => `${formatNumber(x * 100, 6)} %`

export function QuorumTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const n = parseIntegerIn(values.n, "N", 1, 30)
  const r = parseIntegerIn(values.r, "R", 1, 30)
  const w = parseIntegerIn(values.w, "W", 1, 30)
  const up = parseReal(values.up, "La disponibilidad")
  const q = useMemo(() => (n.ok && r.ok && w.ok && up.ok ? quorum(n.value, r.value, w.value, up.value) : null), [n, r, w, up])
  const all = useMemo(() => (n.ok && up.ok && n.value <= 7 ? grid(n.value, up.value) : []), [n, up])
  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Réplicas (N)" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          <NumberField label="Réplicas que se leen (R)" value={values.r} onChange={(v) => setValue("r", v)} error={r.ok ? null : r.error} />
          <NumberField label="Réplicas que confirman una escritura (W)" value={values.w} onChange={(v) => setValue("w", v)} error={w.ok ? null : w.error} />
          <NumberField label="Probabilidad de que un nodo esté disponible" value={values.up} onChange={(v) => setValue("up", v)} error={up.ok ? null : up.error} hint="Entre 0 y 1, por ejemplo 0,99." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {q && q.ok ? (
        <>
          <ResultCard label={`N = ${q.value.n}, R = ${q.value.r}, W = ${q.value.w}`} value={q.value.kind} detail={q.value.strongReads ? `R + W = ${q.value.r + q.value.w} > N: toda lectura incluye al menos una réplica con la última escritura.` : `R + W = ${q.value.r + q.value.w} ≤ N: una lectura puede caer solo en réplicas sin la última escritura.`} />
          <StatGrid>
            <Stat label="Probabilidad de leer un dato antiguo" value={pct(q.value.staleProbability)} />
            <Stat label="Escrituras concurrentes detectables (W > N/2)" value={q.value.writeConflicts ? "Sí" : "No"} />
            <Stat label="Caídas que tolera al escribir" value={q.value.toleratedWriteFailures} />
            <Stat label="Caídas que tolera al leer" value={q.value.toleratedReadFailures} />
            <Stat label="Disponibilidad de escritura" value={pct(q.value.writeAvailability)} />
            <Stat label="Disponibilidad de lectura" value={pct(q.value.readAvailability)} />
          </StatGrid>
          {all.length > 0 && (
            <DataTable caption={`Todas las combinaciones con N = ${q.value.n}`} columns={["W", "R", "Tipo", "Lee dato antiguo", "Disp. escritura", "Disp. lectura"]} rows={all.map((x) => ({ key: `${x.w}-${x.r}`, cells: [String(x.w), String(x.r), x.kind, pct(x.staleProbability), pct(x.writeAvailability), pct(x.readAvailability)], highlighted: x.r === q.value.r && x.w === q.value.w }))} />
          )}
        </>
      ) : (
        <InvalidNotice />
      )}
      <Callout>Con R + W &gt; N los conjuntos de lectura y de escritura siempre se solapan, así que se lee la última versión (hay que comparar las marcas de versión). Subir W o R da más consistencia pero baja la disponibilidad y sube la latencia; R = W = 1 es el extremo de la consistencia eventual. La probabilidad de dato antiguo supone que la escritura llegó a W réplicas elegidas al azar y la lectura consulta R también al azar.</Callout>
    </ToolLayout>
  )
}
