"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber } from "@/lib/tools/format"
import { MAX_LINES, combinable, runJob, type Job } from "@/lib/tools/db/mapreduce"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { job: "wordcount", text: "el gato y el perro\nel perro corre\nun gato duerme\nel gato corre", m: "2", r: "2", comb: "no" }
const JOBS: { value: Job; label: string }[] = [
  { value: "wordcount", label: "WordCount: contar palabras" },
  { value: "index", label: "Índice invertido: palabra → líneas" },
  { value: "sum", label: "Suma por clave («clave valor»)" },
  { value: "max", label: "Máximo por clave («clave valor»)" },
  { value: "average", label: "Media por clave («clave valor»)" },
]
const fmt = (x: number | string) => (typeof x === "number" ? formatNumber(x, 6) : x)

export function MapReduceTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const job = (JOBS.some((j) => j.value === values.job) ? values.job : "wordcount") as Job
  const m = parseIntegerIn(values.m, "Los mapeadores", 1, 8)
  const r = parseIntegerIn(values.r, "Los reductores", 1, 8)
  const lines = values.text.split("\n").map((l) => l.trim()).filter(Boolean)
  const tooLong = lines.length > MAX_LINES
  const run = useMemo(() => (m.ok && r.ok && lines.length > 0 && !tooLong ? runJob(lines, job, m.value, r.value, values.comb === "si" && combinable(job)) : null), [m, r, values.text, job, values.comb]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Trabajo" value={job} onChange={(v) => setValue("job", v)} options={JOBS} />
          <TextAreaField label="Registros de entrada (uno por línea)" value={values.text} onChange={(v) => setValue("text", v)} rows={7} error={tooLong ? `Como mucho ${MAX_LINES} líneas.` : run && !run.ok ? run.error : null} hint={job === "wordcount" || job === "index" ? "Texto libre." : "Cada línea es «clave valor»."} />
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Mapeadores" value={values.m} onChange={(v) => setValue("m", v)} error={m.ok ? null : m.error} />
            <NumberField label="Reductores" value={values.r} onChange={(v) => setValue("r", v)} error={r.ok ? null : r.error} />
          </div>
          <SelectField label="Combinador en cada mapeador" value={combinable(job) && values.comb === "si" ? "si" : "no"} onChange={(v) => setValue("comb", v)} options={[{ value: "no", label: "No" }, { value: "si", label: combinable(job) ? "Sí" : "Sí (no aplicable a este trabajo)" }]} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {run && run.ok ? (
        <>
          <ResultCard label="Resultado de reduce" value={`${run.value.result.length} clave${run.value.result.length === 1 ? "" : "s"}`} detail={`Los mapeadores emiten ${run.value.emitted} pares y se envían ${run.value.shipped} a la fase shuffle${run.value.shipped < run.value.emitted ? " gracias al combinador" : ""}.`} />
          <StatGrid>
            <Stat label="Pares emitidos por map" value={run.value.emitted} />
            <Stat label="Pares enviados al shuffle" value={run.value.shipped} />
            <Stat label="Claves distintas" value={run.value.groups.length} />
          </StatGrid>
          <DataTable caption="Fase map" columns={["Mapeador", "Registro", "Pares emitidos"]} rows={run.value.afterMap.map((x, i) => ({ key: i, cells: [`M${x.mapper}`, x.record, x.pairs.map((p) => `(${p.key}, ${fmt(p.value)})`).join(" ") || "—"] }))} />
          <DataTable caption="Fase shuffle: valores agrupados por clave" columns={["Clave", "Valores", "Reductor"]} rows={run.value.groups.map((g) => ({ key: g.key, cells: [g.key, g.values.map(fmt).join(", "), `R${g.reducer}`] }))} />
          <DataTable caption="Fase reduce" columns={["Clave", "Valor final"]} rows={run.value.result.map((x) => ({ key: x.key, cells: [x.key, fmt(x.value)] }))} />
        </>
      ) : (
        <InvalidNotice />
      )}
      <Callout>El combinador es un reduce local previo al shuffle: solo vale si la operación es asociativa y conmutativa (suma, máximo), no para la media, que exige llevar suma y contador. Las claves iguales siempre llegan al mismo reductor.</Callout>
    </ToolLayout>
  )
}
