"use client"

import { useElementWidth } from "@/hooks/use-element-width"
import { cn } from "@/lib/utils"

// Por debajo de este ancho el gráfico es más bajo y lleva la mitad de las marcas del eje.
const COMPACT_BELOW = 400

export type FigureSize = { width: number; compact: boolean }

// Marco común de los gráficos de las herramientas (#476): `<figure>` con su pie de una línea que dice qué
// se ve. Si `children` es una función, recibe el ancho real del contenedor y el gráfico se dibuja a ese
// ancho (sin `viewBox` que escale el texto: los rótulos miden lo mismo en el móvil y en escritorio). En el
// servidor y en el primer render el ancho es 480, como antes, y se corrige antes de pintar.
export function ToolFigure({
  caption,
  captionHidden,
  className,
  children,
}: {
  caption?: React.ReactNode
  // El pie repite el `aria-label` del gráfico: que un lector de pantalla no lo lea dos veces.
  captionHidden?: boolean
  className?: string
  children: React.ReactNode | ((size: FigureSize) => React.ReactNode)
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  return (
    <figure className={cn("rounded-xl border bg-card p-4", className)}>
      <div ref={ref} className="min-w-0">
        {typeof children === "function" ? children({ width, compact: width < COMPACT_BELOW }) : children}
      </div>
      {caption && (
        <figcaption aria-hidden={captionHidden || undefined} className="mt-2 text-xs text-muted-foreground">
          {caption}
        </figcaption>
      )}
    </figure>
  )
}

// Cuántas marcas del eje caben: la mitad en un gráfico compacto.
export const tickCount = (count: number, compact: boolean) => (compact ? Math.max(2, Math.ceil(count / 2)) : count)
