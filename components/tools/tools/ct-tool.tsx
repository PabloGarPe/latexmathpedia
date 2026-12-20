"use client"

import { useMemo } from "react"
import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Stepper } from "@/components/tools/stepper"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { assemble, MAX_SOURCE_LINES, type Program } from "@/lib/tools/digital/ct-assembler"
import { flagsText, MAX_KEYS, parseKeys, run, stepsToEnd, VIDEO_COLUMNS, videoText } from "@/lib/tools/digital/ct-cpu"
import { CT_EXAMPLES } from "@/lib/tools/digital/ct-examples"
import { FETCH } from "@/lib/tools/digital/ct-micro"
import { OPS, wordBinary, wordHex } from "@/lib/tools/digital/ct-isa"

const EXAMPLE_OPTIONS = [...CT_EXAMPLES.map((e) => ({ value: e.id, label: e.label })), { value: "propio", label: "Mi programa" }]
const DEFAULTS = { ej: CT_EXAMPLES[0].id, src: "", teclas: CT_EXAMPLES[0].keys, paso: "0" }

const hex = (value: number, digits = 4) => value.toString(16).toUpperCase().padStart(digits, "0")

export function CtTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  // Un ejemplo se carga por su id (la URL queda corta); solo «Mi programa» guarda el texto en `src`.
  const example = CT_EXAMPLES.find((e) => e.id === values.ej)
  const source = example ? example.source : values.src
  const assembled = useMemo(() => assemble(source), [source])
  const keys = useMemo(() => parseKeys(values.teclas), [values.teclas])
  const program = assembled.ok ? assembled.program : null
  const total = useMemo(() => (program ? stepsToEnd(program, keys) : 0), [program, keys])
  const requested = Number.parseInt(values.paso, 10)
  const step = Number.isFinite(requested) ? Math.min(Math.max(requested, 0), total) : 0

  const chooseExample = (id: string) => {
    const chosen = CT_EXAMPLES.find((e) => e.id === id)
    if (chosen) setValue("teclas", chosen.keys)
    else setValue("src", source)
    setValue("ej", id)
    setValue("paso", "0")
  }

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Programa" value={example ? example.id : "propio"} onChange={chooseExample} options={EXAMPLE_OPTIONS} />
          <TextAreaField
            label="Código en ensamblador"
            value={source}
            onChange={(v) => {
              setValue("src", v)
              setValue("ej", "propio")
              setValue("paso", "0")
            }}
            rows={16}
            error={assembled.ok ? null : `Línea ${assembled.errors[0].line}: ${assembled.errors[0].message}${assembled.errors.length > 1 ? ` (y ${assembled.errors.length - 1} error${assembled.errors.length > 2 ? "es" : ""} más)` : ""}`}
            hint={`Hasta ${MAX_SOURCE_LINES} líneas. ORIGEN, INICIO, .PILA, .DATOS, .CODIGO, PROCEDIMIENTO y FIN como en los apuntes.`}
          />
          <TextField label="Teclas pulsadas (buffer del teclado)" value={values.teclas} onChange={(v) => setValue("teclas", v)} hint={`Como mucho ${MAX_KEYS}; el teclado interrumpe (vector 5) si IF = 1.`} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!program ? (
        <>
          <InvalidNotice>El programa no ensambla. Corrige el código:</InvalidNotice>
          <DataTable caption="Errores del ensamblador" columns={["Línea", "Error"]} rows={(assembled.ok ? [] : assembled.errors).map((e, i) => ({ key: i, cells: [e.line, e.message] }))} />
        </>
      ) : (
        <Machine program={program} keys={keys} total={total} step={step} onStep={(n) => setValue("paso", String(n))} />
      )}
    </ToolLayout>
  )
}

