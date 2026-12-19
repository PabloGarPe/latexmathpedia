"use client"

import { ToolActions } from "@/components/tools/copy-link-button"
import { NumberField, SelectField, TextAreaField } from "@/components/tools/fields"
import { InvalidNotice } from "@/components/tools/invalid-notice"
import { ResultCard, Stat, StatGrid } from "@/components/tools/result-card"
import { ToolLayout } from "@/components/tools/tool-layout"
import type { ToolProps } from "@/components/tools/types"
import { useToolState } from "@/components/tools/use-tool-state"
import { formatPercent } from "@/lib/tools/format"
import { MAX_FRAMES, PAGE_ALGORITHMS, parseReferences, simulatePages, type PageAlgorithm } from "@/lib/tools/os/paging"
import { parseIntegerIn } from "@/lib/tools/stats/inputs"
import { cn } from "@/lib/utils"

const DEFAULTS = { alg: "fifo", m: "3", r: "7 0 1 2 0 3 0 4 2 3 0 3 2 1 2 0 1 7 0 1", cmp: "1" }

export function PageReplacementTool({ initial }: ToolProps) {
  const { values, setValue, reset } = useToolState(DEFAULTS, initial)
  const algorithm = (PAGE_ALGORITHMS.some((a) => a.value === values.alg) ? values.alg : "fifo") as PageAlgorithm
  const frames = parseIntegerIn(values.m, "El número de marcos", 1, MAX_FRAMES)
  const references = parseReferences(values.r)
  const run = frames.ok && references.ok ? simulatePages(references.value, frames.value, algorithm) : null

  return (
    <ToolLayout
      inputs={
        <>
          <SelectField label="Algoritmo" value={algorithm} onChange={(v) => setValue("alg", v)} options={PAGE_ALGORITHMS} />
          <NumberField label="Marcos de página" value={values.m} onChange={(v) => setValue("m", v)} error={frames.ok ? null : frames.error} />
          <TextAreaField label="Cadena de referencias" value={values.r} onChange={(v) => setValue("r", v)} error={references.ok ? null : references.error} hint="Números de página separados por espacios, en el orden en que se piden." rows={4} />
          <ToolActions onReset={reset} />
        </>
      }
    >
      {run && references.ok && frames.ok ? (
        <>
          <ResultCard label="Fallos de página" value={String(run.faults)} detail={`${run.hits} aciertos en ${references.value.length} referencias · tasa de fallos ${formatPercent(run.faults / references.value.length)}`} />
          <TraceMatrix run={run} frameCount={frames.value} clock={algorithm === "clock"} />
          {values.cmp === "1" && <Comparison references={references.value} frames={frames.value} current={algorithm} />}
          <StatGrid>
            <Stat label="Aciertos" value={String(run.hits)} />
            <Stat label="Tasa de aciertos" value={formatPercent(run.hits / references.value.length)} />
            <Stat label="Páginas distintas" value={String(new Set(references.value).size)} />
          </StatGrid>
        </>
      ) : (
        <InvalidNotice />
      )}
    </ToolLayout>
  )
}

// Una columna por referencia: la página pedida arriba, el contenido de cada marco debajo y una marca de fallo.
function TraceMatrix({ run, frameCount, clock }: { run: ReturnType<typeof simulatePages>; frameCount: number; clock: boolean }) {
  return (
    <div className="rounded-xl border bg-card p-3">
      <p className="mb-2 text-xs text-muted-foreground">
        Cada columna es una referencia; en color, los fallos{clock ? ". Entre paréntesis, el bit de uso; la manecilla (▸) apunta al próximo marco a examinar" : ""}.
      </p>
      <div className="overflow-x-auto" role="region" aria-label="Contenido de los marcos tras cada referencia" tabIndex={0}>
      <table className="min-w-max border-separate border-spacing-1 text-center text-sm tabular-nums">
        <thead>
          <tr>
            <th scope="row" className="pr-2 text-left text-xs font-normal text-muted-foreground">Referencia</th>
            {run.steps.map((step, i) => (
              <th key={i} scope="col" className="min-w-9 font-semibold">{step.page}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: frameCount }, (_, frame) => (
            <tr key={frame}>
              <th scope="row" className="pr-2 text-left text-xs font-normal text-muted-foreground">Marco {frame}</th>
              {run.steps.map((step, i) => {
                const page = step.frames[frame]
                const changed = step.fault && (i === 0 ? page != null : run.steps[i - 1].frames[frame] !== page)
                return (
                  <td key={i} className={cn("h-8 rounded-md border px-1", page == null ? "text-muted-foreground/50" : "", changed && "border-orange-500 bg-orange-500/15 font-semibold")}>
                    {step.hand === frame && "▸"}
                    {page ?? "·"}
                    {step.useBits && page != null && <span className="text-xs text-muted-foreground">({step.useBits[frame]})</span>}
                  </td>
                )
              })}
            </tr>
          ))}
          <tr>
            <th scope="row" className="pr-2 text-left text-xs font-normal text-muted-foreground">¿Fallo?</th>
            {run.steps.map((step, i) => (
              <td key={i} className={cn("text-xs font-medium", step.fault ? "text-orange-600 dark:text-orange-400" : "text-emerald-600 dark:text-emerald-400")}>
                {step.fault ? "Fallo" : "Acierto"}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="pr-2 text-left text-xs font-normal text-muted-foreground">Sale</th>
            {run.steps.map((step, i) => (
              <td key={i} className="text-xs text-muted-foreground">{step.evicted ?? ""}</td>
            ))}
          </tr>
        </tbody>
      </table>
      </div>
    </div>
  )
}

// Los fallos de los cuatro algoritmos con la misma cadena y los mismos marcos.
function Comparison({ references, frames, current }: { references: number[]; frames: number; current: PageAlgorithm }) {
  return (
    <div className="rounded-xl border bg-card p-3">
      <p className="mb-2 text-xs text-muted-foreground">Fallos con {frames} {frames === 1 ? "marco" : "marcos"} en cada algoritmo</p>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PAGE_ALGORITHMS.map((a) => (
          <li key={a.value} className={cn("rounded-md border px-2 py-1.5", a.value === current && "border-primary bg-primary/5")}>
            <span className="block text-xs text-muted-foreground">{a.label.split(" (")[0]}</span>
            <span className="text-lg font-semibold tabular-nums">{simulatePages(references, frames, a.value).faults}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
