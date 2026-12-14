import { cn } from "@/lib/utils"

// Un array con sus posiciones: cada casilla lleva su índice encima y el valor dentro.
export function ArrayStrip({ values, highlight = [], dimmed = [], success = [], label }: { values: (number | string)[]; highlight?: number[]; dimmed?: number[]; success?: number[]; label: string }) {
  return (
    <div className="overflow-x-auto" role="group" aria-label={label}>
      <ol className="flex min-w-min gap-1">
        {values.map((value, i) => (
          <li key={i} className="flex w-11 shrink-0 flex-col items-center gap-0.5">
            <span className="text-xs text-muted-foreground tabular-nums">{i}</span>
            <span className={cn(
                "flex h-9 w-full items-center justify-center rounded-md border text-sm font-medium tabular-nums",
                success.includes(i) ? "border-emerald-600 bg-emerald-500/20" : highlight.includes(i) ? "border-orange-500 bg-orange-500/15" : "bg-card",
                dimmed.includes(i) && !success.includes(i) && !highlight.includes(i) && "text-muted-foreground/60 line-through opacity-60",
              )}>{value}</span>
          </li>
        ))}
        {values.length === 0 && <li className="text-sm text-muted-foreground">Vacío</li>}
      </ol>
    </div>
  )
}
