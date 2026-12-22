"use client"

import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { ALU_OPERATIONS, compare, TYPES, UNIT_NAMES, type Mix, type Unit } from "@/lib/tools/digital/datapath"
import { formatNumber } from "@/lib/tools/format"
import { parseNonNegative, parsePositive } from "@/lib/tools/stats/inputs"

const DEFAULTS = { im: "200", regRead: "100", alu: "200", dm: "200", regWrite: "100", R: "52", lw: "25", sw: "10", beq: "11", j: "2", over: "0", stalls: "0", n: "1000000" }
const UNITS = Object.keys(UNIT_NAMES) as Unit[]

export function DatapathTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const times = UNITS.map((u) => parsePositive(values[u], UNIT_NAMES[u]))
  const mixes = TYPES.map((t) => parseNonNegative(values[t.id], `El porcentaje de ${t.id}`))
  const over = parseNonNegative(values.over, "La sobrecarga del registro de segmentación")
  const stalls = parseNonNegative(values.stalls, "Las detenciones por instrucción")
  const n = parsePositive(values.n, "El número de instrucciones")
  const ok = times.every((t) => t.ok) && mixes.every((m) => m.ok) && over.ok && stalls.ok && n.ok && mixes.reduce((s, m) => s + (m.ok ? m.value : 0), 0) > 0
  return (
    <ToolLayout
      inputs={
        <>
          {UNITS.map((u, i) => (
            <NumberField key={u} label={`${UNIT_NAMES[u]} (ps)`} value={values[u]} onChange={(v) => setValue(u, v)} error={times[i].ok ? null : times[i].error} />
          ))}
          {TYPES.map((t, i) => (
            <NumberField key={t.id} label={`Frecuencia de ${t.name} (%)`} value={values[t.id]} onChange={(v) => setValue(t.id, v)} error={mixes[i].ok ? null : mixes[i].error} />
          ))}
          <NumberField label="Sobrecarga del registro de segmentación (ps)" value={values.over} onChange={(v) => setValue("over", v)} error={over.ok ? null : over.error} />
          <NumberField label="Detenciones por instrucción (segmentada)" value={values.stalls} onChange={(v) => setValue("stalls", v)} error={stalls.ok ? null : stalls.error} hint="Por ejemplo 0,2: de media, 0,2 ciclos de detención por instrucción." />
          <NumberField label="Instrucciones del programa" value={values.n} onChange={(v) => setValue("n", v)} error={n.ok ? null : n.error} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ok ? <Results values={values} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ values }: { values: Record<string, string> }) {
  const num = (k: string) => Number(values[k].replace(",", "."))
  const times = Object.fromEntries(UNITS.map((u) => [u, num(u)])) as Record<Unit, number>
  const mix = Object.fromEntries(TYPES.map((t) => [t.id, num(t.id)])) as Mix
  const c = compare(times, mix, num("over"), num("stalls"), num("n"))
  const ms = (ps: number) => `${formatNumber(ps / 1e9, 6)} ms`
  return (
    <>
      <ResultCard label="Reloj del monociclo" value={`${formatNumber(c.singleCycle, 6)} ps`} detail={`Lo marca la instrucción más lenta (${c.criticalType.name}), que recorre ${c.criticalType.units.map((u) => UNIT_NAMES[u]).join(" → ")}.`} />
      <StatGrid>
        <Stat label="Reloj monociclo" value={`${formatNumber(c.singleCycle, 6)} ps`} />
        <Stat label="Reloj multiciclo / segmentado" value={`${formatNumber(c.pipelineCycle, 6)} ps`} />
        <Stat label="CPI multiciclo" value={formatNumber(c.multiCpi, 4)} />
        <Stat label="CPI segmentada" value={formatNumber(c.pipelineCpi, 4)} />
      </StatGrid>
      <DataTable caption={`Tiempo de ejecución de ${formatNumber(num("n"), 8)} instrucciones`} columns={["Implementación", "Reloj (ps)", "CPI", "Tiempo"]} rows={[{ key: "s", cells: ["Monociclo", formatNumber(c.singleCycle, 6), "1", ms(c.total.single)] }, { key: "m", cells: ["Multiciclo", formatNumber(c.multiCycle, 6), formatNumber(c.multiCpi, 4), ms(c.total.multi)] }, { key: "p", cells: ["Segmentada", formatNumber(c.pipelineCycle, 6), formatNumber(c.pipelineCpi, 4), ms(c.total.pipeline)], highlighted: true }]} />
      <p className="text-sm text-muted-foreground">Aceleración de la segmentada sobre el monociclo: {formatNumber(c.speedupPipelineOverSingle, 4)} (el ideal con 5 etapas sería 5, pero las etapas no están equilibradas: la más lenta marca el reloj).</p>
      <DataTable caption="Camino de datos recorrido por cada instrucción" columns={["Instrucción", ...UNITS.map((u) => UNIT_NAMES[u]), "Tiempo (ps)", "Ciclos (multiciclo)"]} rows={c.rows.map((r) => ({ key: r.type.id, cells: [r.type.name, ...UNITS.map((u) => (r.type.units.includes(u) ? `${times[u]}` : "—")), String(r.singleTime), String(r.type.cycles)], highlighted: r.type.id === c.criticalType.id }))} />
      <DataTable caption="Señales de control" columns={["Instrucción", "RegDst", "ALUSrc", "MemtoReg", "RegWrite", "MemRead", "MemWrite", "Branch", "Jump", "ALUOp"]} rows={TYPES.map((t) => ({ key: t.id, cells: [t.name, t.control.regDst, String(t.control.aluSrc), t.control.memToReg, String(t.control.regWrite), String(t.control.memRead), String(t.control.memWrite), String(t.control.branch), String(t.control.jump), t.control.aluOp] }))} />
      <DataTable caption="Control de la ALU (ALUOp + campo funct)" columns={["ALUOp", "Funct", "Operación", "Control ALU", "ALU"]} rows={ALU_OPERATIONS.map((o, i) => ({ key: i, cells: [o.aluOp, o.funct, o.operation, o.control, o.text] }))} />
      <Callout>Valores de partida de Patterson–Hennessy. «X» en una señal significa «no importa». Las señales y los tiempos son los del camino de datos didáctico de cinco etapas; el de los apuntes puede variar en los nombres.</Callout>
    </>
  )
}
