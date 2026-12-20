"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { bin, CONTROL_ROWS, controlRowFor, decodeWord, encodeProgram, hex, type Fields } from "@/lib/tools/digital/mips-encoding"
import { parseProgram } from "@/lib/tools/digital/mips"
import { cn } from "@/lib/utils"

const DEFAULTS = { prog: "loop: ld r2, 8(r3)\ndadd r1, r2, r3\nbeq r1, r0, loop\nsd r1, -8(r3)\nj loop", base: "0xD0000000", word: "" }

const FIELD_COLORS = ["bg-sky-500/15", "bg-emerald-500/15", "bg-amber-500/20", "bg-violet-500/15", "bg-rose-500/15", "bg-teal-500/15"]

function FieldRow({ fields }: { fields: Fields }) {
  return (
    <div className="flex gap-1 overflow-x-auto text-center font-mono text-xs">
      {fields.map((f, i) => (
        <div key={f.name} style={{ flex: f.bits }} className={cn("min-w-14 rounded-md border px-1.5 py-1", FIELD_COLORS[i % FIELD_COLORS.length])}>
          <p className="font-sans text-[10px] text-muted-foreground">
            {f.name} · {f.bits}
          </p>
          <p>{bin(f.value, f.bits)}</p>
          <p className="font-sans text-[10px]">{f.value}</p>
        </div>
      ))}
    </div>
  )
}

export function MipsEncodingTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const program = parseProgram(values.prog)
  const base = /^(0x[0-9a-f]+|\d+)$/i.test(values.base.trim()) ? Number(values.base.trim()) : NaN
  const baseError = Number.isSafeInteger(base) && base >= 0 && base % 4 === 0 ? null : "La dirección inicial tiene que ser un múltiplo de 4 (0x… o decimal)."
  const word = values.word.trim() ? (/^(0x)?[0-9a-f]{1,8}$/i.test(values.word.trim()) ? parseInt(values.word.trim().replace(/^0x/i, ""), 16) : NaN) : null
  const wordError = word != null && Number.isNaN(word) ? "Escribe hasta 8 cifras hexadecimales." : null
  const programError = program.ok ? null : program.errors.slice(0, 3).map((e) => `Línea ${e.line}: ${e.message}`).join(" ")
  const encoded = program.ok && !baseError ? encodeProgram(program.program, base) : null
  return (
    <ToolLayout
      inputs={
        <>
          <TextAreaField label="Programa MIPS64" value={values.prog} onChange={(v) => setValue("prog", v)} error={programError} hint="Una instrucción por línea, con etiquetas. Sin coma flotante." rows={8} />
          <NumberField label="Dirección de la primera instrucción" value={values.base} onChange={(v) => setValue("base", v)} error={baseError} hint="Para los destinos de saltos y j (en hexadecimal, 0x…)." />
          <TextField label="O una palabra para desensamblar (hex)" value={values.word} onChange={(v) => setValue("word", v)} error={wordError} hint="Por ejemplo DC620008." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {word != null && !Number.isNaN(word) && <Decoded word={word} />}
      {encoded?.ok ? (
        <Encoded items={encoded.items} base={base} program={program.ok ? program.program : []} />
      ) : encoded && !encoded.ok ? (
        <InvalidNotice>{encoded.errors.slice(0, 3).map((e) => `Línea ${e.line}: ${e.message}`).join(" ")}</InvalidNotice>
      ) : word == null || Number.isNaN(word) ? (
        <InvalidNotice />
      ) : null}
    </ToolLayout>
  )
}

function Decoded({ word }: { word: number }) {
  const d = decodeWord(word)
  return d ? (
    <ResultCard peek={false} label={`Desensamblado de ${hex(word, 8)}h`} value={<span className="font-mono">{d.text}</span>} detail={<FieldRow fields={d.fields} />} />
  ) : (
    <ResultCard peek={false} label={`Desensamblado de ${hex(word, 8)}h`} value="No está en la tabla" detail="La instrucción no es una de las que codifica esta herramienta." />
  )
}

function Encoded({ items, base, program }: { items: ReturnType<typeof encodeProgram> extends infer R ? (R extends { ok: true; items: infer I } ? I : never) : never; base: number; program: ReturnType<typeof parseProgram> extends infer R ? (R extends { ok: true; program: infer P } ? P : never) : never }) {
  const first = items[0]
  return (
    <>
      {first && <ResultCard label={`${first.text} (formato ${first.format})`} value={<span className="font-mono">{hex(first.word, 8)}h</span>} detail={<FieldRow fields={first.fields} />} />}
      <DataTable
        caption="Programa codificado (en memoria como bytes consecutivos, big-endian en la tabla)"
        columns={["Dirección", "Instrucción", "Formato", "Palabra", "Bytes", "Binario"]}
        rows={items.map((i) => ({
          key: i.index,
          cells: [
            `0x${hex(base + 4 * i.index, 8)}`,
            i.text,
            i.format,
            `${hex(i.word, 8)}h`,
            hex(i.word, 8).match(/../g)!.join(" "),
            bin(i.word, 32).match(/.{1,8}/g)!.join(" "),
          ],
        }))}
      />
      {items.some((i) => i.note) && (
        <Steps title="Ver los cálculos de cada instrucción">
          <ul className="space-y-3 text-sm">
            {items.map((i) => (
              <li key={i.index} className="space-y-1.5">
                <p className="font-mono">{i.text}</p>
                <FieldRow fields={i.fields} />
                {i.note && <p className="text-muted-foreground">{i.note}</p>}
              </li>
            ))}
          </ul>
        </Steps>
      )}
      <DataTable
        caption="Señales de control del camino de datos monociclo por tipo de instrucción"
        columns={["Tipo", "RegDst", "ALUSrc", "MemtoReg", "RegWrite", "MemRead", "MemWrite", "Branch"]}
        rows={CONTROL_ROWS.map((c) => ({
          key: c.kind,
          highlighted: program.some((p) => controlRowFor(p).kind === c.kind),
          cells: [c.kind, c.regDst, c.aluSrc, c.memToReg, c.regWrite, c.memRead, c.memWrite, c.branch],
        }))}
      />
    </>
  )
}
