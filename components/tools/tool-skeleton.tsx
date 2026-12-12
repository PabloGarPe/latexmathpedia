import { Skeleton } from "@/components/ui/skeleton"

// Marcador mientras se descarga el código de la herramienta (`next/dynamic`).
export function ToolSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[19rem_1fr]" aria-hidden="true">
      <Skeleton className="h-64 rounded-xl" />
      <Skeleton className="h-96 rounded-xl" />
    </div>
  )
}
