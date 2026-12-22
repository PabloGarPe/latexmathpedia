"use client"

import { useMemo } from "react"
import { Callout } from "@/components/tools/callout"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { parseProgram } from "@/lib/tools/digital/mips"
import { schedule } from "@/lib/tools/digital/superscalar"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { prog: "ld r1, 0(r2)\ndadd r3, r1, r4\ndadd r5, r6, r7\ndadd r8, r3, r5\nsd r8, 0(r9)\ndaddi r2, r2, 8", w: "2", mem: "1", alu: "2", fp: "1", lc: "2", lf: "4", lm: "4" }

const FIELDS = [
  ["w", "Anchura de emisión W", 1, 8],
  ["mem", "Puertos de memoria", 1, 4],
  ["alu", "ALU de enteros", 1, 8],
  ["fp", "Unidades de coma flotante", 1, 4],
  ["lc", "Latencia de la carga", 1, 20],
  ["lf", "Latencia de coma flotante", 1, 40],
  ["lm", "Latencia de multiplicación entera", 1, 40],
] as const

export function SuperscalarTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const program = useMemo(() => parseProgram(values.prog), [values.prog])
  const parsed = FIELDS.map(([key, , min, max]) => parseIntegerIn(values[key], "El valor", min, max))
  const ok = program.ok && parsed.every((p) => p.ok)
  const [w, mem, alu, fp, lc, lf, lm] = parsed.map((p) => (p.ok ? p.value : 1))
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Programa MIPS64" value={values.prog} onChange={(v) => setValue("prog", v)} rows={9} error={program.ok ? null : program.errors[0] ? `Línea ${program.errors[0].line}: ${program.errors[0].message}` : "No se pudo leer."} hint="Una instrucción por línea, con etiquetas y saltos (se siguen de verdad)." />
          {FIELDS.map(([key, label, min, max], i) => (
            <NumberField key={key} label={label} value={values[key]} onChange={(v) => setValue(key, v)} error={parsed[i].ok ? null : parsed[i].error} hint={`De ${min} a ${max}.`} />
          ))}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ok && program.ok ? <Results program={program.program} w={w} mem={mem} alu={alu} fp={fp} lat={{ alu: 1, load: lc, store: 1, multiply: lm, fp: lf, branch: 1 }} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ program, w, mem, alu, fp, lat }: { program: Extract<ReturnType<typeof parseProgram>, { ok: true }>["program"]; w: number; mem: number; alu: number; fp: number; lat: Parameters<typeof schedule>[2] }) {
  const r = useMemo(() => schedule(program, { width: w, memoryPorts: mem, integerUnits: alu, fpUnits: fp }, lat), [program, w, mem, alu, fp, lat])
  const scalar = useMemo(() => schedule(program, { width: 1, memoryPorts: 1, integerUnits: 1, fpUnits: 1 }, lat), [program, lat])
  const byCycle = new Map<number, string[]>()
  for (const i of r.issued) byCycle.set(i.cycle, [...(byCycle.get(i.cycle) ?? []), i.instr.text])
  const cycleRows = Array.from({ length: r.cycles }, (_, c) => c + 1).map((c) => ({ key: c, cells: [String(c), ...Array.from({ length: w }, (_, s) => byCycle.get(c)?.[s] ?? "—")] }))
  return (
    <>
      <ResultCard label={`Procesador superescalar de anchura ${w}, emisión en orden`} value={`${r.cycles} ciclos · IPC = ${r.ipc.toFixed(2).replace(".", ",")}`} detail={`${r.issued.length} instrucciones ejecutadas${r.truncated ? " (cortado en el límite)" : ""}. El escalar ideal (W = 1) tardaría ${scalar.cycles} ciclos: aceleración ${(scalar.cycles / Math.max(1, r.cycles)).toFixed(2).replace(".", ",")}.`} />
      <StatGrid>
        <Stat label="Ciclos" value={r.cycles} />
        <Stat label="IPC" value={r.ipc.toFixed(2).replace(".", ",")} />
        <Stat label="CPI" value={(r.cycles / Math.max(1, r.issued.length)).toFixed(2).replace(".", ",")} />
        <Stat label="Ciclos del escalar" value={scalar.cycles} />
      </StatGrid>
      <DataTable caption="Instrucciones emitidas en cada ciclo" columns={["Ciclo", ...Array.from({ length: w }, (_, i) => `Ranura ${i + 1}`)]} rows={cycleRows} />
      <DataTable caption="Por qué se emite cada una cuando se emite" columns={["#", "Instrucción", "Ciclo", "Motivo del retraso"]} rows={r.issued.slice(0, 60).map((i) => ({ key: i.seq, cells: [String(i.seq + 1), i.instr.text, String(i.cycle), i.why.reason === "ninguna" ? "—" : `${i.why.reason}: ${i.why.detail}`] }))} />
      <Callout>Modelo simplificado: emisión en orden con reenvío (un dependiente puede emitirse el ciclo en que el productor acaba), predicción de saltos perfecta y un salto por ciclo. No es un simulador de ejecución fuera de orden ni de renombrado.</Callout>
    </>
  )
}
