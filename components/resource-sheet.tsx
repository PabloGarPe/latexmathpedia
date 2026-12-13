import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

export type ResourceKind = "pdf" | "quiz" | "blog"

const NEUTRAL_HEX = "#71717a"

// Porcentaje del color de la asignatura sobre el papel.
function tone(hex: string, percent: number) {
  return { backgroundColor: `color-mix(in srgb, ${hex} ${percent}%, transparent)` }
}

const GREY = "bg-muted-foreground/30"

function Line({ width, height = 3, className, style }: { width: number; height?: number; className?: string; style?: React.CSSProperties }) {
  return <span className={cn("block rounded-[2px]", className)} style={{ width: `${width}%`, height, ...style }} />
}

// La hojita dibujada de las tarjetas (#368): dice **qué es** un recurso de un vistazo (renglones = apuntes,
// pregunta y opciones = test, título e imagen = artículo). Es decorativa (`aria-hidden`) y se dibuja con
// `div`s, sin imágenes. Sin `subjectId` (el blog sin asignatura) va en gris. `size="sm"` es la misma hojita
// a la mitad (26 × 35 px) para usarla de icono en filas (#346, #349).
export function ResourceSheet({
  kind,
  subjectId,
  size = "md",
  className,
}: {
  kind: ResourceKind
  subjectId?: number
  size?: "md" | "sm"
  className?: string
}) {
  const hex = subjectId == null && kind === "blog" ? NEUTRAL_HEX : getSubjectTheme(subjectId).hex

  const sheet = (
    <span
      aria-hidden="true"
      className={cn(
        "relative block h-[70px] w-[52px] shrink-0 overflow-hidden rounded-[3px] border bg-[#fffefb] px-[7px] pt-[11px] shadow-[2px_2px_0_-1px_var(--card),2px_2px_0_0_var(--border)] dark:bg-[#202024]",
        size === "sm" && "origin-top-left scale-50",
        size === "md" && className,
      )}
    >
      <span className="absolute inset-x-0 top-0 h-[5px]" style={{ backgroundColor: kind === "blog" ? "color-mix(in srgb, var(--muted-foreground) 50%, transparent)" : hex }} />
      {kind === "pdf" && (
        <>
          <Line width={75} height={4} className="mb-[7px]" style={tone(hex, 60)} />
          {[100, 88, 100, 60, 100, 80].map((w, i) => (
            <Line key={i} width={w} className={cn("mb-[5px]", GREY)} />
          ))}
        </>
      )}
      {kind === "quiz" && (
        <>
          <Line width={80} height={4} className="mb-2 bg-foreground/45" />
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="mb-1.5 flex items-center gap-1">
              <span
                className={cn("box-border size-[5px] shrink-0 rounded-full border", i !== 1 && "border-muted-foreground/35")}
                style={i === 1 ? { backgroundColor: hex, borderColor: hex } : undefined}
              />
              <span className={cn("block h-[3px] flex-1 rounded-[2px]", GREY)} />
            </span>
          ))}
        </>
      )}
      {kind === "blog" && (
        <>
          <Line width={85} height={4} className="mb-[5px] bg-foreground/50" />
          <Line width={100} height={16} className="mb-1.5" style={tone(hex, 28)} />
          {[100, 70, 90].map((w, i) => (
            <Line key={i} width={w} className={cn("mb-[5px]", GREY)} />
          ))}
        </>
      )}
    </span>
  )

  if (size === "md") return sheet
  return (
    <span aria-hidden="true" className={cn("block h-[35px] w-[26px] shrink-0", className)}>
      {sheet}
    </span>
  )
}
