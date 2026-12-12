import { cn } from "@/lib/utils"

// Marco común de las herramientas: campos a la izquierda (arriba en el móvil) y resultados a la derecha.
export function ToolLayout({ inputs, children, className }: { inputs: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("grid items-start gap-6 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]", className)}>
      <div className="space-y-4 rounded-xl border bg-card p-4">{inputs}</div>
      <div className="min-w-0 space-y-4">{children}</div>
    </div>
  )
}
