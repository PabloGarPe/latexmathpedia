"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField } from "@/components/tools/fields"
import { GanttChart } from "@/components/tools/gantt-chart"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatNumber, formatPercent } from "@/lib/tools/format"
import { ALGORITHMS, parseProcesses, schedule, type Algorithm } from "@/lib/tools/os/scheduling"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { alg: "fcfs", p: "P1 0 8 3\nP2 1 4 1\nP3 2 9 4\nP4 3 5 2", q: "3" }

const avg = (value: number) => formatNumber(value, 3)

export function SchedulingTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const algorithm = (ALGORITHMS.some((a) => a.value === values.alg) ? values.alg : "fcfs") as Algorithm
  const parsed = parseProcesses(values.p)
  const quantum = parseIntegerIn(values.q, "El quantum", 1, 1000)
  const usesPriority = algorithm === "prio" || algorithm === "prio-p"
  const result = parsed.ok && quantum.ok ? schedule(parsed.value, algorithm, quantum.value) : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Algoritmo" value={algorithm} onChange={(v) => setValue("alg", v)} options={ALGORITHMS} />
          {algorithm === "rr" && <NumberField label="Quantum" value={values.q} onChange={(v) => setValue("q", v)} error={quantum.ok ? null : quantum.error} />}
          <TextAreaField
            label="Procesos"
            value={values.p}
            onChange={(v) => setValue("p", v)}
            error={parsed.ok ? null : parsed.error}
            hint={usesPriority ? "Una línea por proceso: nombre, llegada, ráfaga y prioridad (menor número = más prioritario)." : "Una línea por proceso: nombre, llegada y ráfaga (la prioridad solo cuenta en esos algoritmos)."}
            rows={7}
          />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {result && parsed.ok ? (
        <>
          <ResultCard label="Tiempo de espera medio" value={avg(result.averages.waiting)} detail={`Retorno medio ${avg(result.averages.turnaround)} · respuesta media ${avg(result.averages.response)}`} />
          <GanttChart
            segments={result.segments}
            names={parsed.value.map((p) => p.name)}
            label={`Diagrama de Gantt: ${result.segments.map((s) => `${s.name ?? "CPU ociosa"} de ${s.start} a ${s.end}`).join(", ")}`}
            caption="Diagrama de Gantt: quién usa la CPU en cada instante («—» es CPU ociosa)."
          />
          <StatGrid>
            <Stat label="Duración total" value={String(result.total)} />
            <Stat label="Uso de la CPU" value={formatPercent(result.utilization)} />
            <Stat label="Cambios de contexto" value={String(result.contextSwitches)} />
          </StatGrid>
          <DataTable
            caption="Por proceso: retorno = fin − llegada; espera = retorno − ráfaga; respuesta = primer uso − llegada"
            columns={["Proceso", "Llegada", "Ráfaga", ...(usesPriority ? ["Prioridad"] : []), "Fin", "Retorno", "Espera", "Respuesta"]}
            rows={result.stats.map((s) => ({
              key: s.name,
              cells: [s.name, s.arrival, s.burst, ...(usesPriority ? [s.priority] : []), s.finish, s.turnaround, s.waiting, s.response],
            }))}
          />
        </>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}
