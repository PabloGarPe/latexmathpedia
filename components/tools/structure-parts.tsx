import { cn } from "@/lib/utils"

// Operaciones de la secuencia como botones: la del paso actual resaltada y un clic salta a su paso.
export function OpChips({ labels, current, onSelect }: { labels: string[]; current: number; onSelect: (step: number) => void }) {
  if (labels.length === 0) return <span className="text-sm">Escribe operaciones a la izquierda.</span>
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Operaciones">
      {labels.map((label, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onSelect(i + 1)}
          aria-current={current === i + 1 ? "step" : undefined}
          className={cn(
            "cursor-pointer rounded-md border px-2 py-0.5 font-mono text-sm tabular-nums",
            current === i + 1 ? "border-primary bg-primary text-primary-foreground" : i + 1 < current ? "bg-card text-foreground" : "bg-card text-muted-foreground hover:bg-muted",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

// Lo que ha pasado en el paso actual, en orden.
export function EventList({ title = "Qué ha pasado en este paso", events }: { title?: string; events: string[] }) {
  return (
    <section className="rounded-lg border bg-card p-3" aria-label={title}>
      <h3 className="mb-1.5 text-sm font-semibold">{title}</h3>
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        {events.map((event, i) => (
          <li key={i}>{event}</li>
        ))}
      </ol>
    </section>
  )
}
