import { cn } from "@/lib/utils"

// La cinta de una máquina de Turing: una casilla por símbolo y la cabeza resaltada.
export function TapeView({ tape, head, blank }: { tape: string[]; head: number; blank: string }) {
  return (
    <div
      role="img"
      aria-label={`Cinta: ${tape.map((cell, i) => (i === head ? `[${cell}]` : cell)).join(" ")}`}
      className="flex flex-wrap items-end gap-1 overflow-x-auto py-1"
    >
      {tape.map((cell, index) => (
        <span key={index} className="flex flex-col items-center gap-0.5">
          <span
            className={cn(
              "flex size-9 items-center justify-center rounded-md border font-mono text-base",
              index === head ? "border-primary bg-primary/15 font-semibold" : "bg-card",
              cell === blank && "text-muted-foreground",
            )}
          >
            {cell}
          </span>
          <span aria-hidden="true" className={cn("text-xs", index === head ? "text-primary" : "text-transparent")}>
            ▲
          </span>
        </span>
      ))}
    </div>
  )
}
