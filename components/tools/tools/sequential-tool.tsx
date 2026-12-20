"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { MathBlock } from "@/components/tools/math-block"
import { ResultCard } from "@/components/tools/result-card"
import { TimingChart, type TimingSignal } from "@/components/tools/timing-chart"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { FLIP_FLOPS, MAX_BUS_BITS, parseBusProgram, parseSequence, simulateBus, simulateFlipFlop, type FlipFlopKind, type Level } from "@/lib/tools/digital/sequential"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const MODES = [
  { value: "biestable", label: "Biestable (D, T, SR, JK)" },
  { value: "bus", label: "Dos registros sobre un bus" },
] as const
const KINDS = (Object.keys(FLIP_FLOPS) as FlipFlopKind[]).map((key) => ({ value: key, label: FLIP_FLOPS[key].label }))
const QS = [
  { value: "0", label: "Q = 0" },
  { value: "1", label: "Q = 1" },
] as const

const DEFAULTS = {
  modo: "biestable",
  tipo: "D",
  q0: "0",
  e1: "1 1 0 1 0 0 1 1",
  e2: "0 1 0 1 1 0 0 1",
  bits: "4",
  a0: "1010",
  b0: "0011",
  prog: "READ_A\nREAD_B WRITE_A\nIN=1111 WRITE_B\nREAD_A READ_B",
}

export function SequentialTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const mode = values.modo === "bus" ? "bus" : "biestable"
  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Circuito" value={mode} onChange={(v) => setValue("modo", v)} options={MODES} />
          {mode === "biestable" ? <FlipFlopInputs values={values} setValue={setValue} /> : <BusInputs values={values} setValue={setValue} />}
          <ToolActions onReset={reset} />
        </>
      }
    >
      {mode === "biestable" ? <FlipFlopResult values={values} /> : <BusResult values={values} />}
    </ToolLayout>
  )
}

type Values = typeof DEFAULTS
type Panel = { values: Values; setValue: (key: keyof Values, value: string) => void }

const kindOf = (values: Values): FlipFlopKind => (values.tipo in FLIP_FLOPS ? (values.tipo as FlipFlopKind) : "D")

function FlipFlopInputs({ values, setValue }: Panel) {
  const kind = kindOf(values)
  const names = FLIP_FLOPS[kind].inputs
  const first = parseSequence(values.e1)
  const second = parseSequence(values.e2, first.ok ? first.values.length : undefined)
  return (
    <>
      <SelectField label="Tipo" value={kind} onChange={(v) => setValue("tipo", v)} options={KINDS} />
      <SelectField label="Estado inicial" value={values.q0 === "1" ? "1" : "0"} onChange={(v) => setValue("q0", v)} options={QS} />
      <TextField label={`Entrada ${names[0]} en cada flanco`} value={values.e1} onChange={(v) => setValue("e1", v)} error={first.ok ? null : first.error} hint="Un 0 o un 1 por ciclo de reloj." />
      {names.length > 1 && <TextField label={`Entrada ${names[1]} en cada flanco`} value={values.e2} onChange={(v) => setValue("e2", v)} error={second.ok ? null : second.error} />}
    </>
  )
}

