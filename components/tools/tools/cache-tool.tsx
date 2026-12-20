"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { cacheLayout, simulateCache, type CacheConfig } from "@/lib/tools/digital/cache"
import { averageTime, simulateCacheWrite, type CacheOp, type WritePolicy } from "@/lib/tools/digital/cache-write"
import { formatNumber, formatPercent } from "@/lib/tools/format"
import { parseIntegerIn, parsePositive } from "@/lib/tools/stats/inputs"

const POLICIES = [
  { value: "lru", label: "LRU (menos usado recientemente)" },
  { value: "fifo", label: "FIFO (el primero que entró)" },
] as const

const WRITE_POLICIES = [
  { value: "back", label: "Escritura diferida (write-back)" },
  { value: "through", label: "Escritura directa (write-through)" },
] as const
const ALLOCATE = [
  { value: "1", label: "Con asignación en el fallo de escritura" },
  { value: "0", label: "Sin asignación (la escritura va a memoria)" },
] as const

const DEFAULTS = { bits: "16", cache: "64", bloque: "16", vias: "1", pol: "lru", dir: "0x0000 0x0004 0x0010 0x0040 0x0000 0x0044 0x0080 0x0014", esc: "back", asig: "1", tc: "", tm: "" }
const MAX_ADDRESSES = 500

// Una dirección suelta es una lectura; con `E:` delante («E:0x4D»), una escritura.
function parseAddresses(text: string, bits: number): { values: number[]; ops: CacheOp[]; error: string | null } {
  const tokens = text.split(/[\s,;]+/).filter(Boolean)
  const values: number[] = []
  const ops: CacheOp[] = []
  for (const raw of tokens) {
    const write = /^[EW]:/i.test(raw)
    const token = raw.replace(/^[LREW]:/i, "")
    const value = /^(0x[0-9a-f]+|0b[01]+|\d+)$/i.test(token) ? Number(token) : NaN
    if (!Number.isInteger(value)) return { values, ops, error: `No entiendo «${raw.slice(0, 20)}»: usa decimal o 0x para hexadecimal, con E: delante si escribe.` }
    if (value >= 2 ** bits) return { values, ops, error: `${raw.slice(0, 20)} no cabe en ${bits} bits.` }
    values.push(value)
    ops.push({ address: value, write })
  }
  if (values.length === 0) return { values, ops, error: "Escribe al menos una dirección." }
  if (values.length > MAX_ADDRESSES) return { values, ops, error: `Como mucho ${MAX_ADDRESSES} direcciones.` }
  return { values, ops, error: null }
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
  const tc = values.tc.trim() ? parsePositive(values.tc.replace(",", "."), "El tiempo de la caché") : null
  const tm = values.tm.trim() ? parsePositive(values.tm.replace(",", "."), "El tiempo de memoria") : null
  const times = { error: tc && !tc.ok ? tc.error : tm && !tm.ok ? tm.error : null, tc: tc?.ok ? tc.value : null, tm: tm?.ok ? tm.value : null }
  const hasWrites = addresses.ops.some((op) => op.write)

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
          <TextAreaField label="Direcciones que se piden" value={values.dir} onChange={(v) => setValue("dir", v)} error={addresses.error} hint="En orden; decimal o 0x…, separadas por espacios. Con E: delante (E:0x4D) es una escritura." rows={5} />
          {addresses.ops.some((op) => op.write) && (
            <>
              <SelectField label="Política de escritura" value={values.esc === "through" ? "through" : "back"} onChange={(v) => setValue("esc", v)} options={WRITE_POLICIES} />
              <SelectField label="Fallo de escritura" value={values.asig === "0" ? "0" : "1"} onChange={(v) => setValue("asig", v)} options={ALLOCATE} />
            </>
          )}
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Tiempo de la caché" value={values.tc} onChange={(v) => setValue("tc", v)} error={times.error} hint="Opcional, para el tiempo medio." />
            <NumberField label="Tiempo de memoria" value={values.tm} onChange={(v) => setValue("tm", v)} />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {layout && !layout.ok && <ResultCard label="Configuración" value="No es válida" detail={layout.error} />}
      {config && layout?.ok && !addresses.error && !times.error ? (
        hasWrites ? <WriteResults config={config} ops={addresses.ops} policy={values.esc === "through" ? "through" : "back"} allocate={values.asig !== "0"} times={times} /> : <Results config={config} addresses={addresses.values} times={times} />
      ) : !layout || layout.ok ? <InvalidNotice /> : null}
    </ToolLayout>
  )
}

type Times = { tc: number | null; tm: number | null }

function Average({ accesses, memoryOps, times }: { accesses: number; memoryOps: number; times: Times }) {
  if (times.tc == null || times.tm == null) return null
  const t = averageTime(accesses, memoryOps, times.tc, times.tm)
  return <ResultCard peek={false} label="Tiempo medio por acceso" value={formatNumber(t.average, 6)} detail={`${accesses} accesos · ${memoryOps} operaciones con la memoria · tiempo total ${formatNumber(t.total, 6)}`} />
}

