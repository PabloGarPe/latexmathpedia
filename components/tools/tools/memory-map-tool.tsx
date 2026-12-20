"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { buildMap, hexAddress, locate, MAX_ADDRESS_BITS, parseChips, parseHexAddress } from "@/lib/tools/digital/memory-map"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const DEFAULTS = { bits: "16", chips: "ROM 4Ki 0\nRAM 8Ki 4000\nTeclado 2 F000\nPantalla 128 F100", dir: "F105" }
const KI = 1024

const trim = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, "").replace(".", ","))
const sizeText = (size: number) => (size >= 2 ** 30 ? `${trim(size / 2 ** 30)} Gi` : size >= 2 ** 20 ? `${trim(size / 2 ** 20)} Mi` : size >= KI ? `${trim(size / KI)} Ki` : `${size}`)

export function MemoryMapTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const bits = parseIntegerIn(values.bits, "Las líneas de dirección", 1, MAX_ADDRESS_BITS)
  const chips = parseChips(values.chips)
  const address = values.dir.trim() === "" ? null : parseHexAddress(values.dir.trim())
  const map = bits.ok && chips.ok ? buildMap(bits.value, chips.chips) : null
  return (
    <ToolLayout
      inputs={
        <>
          <NumberField label="Líneas de dirección" value={values.bits} onChange={(v) => setValue("bits", v)} error={bits.ok ? null : bits.error} />
          <TextAreaField
            label="Dispositivos (uno por línea)"
            value={values.chips}
            onChange={(v) => setValue("chips", v)}
            rows={6}
            error={chips.ok ? (map && !map.ok ? map.error : null) : chips.error}
            hint="nombre tamaño [dirección inicial en hex]. Tamaños: 128, 4Ki, 1Mi. Sin dirección, se coloca solo."
          />
          <TextField label="Comprobar una dirección (hex)" value={values.dir} onChange={(v) => setValue("dir", v)} error={values.dir.trim() !== "" && address == null ? "Una dirección en hexadecimal." : null} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {!bits.ok || !chips.ok || !map || !map.ok ? <InvalidNotice /> : <Result map={map} address={address} bits={bits.value} />}
    </ToolLayout>
  )
}

function Result({ map, address, bits }: { map: Extract<ReturnType<typeof buildMap>, { ok: true }>; address: number | null; bits: number }) {
  const hx = (value: number) => `${hexAddress(value, bits)}h`
  const hits = address == null ? [] : locate(map.chips, address)
  const total = map.chips.reduce((sum, chip) => sum + chip.size, 0)
  const sorted = [...map.chips].sort((a, b) => a.base - b.base)
  return (
    <>
      <ResultCard
        label="Espacio de direcciones"
        value={`${sizeText(map.space)} posiciones`}
        detail={`${bits} líneas (a${bits - 1} … a0). Ocupado: ${sizeText(total)} (${((total / map.space) * 100).toFixed(total / map.space < 0.1 ? 2 : 1).replace(".", ",")} %).`}
      />
      <MapBar map={map} chips={sorted} />
      <DataTable
        caption="Un dispositivo se activa cuando las líneas altas valen su patrón de selección; las bajas se conectan a sus entradas de dirección"
        columns={["Dispositivo", "Tamaño", "Desde", "Hasta", "Líneas propias", "Selección (líneas altas)"]}
        rows={sorted.map((chip) => ({
          key: chip.name,
          cells: [chip.name, sizeText(chip.size), hx(chip.base), hx(chip.end), chip.lines === 0 ? "—" : `a${chip.lines - 1} … a0`, chip.select === "" ? "siempre" : <code key="s">{chip.select}</code>],
        }))}
      />
      <div className="rounded-lg border bg-card p-3 text-sm">
        <div className="mb-1.5 text-xs text-muted-foreground">Función de activación de cada chip select</div>
        <ul className="space-y-1">
          {sorted.map((chip) => (
            <li key={chip.name} className="flex flex-wrap gap-x-2">
              <span className="font-medium">{chip.name}</span>
              <code className="font-mono text-xs break-words">{chip.activation || "siempre activo"}</code>
            </li>
          ))}
        </ul>
      </div>
      {map.overlaps.length > 0 && (
        <InvalidNotice>
          Solapes: {map.overlaps.map((o) => `${o.a} y ${o.b} comparten ${hx(o.from)} – ${hx(o.to)}`).join("; ")}. Con dos dispositivos activos a la vez habría un conflicto en el bus de datos.
        </InvalidNotice>
      )}
      {address != null && (
        <StatGrid>
          <Stat label={`Dirección ${hx(address)}`} value={address >= map.space ? "fuera del espacio" : hits.length === 0 ? "sin dispositivo (hueco)" : hits.map((h) => `${h.chip.name}, posición ${h.offset}`).join(" y ")} />
        </StatGrid>
      )}
      {map.holes.length > 0 && (
        <DataTable caption="Huecos: direcciones sin ningún dispositivo" columns={["Desde", "Hasta", "Posiciones"]} rows={map.holes.map((h) => ({ key: h.from, cells: [hx(h.from), hx(h.to), sizeText(h.to - h.from + 1)] }))} />
      )}
    </>
  )
}

const FILLS = ["bg-sky-300 dark:bg-sky-700", "bg-amber-300 dark:bg-amber-700", "bg-emerald-300 dark:bg-emerald-700", "bg-rose-300 dark:bg-rose-700", "bg-violet-300 dark:bg-violet-700", "bg-cyan-300 dark:bg-cyan-700"]

// Franja del espacio entero con cada dispositivo en su sitio (mínimo 0,6 % de ancho para que no desaparezcan).
function MapBar({ map, chips }: { map: { space: number }; chips: { name: string; base: number; size: number }[] }) {
  return (
    <figure className="rounded-xl border bg-card p-4">
      <div role="img" aria-label="Mapa de memoria" className="relative h-10 overflow-hidden rounded bg-muted">
        {chips.map((chip, i) => (
          <div
            key={chip.name}
            title={chip.name}
            className={`absolute inset-y-0 min-w-1 border-x border-background text-[10px] leading-10 ${FILLS[i % FILLS.length]}`}
            style={{ left: `${(chip.base / map.space) * 100}%`, width: `${Math.max((chip.size / map.space) * 100, 0.6)}%` }}
          />
        ))}
      </div>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {chips.map((chip, i) => (
          <span key={chip.name} className="inline-flex items-center gap-1.5">
            <span className={`inline-block size-2.5 rounded-sm ${FILLS[i % FILLS.length]}`} aria-hidden="true" />
            {chip.name}
          </span>
        ))}
      </figcaption>
    </figure>
  )
}
