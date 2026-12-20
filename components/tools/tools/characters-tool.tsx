"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Steps } from "@/components/tools/steps"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { hexByte, parseCharacters, unicodeLabel } from "@/lib/tools/digital/characters"

const DEFAULTS = { texto: "Añ€😀" }
const bytes = (list: number[]) => list.map(hexByte).join(" ")
const bin = (value: number, width: number) => value.toString(2).padStart(width, "0")

export function CharactersTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const parsed = parseCharacters(values.texto)
  return (
    <ToolLayout
      inputs={
        <>
          <TextField label="Texto o puntos de código" value={values.texto} onChange={(v) => setValue("texto", v)} error={parsed.ok ? null : parsed.error} hint="Escribe caracteres o códigos como U+20AC o 0x41." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!parsed.ok ? <InvalidNotice /> : <Result rows={parsed.rows} />}
    </ToolLayout>
  )
}

function Result({ rows }: { rows: Extract<ReturnType<typeof parseCharacters>, { ok: true }>["rows"] }) {
  const total = (pick: (row: (typeof rows)[number]) => number[]) => rows.reduce((sum, row) => sum + pick(row).length, 0)
  const first = rows[0]
  return (
    <>
      <ResultCard label="Bytes del texto en UTF-8" value={total((r) => r.utf8)} detail={`${rows.length} carácter${rows.length === 1 ? "" : "es"}: ${total((r) => r.utf16le)} bytes en UTF-16 y ${rows.filter((r) => r.iso != null).length} caben en ISO 8859-1.`} />
      <DataTable
        caption="Un carácter por fila: ASCII usa 7 bits, ISO 8859-1 un byte completo (los 128 primeros coinciden con ASCII) y Unicode se codifica en UTF-8 (1 a 4 bytes) o UTF-16 (2 o 4 bytes)"
        columns={["Carácter", "Unicode", "ASCII", "ISO 8859-1", "UTF-8", "UTF-16 LE", "UTF-16 BE"]}
        rows={rows.map((row, i) => ({
          key: i,
          cells: [
            row.kind === "control" ? (row.name ?? "control") : row.character,
            unicodeLabel(row.code),
            row.ascii == null ? "—" : `${hexByte(row.ascii)}h`,
            row.iso == null ? "—" : `${hexByte(row.iso)}h`,
            <span key="8" className="font-mono">{bytes(row.utf8)}</span>,
            <span key="l" className="font-mono">{bytes(row.utf16le)}</span>,
            <span key="b" className="font-mono">{bytes(row.utf16be)}</span>,
          ],
        }))}
      />
      {first && first.code >= 128 && (
        <Steps title={`Cómo se obtiene el UTF-8 de ${unicodeLabel(first.code)}`}>
          <p>
            El punto de código en binario es <code>{first.code.toString(2)}</code>. UTF-8 lo reparte en una plantilla según su tamaño: <code>110xxxxx 10xxxxxx</code> (2 bytes, hasta U+07FF), <code>1110xxxx 10xxxxxx 10xxxxxx</code> (3 bytes, hasta U+FFFF) o{" "}
            <code>11110xxx 10xxxxxx 10xxxxxx 10xxxxxx</code> (4 bytes).
          </p>
          <p>
            Resultado: {first.utf8.map((byte) => bin(byte, 8)).join(" ")} → <code>{bytes(first.utf8)}</code>.
          </p>
        </Steps>
      )}
      {first?.letterCase && (
        <StatGrid>
          <Stat label={`${first.character} es una ${first.letterCase}`} value={first.letterCase === "mayúscula" ? "bit 5 a 0" : "bit 5 a 1"} />
          <Stat label="Su pareja en el otro caso" value={String.fromCharCode((first.ascii as number) ^ 32)} />
        </StatGrid>
      )}
    </>
  )
}