function Results({ config, addresses, times }: { config: CacheConfig; addresses: number[]; times: Times }) {
  const result = simulateCache(config, addresses)!
  const fields = [
    { name: "Etiqueta", width: result.tag, className: "border-rose-500 bg-rose-500/10" },
    { name: "Índice", width: result.index, className: "border-emerald-500 bg-emerald-500/10" },
    { name: "Desplazamiento", width: result.offset, className: "border-sky-500 bg-sky-500/10" },
  ]
  return (
    <>
      <ResultCard label="Tasa de aciertos" value={formatPercent(result.hits / addresses.length)} detail={`${result.hits} aciertos y ${result.misses} fallos en ${addresses.length} accesos`} />
      <Average accesses={addresses.length} memoryOps={result.misses} times={times} />
      <div className="flex gap-1 rounded-xl border p-3 text-center text-sm">
        {fields.map((field) => (
          <div key={field.name} className={`flex-1 rounded-md border px-2 py-2 ${field.className}`}>
            <p className="text-xs text-muted-foreground">{field.name}</p>
            <p className="font-semibold">{field.width} bits</p>
          </div>
        ))}
      </div>
      <StatGrid>
        <Stat label="Líneas" value={String(result.lines)} />
        <Stat label="Conjuntos" value={String(result.sets)} />
        <Stat label="Vías" value={String(config.ways)} />
      </StatGrid>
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

function WriteResults({ config, ops, policy, allocate, times }: { config: CacheConfig; ops: CacheOp[]; policy: WritePolicy; allocate: boolean; times: Times }) {
  const r = simulateCacheWrite(config, ops, { policy, allocate })!
  const memoryOps = r.blockReads + r.blockWrites + r.wordWrites
  const fields = [
    { name: "Etiqueta", width: r.tag, className: "border-rose-500 bg-rose-500/10" },
    { name: "Índice", width: r.index, className: "border-emerald-500 bg-emerald-500/10" },
    { name: "Desplazamiento", width: r.offset, className: "border-sky-500 bg-sky-500/10" },
  ]
  return (
    <>
      <ResultCard label="Tasa de aciertos" value={formatPercent(r.hits / ops.length)} detail={`${r.hits} aciertos y ${r.misses} fallos en ${ops.length} accesos (${ops.filter((o) => o.write).length} escrituras)`} />
      <Average accesses={ops.length} memoryOps={memoryOps} times={times} />
      <div className="flex gap-1 rounded-xl border p-3 text-center text-sm">
        {fields.map((field) => (
          <div key={field.name} className={`flex-1 rounded-md border px-2 py-2 ${field.className}`}>
            <p className="text-xs text-muted-foreground">{field.name}</p>
            <p className="font-semibold">{field.width} bits</p>
          </div>
        ))}
      </div>
      <StatGrid>
        <Stat label="Bloques leídos de memoria" value={r.blockReads} />
        <Stat label={policy === "back" ? "Bloques escritos (sucios)" : "Palabras escritas"} value={policy === "back" ? r.blockWrites : r.wordWrites} />
        {policy === "back" && <Stat label="Sucios al terminar" value={r.dirtyBlocks} />}
      </StatGrid>
      <DataTable
        caption="Accesos en orden: en color, los aciertos"
        columns={["Acceso", "Etiqueta", "Conjunto", "Despl.", "Resultado", ...(policy === "back" ? ["D"] : []), "Memoria"]}
        rows={r.accesses.map((a) => ({
          key: a.index,
          highlighted: a.hit,
          cells: [
            `${a.write ? "E" : "L"} ${hex(a.address)}`,
            hex(a.tag),
            a.set,
            a.offset,
            a.hit ? "Acierto" : a.evicted == null ? "Fallo" : `Fallo (sale ${hex(a.evicted.tag)}${a.evicted.dirty ? ", sucio" : ""})`,
            ...(policy === "back" ? [a.dirtyAfter == null ? "—" : a.dirtyAfter ? "1" : "0"] : []),
            a.memory,
          ],
        }))}
      />
      {r.sets <= 64 && config.ways <= 8 && (
        <DataTable
          caption={`Contenido final: etiqueta de cada vía${policy === "back" ? " (D = sucia)" : ""}`}
          columns={["Conjunto", ...Array.from({ length: config.ways }, (_, i) => `Vía ${i}`)]}
          rows={r.contents.map((ways, set) => ({ key: set, cells: [set, ...ways.map((l) => (l == null ? "—" : `${hex(l.tag)}${policy === "back" && l.dirty ? " D" : ""}`))] }))}
        />
      )}
    </>
  )
}
