"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { compareMethods, formatBytes, inodeMaxBytes, inodeZones, pointersPerBlock, type FsParams } from "@/lib/tools/os/filesystem"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { b: "1024", p: "4", d: "12", n: "1000000", f: "300000", o: "200000" }

const group = (n: number) => n.toLocaleString("es-ES")

export function FilesystemTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const block = parseIntegerIn(values.b, "El tamaño de bloque", 16, 2 ** 24)
  const pointer = parseIntegerIn(values.p, "El tamaño del puntero", 1, 16)
  const direct = parseIntegerIn(values.d, "Los punteros directos", 0, 1000)
  const disk = parseIntegerIn(values.n, "Los bloques del disco", 1, 2 ** 40)
  const file = parseIntegerIn(values.f, "El tamaño del fichero", 1, 2 ** 50)
  const offset = parseIntegerIn(values.o, "El byte a leer", 0, 2 ** 50)
  const tooSmall = block.ok && pointer.ok && pointer.value > block.value / 2 ? "El puntero no puede ocupar más de la mitad del bloque." : null
  const params: FsParams | null = block.ok && pointer.ok && direct.ok && disk.ok && !tooSmall ? { blockSize: block.value, pointerSize: pointer.value, direct: direct.value, diskBlocks: disk.value } : null
  const rows = params && file.ok && offset.ok ? compareMethods(params, file.value, offset.value) : null
  const indexed = rows?.find((r) => r.method === "indexed")

  return (
    <ToolLayout
      inputs={
        <>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Bloque (bytes)" value={values.b} onChange={(v) => setValue("b", v)} error={block.ok ? tooSmall : block.error} />
            <NumberField label="Puntero (bytes)" value={values.p} onChange={(v) => setValue("p", v)} error={pointer.ok ? null : pointer.error} />
            <NumberField label="Punteros directos" value={values.d} onChange={(v) => setValue("d", v)} error={direct.ok ? null : direct.error} />
            <NumberField label="Bloques del disco" value={values.n} onChange={(v) => setValue("n", v)} error={disk.ok ? null : disk.error} />
          </div>
          <NumberField label="Tamaño del fichero (bytes)" value={values.f} onChange={(v) => setValue("f", v)} error={file.ok ? null : file.error} />
          <NumberField label="Byte que se quiere leer" value={values.o} onChange={(v) => setValue("o", v)} error={offset.ok ? null : offset.error} hint="Desplazamiento dentro del fichero, empezando en 0." />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {params && rows && indexed ? (
        <>
          <ResultCard
            label="Tamaño máximo de un fichero con i-nodos"
            value={formatBytes(inodeMaxBytes(params).bytes)}
            detail={`${group(inodeMaxBytes(params).blocks)} bloques de datos · ${pointersPerBlock(params)} punteros por bloque de índice${inodeMaxBytes(params).limitedBy === "disk" ? " · limitado por el tamaño del disco" : inodeMaxBytes(params).limitedBy === "pointer-size" ? " · limitado por el tamaño del puntero" : ""}`}
          />
          <DataTable
            caption={`Un fichero de ${group(file.ok ? file.value : 0)} bytes y la lectura del byte ${group(offset.ok ? offset.value : 0)}`}
            columns={["Método", "Bloques de datos", "Bloques extra", "Accesos al leer", "Máximo"]}
            rows={rows.map((r) => ({
              key: r.method,
              cells: [r.label, r.dataBlocks == null ? "No cabe" : group(r.dataBlocks), r.extraBlocks == null ? "—" : group(r.extraBlocks), r.accesses == null ? "—" : r.accesses, formatBytes(r.maxBytes)],
            }))}
          />
          <ul className="space-y-1 rounded-xl border bg-card p-3 text-sm text-muted-foreground">
            {rows.map((r) => (
              <li key={r.method}>
                <span className="font-medium text-foreground">{r.label}:</span> {r.how}.
              </li>
            ))}
          </ul>
          <DataTable
            caption="Zonas del i-nodo: bloques de datos que alcanza cada tipo de puntero y accesos que cuesta leerlos"
            columns={["Zona", "Primer bloque", "Bloques", "Accesos"]}
            rows={inodeZones(params).map((zone) => ({ key: zone.name, cells: [zone.name, group(zone.first), group(zone.blocks), zone.accesses] }))}
          />
          <StatGrid>
            <Stat label="Bytes perdidos en el último bloque (indexada)" value={group(indexed.wasted)} />
            <Stat label="Datos por bloque (enlazada)" value={`${params.blockSize - params.pointerSize} B`} />
            <Stat label="FAT (en memoria)" value={formatBytes(params.diskBlocks * params.pointerSize)} />
          </StatGrid>
        </>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}
