import { cn } from "@/lib/utils"

// Un array con sus posiciones: cada casilla lleva su índice encima y el valor dentro.
export function ArrayStrip({ values, highlight = [], label }: { values: (number | string)[]; highlight?: number[]; label: string }) {
  return (
    <div className="overflow-x-auto" role="group" aria-label={label}>
      <ol className="flex min-w-min gap-1">
        {values.map((value, i) => (
          <li key={i} className="flex w-11 shrink-0 flex-col items-center gap-0.5">
            <span className="text-xs text-muted-foreground tabular-nums">{i}</span>
            <span className={cn("flex h-9 w-full items-center justify-center rounded-md border text-sm font-medium tabular-nums", highlight.includes(i) ? "border-orange-500 bg-orange-500/15" : "bg-card")}>{value}</span>
          </li>
        ))}
        {values.length === 0 && <li className="text-sm text-muted-foreground">Vacío</li>}
      </ol>
    </div>
  )
}
