"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { MAX_CPUS, parseOps, simulateMesi, STATE_TABLE } from "@/lib/tools/digital/mesi"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"
import { cn } from "@/lib/utils"

const DEFAULTS = { cpus: "2", ops: "P1L P2L P1E P2L" }

const COLOR: Record<string, string> = {
  M: "bg-rose-500/20 text-rose-900 dark:text-rose-100",
  E: "bg-sky-500/20 text-sky-900 dark:text-sky-100",
  S: "bg-emerald-500/20 text-emerald-900 dark:text-emerald-100",
  I: "bg-muted text-muted-foreground",
}

export function MesiTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const cpus = parseIntegerIn(values.cpus, "Los procesadores", 2, MAX_CPUS)
  const ops = cpus.ok ? parseOps(values.ops, cpus.value) : null
  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Procesadores (cada uno con su L1)" value={values.cpus} onChange={(v) => setValue("cpus", v)} error={cpus.ok ? null : cpus.error} />
          <TextField label="Accesos al bloque compartido" value={values.ops} onChange={(v) => setValue("ops", v)} error={ops && !ops.ok ? ops.error : null} hint="P1L es una lectura de P1 y P2E una escritura de P2, en orden." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {cpus.ok && ops?.ok ? <Results cpus={cpus.value} ops={ops.ops} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ cpus, ops }: { cpus: number; ops: ReturnType<typeof parseOps> extends infer R ? (R extends { ok: true; ops: infer O } ? O : never) : never }) {
  const steps = simulateMesi(cpus, ops)
  const last = steps[steps.length - 1]
  const busCount = steps.filter((s) => s.bus !== "—").length
  const writeBacks = steps.filter((s) => s.writeBack != null).length
  const memoryReads = steps.filter((s) => s.memoryRead).length
  const hits = steps.filter((s) => s.hit).length
  return (
    <>
      <ResultCard label="Estado final del bloque" value={<span className="flex flex-wrap gap-2">{last.after.map((s, i) => <span key={i} className={cn("rounded-md px-2.5 py-0.5 text-2xl", COLOR[s])}>P{i + 1}: {s}</span>)}</span>} detail={`${steps.length} accesos · ${hits} aciertos · ${busCount} transacciones en el bus`} />
      <StatGrid>
        <Stat label="Transacciones de bus" value={busCount} />
        <Stat label="Lecturas de memoria" value={memoryReads} />
        <Stat label="Escrituras a memoria" value={writeBacks} />
      </StatGrid>
      <DataTable
        caption="Cada acceso: estados antes y después y lo que pasa en el bus"
        columns={["Acceso", "Resultado", "Bus", ...Array.from({ length: cpus }, (_, i) => `P${i + 1}`), "Qué ocurre"]}
        rows={steps.map((s) => ({
          key: s.index,
          highlighted: s.hit,
          cells: [`P${s.cpu + 1} ${s.write ? "escribe" : "lee"}`, s.hit ? "Acierto" : "Fallo", s.bus, ...s.after.map((st, i) => (s.before[i] === st ? st : `${s.before[i]}→${st}`)), s.note],
        }))}
      />
      <DataTable
        caption="Estados de MESI"
        columns={["Estado", "Línea válida", "Modificada", "Coherente con memoria", "En otra caché"]}
        rows={STATE_TABLE.map((s) => ({ key: s.state, cells: [`${s.state} · ${s.name}`, s.valid ? "Sí" : "No", s.modified ? "Sí" : "No", s.coherent, s.others] }))}
      />
    </>
  )
}
