import { cn } from "@/lib/utils"

// Columnas comunes de la página de una herramienta: el panel de datos y la explicación de debajo comparten
// la rejilla, así que los títulos quedan bajo los datos y el texto bajo los resultados.
export const TOOL_COLUMNS = "grid gap-x-6 lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)]"

// Marco común de las herramientas: campos a la izquierda (arriba en el móvil) y resultados a la derecha.
// En escritorio los campos acompañan al bajar por los resultados, en vez de dejar un hueco.
//
// `resultsFirst`: en el móvil, los resultados van antes que el panel (el editor de LaTeX, donde lo principal
// es escribir y ver la fórmula, no rellenar datos).
export function ToolLayout({
  inputs,
  children,
  className,
  resultsFirst,
}: {
  inputs: React.ReactNode
  children: React.ReactNode
  className?: string
  resultsFirst?: boolean
}) {
  return (
    // `!` en las fórmulas: globals.css les fuerza la barra de scroll, también cuando caben.
    <div className={cn(TOOL_COLUMNS, "items-start gap-y-6 [&_.katex-display]:overflow-x-auto! [&_.katex-display]:overflow-y-hidden", className)}>
      <div className="space-y-4 rounded-xl border bg-card p-4 lg:sticky lg:top-[calc(var(--header-height)+1rem)] lg:max-h-[calc(100svh-var(--header-height)-2rem)] lg:overflow-y-auto">
        {inputs}
      </div>
      <div className={cn("min-w-0 space-y-4", resultsFirst && "max-lg:order-first")}>{children}</div>
    </div>
  )
}
