import { cn } from "@/lib/utils"

// Resultado principal de la herramienta, con `aria-live` para que un lector de pantalla lo anuncie al cambiar.
export function ResultCard({
  label,
  value,
  detail,
  className,
}: {
  label: React.ReactNode
  value: React.ReactNode
  detail?: React.ReactNode
  className?: string
}) {
  return (
    <div aria-live="polite" className={cn("rounded-xl border bg-primary/5 p-4", className)}>
      <div className="text-sm text-muted-foreground">{label}</div>
      <div className="mt-1 text-3xl font-semibold tabular-nums">{value}</div>
      {detail && <div className="mt-1 text-sm text-muted-foreground">{detail}</div>}
    </div>
  )
}

// Cifras secundarias (media, varianza…) en una rejilla.
export function Stat({ label, value }: { label: React.ReactNode; value: React.ReactNode }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 font-medium tabular-nums">{value}</div>
    </div>
  )
}
