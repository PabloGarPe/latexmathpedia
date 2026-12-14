import { cn } from "@/lib/utils"

// Aviso dentro de los resultados: informativo (gris) o de advertencia (ámbar).
export function Callout({ tone = "info", children, className }: { tone?: "info" | "warning"; children: React.ReactNode; className?: string }) {
  return (
    <p role="note" className={cn("rounded-lg border p-3 text-sm", tone === "warning" ? "border-amber-500/50 bg-amber-500/10" : "bg-muted/40", className)}>
      {children}
    </p>
  )
}
