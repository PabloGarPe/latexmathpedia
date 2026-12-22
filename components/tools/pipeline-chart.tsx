"use client"

import { cn } from "@/lib/utils"
import type { Cell, Ghost, PipelineConfig, PipelineResult } from "@/lib/tools/digital/pipeline"
import { timingCells } from "@/lib/tools/digital/pipeline"

const COLORS: Record<string, string> = {
  IF: "bg-sky-500/20 text-sky-900 dark:text-sky-100",
  ID: "bg-violet-500/20 text-violet-900 dark:text-violet-100",
  EX: "bg-amber-500/25 text-amber-900 dark:text-amber-100",
  EXA: "bg-amber-500/25 text-amber-900 dark:text-amber-100",
  EXB: "bg-orange-500/30 text-orange-900 dark:text-orange-100",
  EXF: "bg-rose-500/25 text-rose-900 dark:text-rose-100",
  MEM: "bg-emerald-500/25 text-emerald-900 dark:text-emerald-100",
  WB: "bg-teal-500/25 text-teal-900 dark:text-teal-100",
}

export const colorOf = (label: string) => COLORS[label.replace(/\d+$/, "")] ?? COLORS[label] ?? "bg-muted"

// Cronograma como los de los apuntes: una fila por instrucción, un ciclo por columna. Una etapa repetida
// es una detención (atenuada); las instrucciones captadas por el camino equivocado van tachadas.
export function PipelineChart({ result, config }: { result: PipelineResult; config: PipelineConfig }) {
  type Row = { key: string; text: string; cells: Cell[]; ghost: boolean; renamed: string | null }
  const rows: Row[] = []
  for (const timing of result.timings) {
    rows.push({ key: `t${timing.seq}`, text: timing.instr.text, cells: timingCells(timing, result.usesMulti, config), ghost: false, renamed: timing.renamed })
    timing.ghosts.forEach((ghost: Ghost, i) => rows.push({ key: `g${timing.seq}-${i}`, text: ghost.instr.text, cells: ghost.cells, ghost: true, renamed: null }))
  }
  const last = Math.max(result.cycles, ...rows.flatMap((row) => row.cells.map((c) => c.cycle)))
  const cycles = Array.from({ length: last }, (_, i) => i + 1)
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-max min-w-full border-collapse text-xs">
        <caption className="px-3 py-2 text-left text-xs text-muted-foreground">
          Cronograma: una etapa repetida es una detención{result.timings.some((t) => t.ghosts.length) ? "; lo tachado se capta por el camino equivocado y se descarta" : ""}
        </caption>
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-10 min-w-40 bg-card px-2 py-1.5 text-left font-medium">
              Instrucción
            </th>
            {cycles.map((c) => (
              <th key={c} scope="col" className="min-w-9 px-1 py-1.5 text-center font-medium tabular-nums text-muted-foreground">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const byCycle = new Map(row.cells.map((cell) => [cell.cycle, cell]))
            return (
              <tr key={row.key} className="border-t">
                <th scope="row" className={cn("sticky left-0 z-10 bg-card px-2 py-1 text-left font-mono font-normal", row.ghost && "text-muted-foreground line-through")}>
                  {row.text}
                  {row.renamed && <span className="block text-[10px] text-muted-foreground no-underline">{row.renamed}</span>}
                </th>
                {cycles.map((c) => {
                  const cell = byCycle.get(c)
                  return (
                    <td key={c} className="p-0.5 text-center">
                      {cell && (
                        <span className={cn("block rounded px-1 py-1 font-mono font-medium", colorOf(cell.label), cell.wait && "opacity-55", row.ghost && "line-through opacity-50")}>{cell.label}</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
