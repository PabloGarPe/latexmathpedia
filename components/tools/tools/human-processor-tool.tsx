"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { CYCLES, estimateTime, MAX_CYCLES, MEMORIES, memoryStatus, shortTermFit, type Memory } from "@/lib/tools/hci/processor"
import { parseIntegerIn, parseNonNegative } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "reaccion", label: "Tiempo de reacción (ciclos)" },
  { value: "memoria", label: "Memoria: ¿sigue ahí el estímulo?" },
] as const

const MEMORY_OPTIONS = [
  { value: "visual", label: "Memoria visual" },
  { value: "auditory", label: "Memoria auditiva" },
] as const

const DEFAULTS = { modo: "reaccion", p: "1", c: "1", m: "1", mem: "visual", ms: "150", chunks: "7" }

const NAMES = { perceptual: "Perceptual", cognitive: "Cognitivo", motor: "Motriz" } as const

const ms = (value: number) => `${String(Math.round(value * 100) / 100).replace(".", ",")} ms`

export function HumanProcessorTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = values.modo === "memoria" ? "memoria" : "reaccion"
  const memory = (values.mem === "auditory" ? "auditory" : "visual") as Memory
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Qué quieres calcular" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "reaccion" ? (
            <>
              <NumberField label="Ciclos perceptuales" value={values.p} onChange={(v) => setValue("p", v)} hint="Percibir el estímulo: 100 ms por ciclo." />
              <NumberField label="Ciclos cognitivos" value={values.c} onChange={(v) => setValue("c", v)} hint="Decidir o comparar: 70 ms por ciclo." />
              <NumberField label="Ciclos motrices" value={values.m} onChange={(v) => setValue("m", v)} hint="Mover el dedo o la mano: 70 ms por ciclo." />
            </>
          ) : (
            <>
              <SelectField label="Memoria sensorial" value={memory} onChange={(v) => setValue("mem", v)} options={MEMORY_OPTIONS} />
              <NumberField label="Tiempo transcurrido (ms)" value={values.ms} onChange={(v) => setValue("ms", v)} />
              <NumberField label="Trozos de información a recordar" value={values.chunks} onChange={(v) => setValue("chunks", v)} hint="Memoria a corto plazo: 7 ± 2 elementos." />
            </>
          )}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "reaccion" ? <Reaction p={values.p} c={values.c} m={values.m} /> : <MemoryView memory={memory} time={values.ms} chunks={values.chunks} />}
    </ToolLayout>
  )
}

function Reaction({ p, c, m }: { p: string; c: string; m: string }) {
  const perceptual = parseIntegerIn(p, "Los ciclos perceptuales", 0, MAX_CYCLES)
  const cognitive = parseIntegerIn(c, "Los ciclos cognitivos", 0, MAX_CYCLES)
  const motor = parseIntegerIn(m, "Los ciclos motrices", 0, MAX_CYCLES)
  const bad = [perceptual, cognitive, motor].find((x) => !x.ok)
  if (bad && !bad.ok) return <InvalidNotice>{bad.error}</InvalidNotice>
  if (!perceptual.ok || !cognitive.ok || !motor.ok) return null
  const estimate = estimateTime({ perceptual: perceptual.value, cognitive: cognitive.value, motor: motor.value })
  return (
    <>
      <ResultCard
        label="Tiempo de reacción medio"
        statement={<span className="font-mono text-sm">{`${perceptual.value} perceptual · ${cognitive.value} cognitivo · ${motor.value} motriz`}</span>}
        value={ms(estimate.typical)}
        detail={`Entre ${ms(estimate.fast)} (el más rápido) y ${ms(estimate.slow)} (el más lento).`}
      />
      <DataTable
        caption="Tiempo por procesador (ciclos × tiempo del ciclo)"
        columns={["Procesador", "Ciclos", "Ciclo medio", "Rápido", "Lento", "Total medio"]}
        rows={estimate.byProcessor.map((row) => ({
          key: row.processor,
          cells: [NAMES[row.processor], String(row.cycles), ms(CYCLES[row.processor].typical), ms(row.cycles * CYCLES[row.processor].fast), ms(row.cycles * CYCLES[row.processor].slow), ms(row.typical)],
        }))}
      />
    </>
  )
}

function MemoryView({ memory, time, chunks }: { memory: Memory; time: string; chunks: string }) {
  const elapsed = parseNonNegative(time, "El tiempo")
  const items = parseIntegerIn(chunks, "Los trozos", 1, 100)
  if (!elapsed.ok) return <InvalidNotice>{elapsed.error}</InvalidNotice>
  if (!items.ok) return <InvalidNotice>{items.error}</InvalidNotice>
  const status = memoryStatus(memory, elapsed.value)
  const profile = MEMORIES[memory]
  return (
    <>
      <ResultCard
        label={`¿Sigue en la memoria ${memory === "visual" ? "visual" : "auditiva"} tras ${ms(elapsed.value)}?`}
        value={status.typical ? "Sí" : "No"}
        detail={`Tiempo de extinción medio ${ms(profile.persistence.typical)} (de ${ms(profile.persistence.fast)} a ${ms(profile.persistence.slow)}): ${status.fast ? "sigue incluso en el peor caso" : status.slow ? "depende de la persona" : "ya se ha perdido en el mejor caso"}.`}
      />
      <DataTable
        caption="Memoria sensorial según el caso del modelo"
        columns={["Caso", "Extinción", "¿Sigue ahí?", "Tamaño (caracteres)"]}
        rows={(["fast", "typical", "slow"] as const).map((key) => ({
          key,
          cells: [{ fast: "Más corto", typical: "Medio", slow: "Más largo" }[key], ms(profile.persistence[key]), status[key] ? "Sí" : "No", String(profile.capacity[key]).replace(".", ",")],
        }))}
      />
      <ResultCard
        peek={false}
        label={`Memoria a corto plazo: ${items.value} trozos`}
        value={shortTermFit(items.value)}
        detail="Capacidad de 7 ± 2 elementos: agrupa la información en trozos (separadores, orden, significado) para que quepa."
      />
    </>
  )
}
