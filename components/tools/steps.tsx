import { ChevronRight } from "lucide-react"

// «Pasos» plegables: el desarrollo del cálculo, cerrado por defecto para no estorbar el resultado.
export function Steps({ title = "Ver los pasos", children }: { title?: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-lg border bg-card">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
        <ChevronRight className="size-4 transition-transform group-open:rotate-90" aria-hidden="true" />
        {title}
      </summary>
      <div className="space-y-2 border-t px-4 py-3 text-sm">{children}</div>
    </details>
  )
}
