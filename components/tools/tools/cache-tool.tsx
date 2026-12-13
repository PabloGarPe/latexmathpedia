"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { cacheLayout, simulateCache, type CacheConfig } from "@/lib/tools/digital/cache"
import { formatPercent } from "@/lib/tools/format"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"

const POLICIES = [
  { value: "lru", label: "LRU (menos usado recientemente)" },
  { value: "fifo", label: "FIFO (el primero que entró)" },
] as const

const DEFAULTS = { bits: "16", cache: "64", bloque: "16", vias: "1", pol: "lru", dir: "0x0000 0x0004 0x0010 0x0040 0x0000 0x0044 0x0080 0x0014" }
const MAX_ADDRESSES = 500

function parseAddresses(text: string, bits: number): { values: number[]; error: string | null } {
  const tokens = text.split(/[\s,;]+/).filter(Boolean)
  const values: number[] = []
  for (const token of tokens) {
    const value = /^(0x[0-9a-f]+|0b[01]+|\d+)$/i.test(token) ? Number(token) : NaN
    if (!Number.isInteger(value)) return { values, error: `No entiendo «${token.slice(0, 20)}»: usa decimal o 0x para hexadecimal.` }
    if (value >= 2 ** bits) return { values, error: `${token.slice(0, 20)} no cabe en ${bits} bits.` }
    values.push(value)
  }
  if (values.length === 0) return { values, error: "Escribe al menos una dirección." }
  if (values.length > MAX_ADDRESSES) return { values, error: `Como mucho ${MAX_ADDRESSES} direcciones.` }
  return { values, error: null }
}

const hex = (value: number) => `0x${value.toString(16).toUpperCase()}`

export function CacheTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const bits = parseIntegerIn(values.bits, "Los bits de dirección", 1, 48)
  const size = parseIntegerIn(values.cache, "El tamaño de la caché", 1, 2 ** 24)
  const block = parseIntegerIn(values.bloque, "El tamaño de bloque", 1, 2 ** 16)
  const ways = parseIntegerIn(values.vias, "El número de vías", 1, 4096)
  const policy = values.pol === "fifo" ? "fifo" : "lru"
  const addresses = parseAddresses(values.dir, bits.ok ? bits.value : 48)

  const config: CacheConfig | null = bits.ok && size.ok && block.ok && ways.ok ? { addressBits: bits.value, cacheBytes: size.value, blockBytes: block.value, ways: ways.value, policy } : null
  const layout = config ? cacheLayout(config) : null

  return (
    <ToolLayout
      inputs={
        <>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Bits de dirección" value={values.bits} onChange={(v) => setValue("bits", v)} error={bits.ok ? null : bits.error} />
            <NumberField label="Caché (bytes)" value={values.cache} onChange={(v) => setValue("cache", v)} error={size.ok ? null : size.error} />
            <NumberField label="Bloque (bytes)" value={values.bloque} onChange={(v) => setValue("bloque", v)} error={block.ok ? null : block.error} />
            <NumberField label="Vías" value={values.vias} onChange={(v) => setValue("vias", v)} error={ways.ok ? null : ways.error} />
          </div>
          <p className="text-xs text-muted-foreground">1 vía es correspondencia directa; tantas vías como líneas, totalmente asociativa.</p>
          <SelectField label="Reemplazo" value={policy} onChange={(v) => setValue("pol", v)} options={POLICIES} />
          <TextAreaField label="Direcciones que se piden" value={values.dir} onChange={(v) => setValue("dir", v)} error={addresses.error} hint="En orden; decimal o 0x…, separadas por espacios." rows={5} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {layout && !layout.ok && <ResultCard label="Configuración" value="No es válida" detail={layout.error} />}
      {config && layout?.ok && !addresses.error ? <Results config={config} addresses={addresses.values} /> : !layout || layout.ok ? <InvalidNotice /> : null}
    </ToolLayout>
  )
}

function Results({ config, addresses }: { config: CacheConfig; addresses: number[] }) {
  const result = simulateCache(config, addresses)!
  const fields = [
    { name: "Etiqueta", width: result.tag, className: "border-rose-500 bg-rose-500/10" },
    { name: "Índice", width: result.index, className: "border-emerald-500 bg-emerald-500/10" },
    { name: "Desplazamiento", width: result.offset, className: "border-sky-500 bg-sky-500/10" },
  ]
  return (
    <>
      <ResultCard label="Tasa de aciertos" value={formatPercent(result.hits / addresses.length)} detail={`${result.hits} aciertos y ${result.misses} fallos en ${addresses.length} accesos`} />
      <div className="flex gap-1 rounded-xl border p-3 text-center text-sm">
        {fields.map((field) => (
          <div key={field.name} className={`flex-1 rounded-md border px-2 py-2 ${field.className}`}>
            <p className="text-xs text-muted-foreground">{field.name}</p>
            <p className="font-semibold">{field.width} bits</p>
          </div>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Líneas" value={String(result.lines)} />
        <Stat label="Conjuntos" value={String(result.sets)} />
        <Stat label="Vías" value={String(config.ways)} />
      </div>
      <DataTable
        caption="Accesos en orden: en color, los aciertos"
        columns={["Dirección", "Bloque", "Etiqueta", "Conjunto", "Despl.", "Resultado"]}
        rows={result.accesses.map((access, i) => ({
          key: i,
          highlighted: access.hit,
          cells: [
            hex(access.address),
            access.block,
            hex(access.tag),
            access.set,
            access.offset,
            access.hit ? "Acierto" : access.evicted == null ? "Fallo" : `Fallo (sale ${hex(access.evicted)})`,
          ],
        }))}
      />
      {result.sets <= 64 && config.ways <= 8 && (
        <DataTable
          caption="Contenido final de la caché: la etiqueta que guarda cada vía"
          columns={["Conjunto", ...Array.from({ length: config.ways }, (_, i) => `Vía ${i}`)]}
          rows={result.contents.map((ways, set) => ({ key: set, cells: [set, ...ways.map((tag) => (tag == null ? "—" : hex(tag)))] }))}
        />
      )}
    </>
  )
}