function Machine({ program, keys, total, step, onStep }: { program: Program; keys: ReturnType<typeof parseKeys>; total: number; step: number; onStep: (n: number) => void }) {
  const { machine, records } = useMemo(() => run(program, keys, step), [program, keys, step])
  const last = records[records.length - 1]
  const finished = step >= total
  const screen = videoText(machine)
  const showScreen = screen.some((c) => c.ch !== " ") || program.listing.some((l) => l.source.includes("0F1h") || l.source.toUpperCase().includes("F100"))
  return (
    <>
      <ResultCard
        label={last ? `Paso ${step}: ${last.kind === "interrupt" ? "interrupción" : "instrucción"} en ${hex(last.address)}h` : "Estado inicial"}
        value={<span className="font-mono">{last ? last.text : "listo para empezar"}</span>}
        detail={
          last
            ? last.effects.length > 0
              ? `Cambia: ${last.effects.join(" · ")}`
              : "No cambia ningún registro ni posición de memoria."
            : `El PC apunta a ${hex(program.entry)}h; r7 = ${hex(program.stack.top)}h (cima de la pila).`
        }
      />
      <Stepper count={total + 1} index={step} onChange={onStep} intervalMs={700} label="Paso" />
      {finished && machine.haltReason && <InvalidNotice>{machine.haltReason}</InvalidNotice>}
      <StatGrid>
        <Stat label="Instrucciones ejecutadas" value={machine.instructions} />
        <Stat label="Ciclos de reloj" value={machine.cycles} />
        <Stat label="PC" value={<span className="font-mono">{hex(machine.pc)}h</span>} />
        <Stat label="SR (ZCOS · IF)" value={<span className="font-mono">{flagsText(machine.flags)}</span>} />
      </StatGrid>
      <DataTable
        caption="Registros (en hexadecimal; resaltados los que ha cambiado el último paso)"
        columns={["Registro", "Hex", "Decimal", "Con signo"]}
        rows={machine.regs.map((value, i) => ({
          key: i,
          highlighted: last?.changed.regs.includes(i),
          cells: [i === 7 ? "r7 (pila)" : `r${i}`, <span key="h" className="font-mono">{hex(value)}</span>, value, value >= 0x8000 ? value - 0x10000 : value],
        }))}
      />
      {last && (
        <DataTable
          caption={`Micromáquina: ${last.micro.length} ciclos de reloj${last.derived ? " (las señales de esta instrucción siguen las reglas de los apuntes, que no la desarrollan)" : ""}`}
          columns={["Ciclo", "Fase", "Señales de control", "Qué hace"]}
          rows={last.micro.map((micro, i) => ({
            key: i,
            cells: [i + 1, last.kind === "interrupt" ? "interrupción" : i < FETCH.length ? "búsqueda" : "ejecución", <span key="s" className="font-mono text-xs">{micro.wait ? "(espera)" : micro.signals.join(", ")}</span>, micro.note ?? ""],
          }))}
        />
      )}
      <DataTable
        caption="Programa en memoria (la flecha es la instrucción que se ejecutará a continuación)"
        columns={["Dirección", "Código", "Binario", "Instrucción"]}
        rows={program.listing.map((line) => ({
          key: line.address,
          highlighted: machine.pc === line.address,
          cells: [`${machine.pc === line.address ? "→ " : ""}${hex(line.address)}h`, <span key="c" className="font-mono">{wordHex(line.word)}{line.op.confirmed ? "" : " ≈"}</span>, <span key="b" className="font-mono text-xs">{wordBinary(line.word)}</span>, <span key="i" className="font-mono">{line.source}</span>],
        }))}
      />
      {(program.data.length > 0 || machine.regs[7] !== program.stack.top) && <Memory program={program} machine={machine} touched={last?.changed.memory ?? []} />}
      {showScreen && <Screen cells={screen} />}
      <Steps title="Codificación de las instrucciones (≈ = código deducido, no confirmado en los apuntes)">
        <DataTable
          caption="5 bits de código, luego los campos de registro de 3 bits y, si hay, 8 bits de valor o desplazamiento"
          columns={["Instrucción", "Formato", "Código", "Confirmado", "Origen"]}
          rows={OPS.map((o) => ({
            key: o.key,
            cells: [o.key.replace("_RR", " r, r").replace("_RM", " r, [r]").replace("_MR", " [r], r"), o.form, o.code.toString(2).padStart(5, "0") + (o.form === "branch" && o.code === 0b11110 ? ` ${(o.cond ?? 0).toString(2).padStart(3, "0")}` : ""), o.confirmed ? "sí" : "≈ no", o.evidence],
          }))}
        />
      </Steps>
    </>
  )
}

function Memory({ program, machine, touched }: { program: Program; machine: ReturnType<typeof run>["machine"]; touched: number[] }) {
  const stackWords = Math.min(program.stack.size, 16)
  const addresses = [...program.data.map((d) => d.address), ...Array.from({ length: stackWords }, (_, i) => program.stack.top - 1 - i)]
  const label = (address: number) => Object.entries(program.labels).find(([, a]) => a === address)?.[0]
  return (
    <DataTable
      caption="Datos y pila (la pila crece hacia direcciones menores; r7 apunta a la cima)"
      columns={["Dirección", "Contenido", "Carácter", "Nota"]}
      rows={addresses.map((address) => {
        const value = machine.memory[address]
        return {
          key: address,
          highlighted: touched.includes(address),
          cells: [`${hex(address)}h`, <span key="v" className="font-mono">{hex(value)}h</span>, value >= 32 && value < 127 ? String.fromCharCode(value) : "", address === machine.regs[7] ? "← cima de la pila" : (label(address) ?? "")],
        }
      })}
    />
  )
}

const COLORS = ["#000000", "#2563eb", "#16a34a", "#06b6d4", "#dc2626", "#c026d3", "#eab308", "#ffffff"]

function Screen({ cells }: { cells: ReturnType<typeof videoText> }) {
  return (
    <figure className="rounded-xl border bg-card p-4">
      <div role="img" aria-label="Pantalla de 15 columnas por 8 filas" className="inline-grid gap-px rounded bg-black p-1 font-mono text-sm" style={{ gridTemplateColumns: `repeat(${VIDEO_COLUMNS}, 1.4rem)` }}>
        {cells.map((cell, i) => (
          <span key={i} className="flex h-6 items-center justify-center" style={{ background: COLORS[cell.bg], color: COLORS[cell.fg] }}>
            {cell.ch}
          </span>
        ))}
      </div>
      <figcaption className="mt-2 text-xs text-muted-foreground">Memoria de vídeo desde F100h: 15 columnas × 8 filas; el byte bajo es el ASCII y el alto el fondo (bits 13-11) y el color (bits 10-8).</figcaption>
    </figure>
  )
}
