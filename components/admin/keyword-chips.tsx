"use client"

import { Tag } from "lucide-react"
import { useEditMode } from "@/contexts/edit-mode-context"
import { cn } from "@/lib/utils"

// Palabras clave del buscador (#365) como chips discretos, para que el admin vea qué tiene puesto sin
// abrir el formulario. Solo salen en modo edición (que solo existe para el admin): al resto de usuarios
// nunca se les enseñan, ni en el HTML del servidor, donde `editing` es siempre false.
export function AdminKeywordChips({
  keywords,
  wrap = false,
  className,
}: {
  keywords?: string[] | null
  // En la cabecera de la asignatura caben en varias líneas; en filas y tarjetas, en una (recortada).
  wrap?: boolean
  className?: string
}) {
  const { editing } = useEditMode()
  if (!editing || !keywords || keywords.length === 0) return null
  return (
    <span
      className={cn("flex min-w-0 items-center gap-1 text-[11px] text-muted-foreground", wrap ? "flex-wrap" : "overflow-hidden", className)}
      title={`Palabras clave del buscador (solo las ves tú): ${keywords.join(", ")}`}
    >
      <Tag className="size-3 shrink-0" aria-hidden="true" />
      <span className="sr-only">Palabras clave: </span>
      {keywords.map((keyword) => (
        <span key={keyword} className="shrink-0 rounded-full bg-muted px-1.5 py-px font-medium">
          {keyword}
        </span>
      ))}
    </span>
  )
}
