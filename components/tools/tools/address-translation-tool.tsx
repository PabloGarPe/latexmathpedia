"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { isPowerOfTwo, parsePageTable, translate } from "@/lib/tools/os/paging"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { bits: "16", size: "1024", tabla: "0 5\n1 -\n2 9\n3 2", dir: "0 1500 2100 3500 4095" }
const MAX_ADDRESSES = 100

const binary = (value: number, width: number) => value.toString(2).padStart(width, "0")

export function AddressTranslationTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const bits = parseIntegerIn(values.bits, "Los bits de la dirección lógica", 1, 32)
  const size = parseIntegerIn(values.size, "El tamaño de página", 1, 2 ** 24)
  const sizeError = size.ok && !isPowerOfTwo(size.value) ? "El tamaño de página debe ser una potencia de 2 (512, 1024, 4096…)." : size.ok ? null : size.error
  const offsetBits = size.ok && isPowerOfTwo(size.value) ? Math.log2(size.value) : null
  const space = bits.ok ? 2 ** bits.value : null
  const pages = space != null && size.ok && space >= size.value ? space / size.value : null
  const spaceError = bits.ok && size.ok && pages == null ? "La página no cabe en el espacio de direcciones." : null
  const table = pages != null ? parsePageTable(values.tabla, pages) : null

  const tokens = values.dir.split(/[\s,;]+/).filter(Boolean)
  let addressError: string | null = tokens.length === 0 ? "Escribe al menos una dirección." : tokens.length > MAX_ADDRESSES ? `Como mucho ${MAX_ADDRESSES} direcciones.` : null
  const addresses: number[] = []
  if (!addressError)
    for (const token of tokens) {
      const value = /^(0x[0-9a-f]+|0b[01]+|\d+)$/i.test(token) ? Number(token) : NaN
      if (!Number.isSafeInteger(value)) {
        addressError = `No entiendo «${token.slice(0, 20)}»: usa decimal, 0x… o 0b….`
        break
      }
      if (space != null && value >= space) {
        addressError = `${token.slice(0, 20)} no cabe en ${bits.ok ? bits.value : "?"} bits (máximo ${space - 1}).`
        break
      }
      addresses.push(value)
    }
  const ready = bits.ok && size.ok && !sizeError && !spaceError && table?.ok && !addressError && pages != null && offsetBits != null
  const rows = ready ? addresses.map((address) => translate(address, size.value, table.value)) : []
  const pageBits = bits.ok && offsetBits != null ? bits.value - offsetBits : 0

  return (
    <ToolLayout
      inputs={
        <>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Bits de dirección lógica" value={values.bits} onChange={(v) => setValue("bits", v)} error={bits.ok ? spaceError : bits.error} />
            <NumberField label="Tamaño de página (bytes)" value={values.size} onChange={(v) => setValue("size", v)} error={sizeError} />
          </div>
          <TextAreaField label="Tabla de páginas" value={values.tabla} onChange={(v) => setValue("tabla", v)} error={table && !table.ok ? table.error : null} hint="«página marco» en cada línea; «página -» (o sin línea) si no está en memoria." rows={6} />
          <TextAreaField label="Direcciones lógicas" value={values.dir} onChange={(v) => setValue("dir", v)} error={addressError} hint="Decimal, 0x… o 0b…, separadas por espacios." rows={3} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {ready ? (
        <>
          <ResultCard label="Formato de la dirección lógica" value={`${pageBits} + ${offsetBits} bits`} detail={`${pageBits} bits de página (${pages} páginas) y ${offsetBits} de desplazamiento`} />
          <StatGrid>
            <Stat label="Páginas" value={String(pages)} />
            <Stat label="Espacio lógico" value={`${space} B`} />
            <Stat label="En memoria" value={`${[...table.value.values()].filter((f) => f != null).length} de ${pages}`} />
          </StatGrid>
          <DataTable
            caption="Cada dirección: página = dirección ÷ tamaño; desplazamiento = resto; física = marco × tamaño + desplazamiento"
            columns={["Lógica", "En binario", "Página", "Despl.", "Marco", "Física"]}
            rows={rows.map((row, i) => ({
              key: i,
              highlighted: row.status === "fault",
              cells: [
                row.logical,
                `${binary(row.page, pageBits)} ${binary(row.offset, offsetBits)}`,
                row.page,
                row.offset,
                row.frame ?? "—",
                row.physical ?? "Fallo de página",
              ],
            }))}
          />
        </>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}
