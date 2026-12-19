"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { DataTable } from "@/components/tools/data-table"
import { NumberField, SelectField, TextAreaField, TextField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { Stepper } from "@/components/tools/stepper"
import { ToolFigure } from "@/components/tools/tool-figure"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatPercent } from "@/lib/tools/format"
import { FITS, memoryStats, parseLayout, parseOps, simulateAllocation, type Block, type Fit } from "@/lib/tools/os/contiguous"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"
import { cn } from "@/lib/utils"

const DEFAULTS = {
  fit: "first",
  mem: "100 x10 500 x10 200 x10 300 x10 600",
  unit: "1",
  ops: "A 212\nB 417\nC 112\nD 426",
  paso: "",
}

export function ContiguousTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const fit = (FITS.some((f) => f.value === values.fit) ? values.fit : "first") as Fit
  const layout = parseLayout(values.mem)
  const ops = parseOps(values.ops)
  const unit = parseIntegerIn(values.unit, "La unidad de asignación", 1, 1_000_000)
  const events = layout.ok && ops.ok && unit.ok ? simulateAllocation(layout.value, ops.value, fit, unit.value) : null
  // Paso 0 = la memoria inicial; el paso k, el estado tras la operación k (por omisión, el final).
  const step = events ? (values.paso === "" ? events.length : Math.min(Math.max(Math.trunc(Number(values.paso)) || 0, 0), events.length)) : 0
  const current = events && step > 0 ? events[step - 1] : null
  const blocks = events && layout.ok ? (current ? current.blocks : layout.value) : null
  const stats = blocks ? memoryStats(blocks) : null
  const failed = events ? events.filter((e) => !e.ok).length : 0

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Algoritmo" value={fit} onChange={(v) => setValue("fit", v)} options={FITS} />
          <TextField label="Memoria inicial" value={values.mem} onChange={(v) => setValue("mem", v)} error={layout.ok ? null : layout.error} hint="Un número es un hueco y «x50» un bloque ocupado, en orden de direcciones." />
          <NumberField label="Unidad de asignación" value={values.unit} onChange={(v) => setValue("unit", v)} error={unit.ok ? null : unit.error} hint="Cada petición se redondea hacia arriba a un múltiplo; 1 = sin fragmentación interna." />
          <TextAreaField label="Operaciones" value={values.ops} onChange={(v) => setValue("ops", v)} error={ops.ok ? null : ops.error} hint="«nombre tamaño» reserva y «nombre -» libera, una por línea." rows={7} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {events && blocks && stats && ops.ok ? (
        <>
          <ResultCard
            label="Peticiones atendidas"
            value={`${events.filter((e) => e.op.kind === "alloc" && e.ok).length} de ${ops.value.filter((o) => o.kind === "alloc").length}`}
            detail={failed ? `${failed} ${failed === 1 ? "operación no se pudo hacer" : "operaciones no se pudieron hacer"}` : "Todas las operaciones se hicieron"}
          />
          <Stepper count={events.length + 1} index={step} onChange={(i) => setValue("paso", String(i))} label="Operación" />
          <p className={cn("text-sm", !current || current.ok ? "text-muted-foreground" : "font-medium text-destructive")}>
            {current ? (
              <>
                <span className="text-muted-foreground">
                  Operación {step} de {events.length} ({current.op.kind === "alloc" ? `reservar ${current.op.size} para ${current.op.name}` : `liberar ${current.op.name}`}):{" "}
                </span>
                {current.note}
              </>
            ) : (
              "Memoria inicial, antes de la primera operación."
            )}
          </p>
          <MemoryMap blocks={blocks} />
          <StatGrid>
            <Stat label="Libre" value={`${stats.free} de ${stats.total}`} />
            <Stat label="Hueco mayor" value={String(stats.largest)} />
            <Stat label="Fragmentación externa" value={stats.free ? `${stats.external} (${formatPercent(stats.external / stats.free)} de lo libre)` : "0"} />
            <Stat label="Fragmentación interna" value={String(stats.internal)} />
          </StatGrid>
          <DataTable
            caption="Bloques en este instante, por direcciones"
            columns={["Inicio", "Tamaño", "Fin", "Contenido", "Interna"]}
            rows={blocks.map((b, i) => ({
              key: i,
              highlighted: current != null && b.name === current.op.name && current.ok && current.op.kind === "alloc",
              cells: [b.start, b.size, b.start + b.size - 1, b.name ?? "hueco", b.requested != null && b.size > b.requested ? b.size - b.requested : "—"],
            }))}
          />
        </>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

// La memoria a escala, de izquierda a derecha: huecos en blanco, ocupados en color. Se escribe el tamaño o el
// nombre dentro solo si cabe.
function MemoryMap({ blocks }: { blocks: Block[] }) {
  const total = blocks.reduce((sum, b) => sum + b.size, 0)
  return (
    <ToolFigure caption="Memoria a escala: en blanco los huecos, en color lo ocupado." captionHidden={false}>
      <div className="flex h-14 overflow-hidden rounded-md border" role="img" aria-label={`Memoria: ${blocks.map((b) => `${b.name ?? "hueco"} de ${b.size}`).join(", ")}`}>
        {blocks.map((block, i) => (
          <div
            key={i}
            style={{ flexGrow: block.size, flexBasis: 0, minWidth: 2 }}
            className={cn(
              "flex min-w-0 flex-col items-center justify-center overflow-hidden border-r text-xs last:border-r-0",
              block.name == null ? "bg-background text-muted-foreground" : block.fixed ? "bg-muted text-muted-foreground" : "bg-sky-200 dark:bg-sky-800",
            )}
            title={`${block.name ?? "hueco"}: ${block.size}`}
          >
            {block.size / total > 0.06 && (
              <>
                <span className="font-medium">{block.name ?? ""}</span>
                <span className="tabular-nums">{block.size}</span>
              </>
            )}
          </div>
        ))}
      </div>
    </ToolFigure>
  )
}
