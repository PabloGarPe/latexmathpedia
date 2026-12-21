"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { Steps } from "@/components/tools/steps"
import { effectiveAccessTime, nestedReferences, simulateVMem, validate, viptWithoutAliases, type Access, type VMemConfig } from "@/lib/tools/digital/vmem"
import { formatNumber, formatPercent } from "@/lib/tools/format"
import { parseNumber } from "@/lib/tools/parse-number"
import { parseIntegerIn, parseNonNegative, parsePositive } from "@/lib/tools/stats/inputs"

const POLICIES = [
  { value: "lru", label: "LRU (menos usada recientemente)" },
  { value: "fifo", label: "FIFO (la primera que entró)" },
] as const

const DEFAULTS = {
  vb: "32", pb: "20", page: "4096", tlb: "2", pol: "lru",
  acc: "0x800015AB E:0x00001010 0x800015AC 0x00002000 0x00001FFF 0x00003004",
  tab: "0x80001=2",
  tt: "1", tm: "100", lv: "1", cb: "", cw: "",
}
const MAX_ACCESSES = 300

const hex = (value: number, digits = 1) => value.toString(16).toUpperCase().padStart(digits, "0")

function parseAccesses(text: string, bits: number): { list: Access[]; error: string | null } {
  const list: Access[] = []
  for (const token of text.split(/[\s,;]+/).filter(Boolean)) {
    const m = /^(?:([EWLR]):)?(0x[0-9a-f]+|\d+)$/i.exec(token)
    if (!m) return { list, error: `No entiendo «${token.slice(0, 20)}»: usa 0x… o decimal, con E: delante si es una escritura.` }
    const address = Number(m[2])
    if (!Number.isSafeInteger(address) || address >= 2 ** bits) return { list, error: `${token.slice(0, 20)} no cabe en ${bits} bits.` }
    list.push({ address, write: !!m[1] && /[EW]/i.test(m[1]) })
  }
  if (list.length === 0) return { list, error: "Escribe al menos una dirección." }
  if (list.length > MAX_ACCESSES) return { list, error: `Como mucho ${MAX_ACCESSES} accesos.` }
  return { list, error: null }
}

function parseTable(text: string, pages: number, frames: number): { map: Map<number, number>; error: string | null } {
  const map = new Map<number, number>()
  for (const token of text.split(/[\s,;]+/).filter(Boolean)) {
    const m = /^(0x[0-9a-f]+|\d+)=(0x[0-9a-f]+|\d+)$/i.exec(token)
    if (!m) return { map, error: `No entiendo «${token.slice(0, 20)}»: escribe página=marco (por ejemplo 0x80001=2).` }
    const page = Number(m[1])
    const frame = Number(m[2])
    if (page >= pages) return { map, error: `La página ${m[1]} no existe: hay ${pages}.` }
    if (frame >= frames) return { map, error: `El marco ${m[2]} no existe: hay ${frames}.` }
    if ([...map.values()].includes(frame)) return { map, error: `El marco ${m[2]} se usa dos veces.` }
    map.set(page, frame)
  }
  return { map, error: null }
}