function FlipFlopResult({ values }: { values: Values }) {
  const kind = kindOf(values)
  const names = FLIP_FLOPS[kind].inputs
  const first = parseSequence(values.e1)
  const second = parseSequence(values.e2, first.ok ? first.values.length : undefined)
  if (!first.ok || (names.length > 1 && !second.ok)) return <InvalidNotice />
  const inputs: Level[][] = names.length > 1 && second.ok ? [first.values, second.values] : [first.values]
  const initial: Level = values.q0 === "1" ? 1 : 0
  const steps = simulateFlipFlop(kind, initial, inputs)
  const signals: TimingSignal[] = [
    ...names.map((name, i) => ({ label: name, values: inputs[i] })),
    { label: "Q", values: steps.map((s) => s.after) },
  ]
  const last = steps[steps.length - 1]
  return (
    <>
      <ResultCard statement={<MathBlock tex={FLIP_FLOPS[kind].equation} />} label={`Q tras ${steps.length} ciclos`} value={last.after === "X" ? "indeterminada" : last.after} detail="Todos los cambios ocurren en el flanco de subida del reloj." />
      <TimingChart signals={signals} cycles={steps.length} label={`Cronograma del ${FLIP_FLOPS[kind].label.toLowerCase()}`} caption="Q cambia en el flanco de subida del reloj (el comienzo de cada ciclo) con los valores que tienen las entradas en ese instante." />
      <DataTable
        caption="Ciclo a ciclo"
        columns={["Ciclo", ...names, "Q antes", "Q después", "Qué pasa"]}
        rows={steps.map((s) => ({ key: s.cycle, cells: [s.cycle, ...s.inputs, String(s.before), String(s.after), s.note] }))}
      />
    </>
  )
}

function BusInputs({ values, setValue }: Panel) {
  const bits = parseIntegerIn(values.bits, "El ancho", 1, MAX_BUS_BITS)
  const width = bits.ok ? bits.value : 4
  const re = new RegExp(`^[01]{${width}}$`)
  const program = parseBusProgram(values.prog, width)
  return (
    <>
      <NumberField label="Bits de cada registro" value={values.bits} onChange={(v) => setValue("bits", v)} error={bits.ok ? null : bits.error} />
      <TextField label="Valor inicial de A" value={values.a0} onChange={(v) => setValue("a0", v)} error={re.test(values.a0) ? null : `${width} bits (ceros y unos).`} />
      <TextField label="Valor inicial de B" value={values.b0} onChange={(v) => setValue("b0", v)} error={re.test(values.b0) ? null : `${width} bits (ceros y unos).`} />
      <TextAreaField
        label="Señales de cada ciclo (una línea por ciclo)"
        value={values.prog}
        onChange={(v) => setValue("prog", v)}
        rows={6}
        error={program.ok ? null : program.error}
        hint="READ_A, WRITE_A, READ_B, WRITE_B y IN=bits para un dato externo que maneja el bus."
      />
    </>
  )
}

function BusResult({ values }: { values: Values }) {
  const bits = parseIntegerIn(values.bits, "El ancho", 1, MAX_BUS_BITS)
  if (!bits.ok) return <InvalidNotice />
  const width = bits.value
  const re = new RegExp(`^[01]{${width}}$`)
  const program = parseBusProgram(values.prog, width)
  if (!re.test(values.a0) || !re.test(values.b0) || !program.ok) return <InvalidNotice />
  const steps = simulateBus(width, values.a0, values.b0, program.cycles)
  const last = steps[steps.length - 1]
  const problems = steps.filter((s) => s.problem).length
  return (
    <>
      <ResultCard
        label="Contenido final"
        value={<span className="font-mono">A = {last.a} · B = {last.b}</span>}
        detail={problems > 0 ? `${problems} ciclo${problems === 1 ? "" : "s"} con problemas en el bus (marcados abajo).` : "Los buffers triestado se turnan sin conflictos: en cada ciclo manda una sola fuente."}
      />
      <DataTable
        caption="El buffer triestado de cada registro pone su valor en el bus con READ; el registro lo copia en el flanco de subida con WRITE"
        columns={["Ciclo", "Señales", "Bus", "A", "B", "Aviso"]}
        rows={steps.map((s) => ({
          key: s.cycle,
          highlighted: s.problem != null,
          cells: [s.cycle, s.signals.join(" ") || "—", <span key="b" className="font-mono">{s.bus}</span>, <span key="a" className="font-mono">{s.a}</span>, <span key="c" className="font-mono">{s.b}</span>, s.problem ?? ""],
        }))}
      />
    </>
  )
}