export function VMemTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const vb = parseIntegerIn(values.vb, "Los bits virtuales", 4, 48)
  const pb = parseIntegerIn(values.pb, "Los bits físicos", 4, 48)
  const page = parseIntegerIn(values.page, "El tamaño de página", 2, 2 ** 30)
  const tlb = parseIntegerIn(values.tlb, "Las entradas de la TLB", 0, 64)
  const policy = values.pol === "fifo" ? "fifo" : "lru"
  const config: VMemConfig | null = vb.ok && pb.ok && page.ok && tlb.ok ? { virtualBits: vb.value, physicalBits: pb.value, pageBytes: page.value, tlbEntries: tlb.value, policy } : null
  const configError = config ? validate(config) : null
  const accesses = parseAccesses(values.acc, vb.ok ? vb.value : 48)
  const frames = config && !configError ? 2 ** (config.physicalBits - Math.log2(config.pageBytes)) : 1
  const pages = config && !configError ? 2 ** (config.virtualBits - Math.log2(config.pageBytes)) : 1
  const table = parseTable(values.tab, pages, frames)

  return (
    <ToolLayout
      inputs={
        <>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Bits de dirección virtual" value={values.vb} onChange={(v) => setValue("vb", v)} error={vb.ok ? null : vb.error} />
            <NumberField label="Bits de dirección física" value={values.pb} onChange={(v) => setValue("pb", v)} error={pb.ok ? null : pb.error} />
            <NumberField label="Página (bytes)" value={values.page} onChange={(v) => setValue("page", v)} error={page.ok ? null : page.error ?? configError} />
            <NumberField label="Entradas de la TLB" value={values.tlb} onChange={(v) => setValue("tlb", v)} error={tlb.ok ? null : tlb.error} />
          </div>
          {configError && <p className="text-xs text-destructive">{configError}</p>}
          <SelectField label="Reemplazo (páginas y TLB)" value={policy} onChange={(v) => setValue("pol", v)} options={POLICIES} />
          <TextAreaField label="Direcciones virtuales" value={values.acc} onChange={(v) => setValue("acc", v)} error={accesses.error} hint="En orden; E: delante si escribe (E:0x1010)." rows={4} />
          <TextField label="Páginas ya en memoria (página=marco)" value={values.tab} onChange={(v) => setValue("tab", v)} error={table.error} hint="Opcional. Las demás se cargan por demanda en el primer marco libre." />
          <p className="text-xs font-medium text-muted-foreground">Tiempos (opcional)</p>
          <div className="grid grid-cols-3 gap-3">
            <NumberField label="TLB" value={values.tt} onChange={(v) => setValue("tt", v)} />
            <NumberField label="Memoria" value={values.tm} onChange={(v) => setValue("tm", v)} />
            <NumberField label="Niveles" value={values.lv} onChange={(v) => setValue("lv", v)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <NumberField label="Caché V/P: tamaño (bytes)" value={values.cb} onChange={(v) => setValue("cb", v)} hint="Para la condición de sinónimos." />
            <NumberField label="Caché V/P: vías" value={values.cw} onChange={(v) => setValue("cw", v)} />
          </div>
          <ToolActions onReset={reset} />
        </>
      }
    >
      {config && !configError && !accesses.error && !table.error ? <Results config={config} accesses={accesses.list} table={table.map} values={values} /> : <InvalidNotice />}
    </ToolLayout>
  )
}

function Results({ config, accesses, table, values }: { config: VMemConfig; accesses: Access[]; table: Map<number, number>; values: typeof DEFAULTS }) {
  const r = simulateVMem(config, accesses, table)
  const first = r.steps[0]
  const digitsPage = Math.ceil(r.pageBits / 4)
  const digitsFrame = Math.ceil(r.frameBits / 4)
  const digitsPhys = Math.ceil(config.physicalBits / 4)
  const digitsVirt = Math.ceil(config.virtualBits / 4)
  const tt = parseNonNegative(values.tt.replace(",", "."), "El tiempo de la TLB")
  const tm = parsePositive(values.tm.replace(",", "."), "El tiempo de memoria")
  const lv = parseIntegerIn(values.lv, "Los niveles", 1, 6)
  const hitRate = r.steps.length ? r.tlbHits / r.steps.length : 0
  const eat = tt.ok && tm.ok && lv.ok ? effectiveAccessTime(hitRate, tt.value, tm.value, lv.value) : null
  const cacheBytes = values.cb.trim() ? parseNumber(values.cb) : null
  const ways = values.cw.trim() ? parseNumber(values.cw) : null
  const vipt = cacheBytes && ways ? viptWithoutAliases(config.pageBytes, cacheBytes, ways) : null
  return (
    <>
      <ResultCard
        label={`Dirección física de ${first ? `0x${hex(first.address, digitsVirt)}` : "—"}`}
        value={first ? `0x${hex(first.physical, digitsPhys)}` : "—"}
        detail={first ? `Página 0x${hex(first.page, digitsPage)} → marco 0x${hex(first.frame, digitsFrame)}, desplazamiento 0x${hex(first.offset)} (${r.offsetBits} bits)${first.pageTable === "fallo de página" ? " · fallo de página" : ""}` : ""}
      />
      <div className="flex gap-1 rounded-xl border p-3 text-center text-sm">
        {[
          { name: "Nº de página virtual", bits: r.pageBits, className: "border-sky-500 bg-sky-500/10" },
          { name: "Desplazamiento", bits: r.offsetBits, className: "border-emerald-500 bg-emerald-500/10" },
        ].map((f) => (
          <div key={f.name} className={`flex-1 rounded-md border px-2 py-2 ${f.className}`}>
            <p className="text-xs text-muted-foreground">{f.name}</p>
            <p className="font-semibold">{f.bits} bits</p>
          </div>
        ))}
      </div>
      <StatGrid>
        <Stat label="Páginas virtuales" value={r.pages.toLocaleString("es-ES")} />
        <Stat label="Marcos físicos" value={r.frames.toLocaleString("es-ES")} />
        <Stat label="Aciertos de TLB" value={`${r.tlbHits} de ${r.steps.length} (${formatPercent(hitRate, 4)})`} />
        <Stat label="Fallos de página" value={r.faults} />
        <Stat label="Escrituras a disco" value={r.writeBacks} />
        {eat != null && <Stat label="Tiempo efectivo" value={formatNumber(eat, 6)} />}
      </StatGrid>
      <DataTable
        caption="Traducción de cada acceso (en color, los aciertos de TLB)"
        columns={["Acceso", "Página", "Despl.", "TLB", "Tabla de páginas", "Marco", "Dirección física", "Expulsa"]}
        rows={r.steps.map((s) => ({
          key: s.index,
          highlighted: s.tlb === "acierto",
          cells: [`${s.write ? "E" : "L"} 0x${hex(s.address, digitsVirt)}`, `0x${hex(s.page, digitsPage)}`, `0x${hex(s.offset)}`, s.tlb, s.pageTable, `0x${hex(s.frame, digitsFrame)}`, `0x${hex(s.physical, digitsPhys)}`, s.evicted ? `0x${hex(s.evicted.page, digitsPage)}${s.evicted.dirty ? " (sucia: va a disco)" : ""}` : "—"],
        }))}
      />
      {r.steps.length > 0 && (
        <DataTable
          caption="Páginas en memoria al terminar (D = modificada)"
          columns={["Marco", "Página", "D"]}
          rows={r.steps[r.steps.length - 1].residentAfter.map((p) => ({ key: p.frame, cells: [`0x${hex(p.frame, digitsFrame)}`, `0x${hex(p.page, digitsPage)}`, p.dirty ? "1" : "0"] }))}
        />
      )}
      {eat != null && (
        <Steps title="Ver el tiempo efectivo de acceso">
          <p className="text-sm">
            Con TLB: acierto = {formatNumber(tt.ok ? tt.value : 0, 6)} + {formatNumber(tm.ok ? tm.value : 0, 6)}; fallo = {formatNumber(tt.ok ? tt.value : 0, 6)} + {lv.ok ? lv.value : 0}·{formatNumber(tm.ok ? tm.value : 0, 6)} + {formatNumber(tm.ok ? tm.value : 0, 6)} (recorrer las tablas y acceder al dato). Con la tasa medida de aciertos {formatPercent(hitRate, 4)} sale {formatNumber(eat, 6)}. En una máquina virtual con tablas anidadas de {lv.ok ? lv.value : 1} niveles en cada capa, un fallo de TLB cuesta {nestedReferences(lv.ok ? lv.value : 1, lv.ok ? lv.value : 1)} referencias a memoria.
          </p>
        </Steps>
      )}
      {vipt && (
        <ResultCard
          peek={false}
          label="Caché virtual con etiqueta física: ¿evita los sinónimos?"
          value={vipt.ok ? "Sí" : "No"}
          detail={`Tamaño de página (${config.pageBytes} B) ${vipt.ok ? "≥" : "<"} tamaño de una vía (${vipt.perWay} B). Hacen falta al menos ${vipt.minWays} vías con esa caché.`}
        />
      )}
    </>
  )
}
