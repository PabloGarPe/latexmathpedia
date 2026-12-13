import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import type { SubjectPlacementInfoDto } from "@/lib/api/subjects"
import { curriculumHref, formatPlacement } from "@/lib/degrees"
import { cn } from "@/lib/utils"

// Dónde se cursa una asignatura, como badges "Grado · curso · cuatrimestre".
// - `full`: un badge por colocación (ficha de asignatura). Con `linked`, cada uno lleva al
//   plan de estudios del grado, anclado al curso.
// - `compact`: más pequeños y recortados a `max` (2 por defecto) con un "+N" para el resto
//   (tarjetas), en una sola línea. Dentro de un <Link> hay que dejar `linked` en false: no se anidan enlaces.
// - `preferDegreeId`: las colocaciones de ese grado van delante (el del filtro o el del perfil), así que
//   con `max={1}` sale la que le interesa a quien mira.
export function PlacementBadges({
  placements,
  variant = "full",
  linked = false,
  max,
  preferDegreeId,
  className,
}: {
  placements?: SubjectPlacementInfoDto[] | null
  variant?: "full" | "compact"
  linked?: boolean
  max?: number
  preferDegreeId?: number | null
  className?: string
}) {
  if (!placements || placements.length === 0) return null

  const compact = variant === "compact"
  const limit = max ?? (compact ? 2 : placements.length)
  const ordered =
    preferDegreeId == null
      ? placements
      : [...placements.filter((p) => p.degreeId === preferDegreeId), ...placements.filter((p) => p.degreeId !== preferDegreeId)]
  const visible = ordered.slice(0, limit)
  const hidden = ordered.slice(limit)

  return (
    <div className={cn("flex flex-wrap gap-1.5", compact && "flex-nowrap gap-1", className)}>
      {visible.map((placement) => {
        const badge = (
          <Badge
            variant={compact ? "outline" : "secondary"}
            title={placement.university ? `${placement.degreeName} · ${placement.university}` : undefined}
            className={cn("max-w-full", compact ? "px-1.5 py-0 text-[11px] font-medium" : "font-medium")}
          >
            <span className="truncate">{formatPlacement(placement)}</span>
          </Badge>
        )
        const key = `${placement.degreeId}-${placement.year}`
        return linked && placement.degreeId != null ? (
          <Link key={key} href={curriculumHref(placement.degreeId, placement.year)} className="max-w-full">
            {badge}
          </Link>
        ) : (
          <span key={key} className="inline-flex min-w-0 max-w-full">
            {badge}
          </span>
        )
      })}
      {hidden.length > 0 && (
        <Badge
          variant="outline"
          title={hidden.map(formatPlacement).join("\n")}
          className={cn("shrink-0 text-muted-foreground", compact ? "px-1.5 py-0 text-[11px] font-medium" : "font-medium")}
        >
          +{hidden.length}
        </Badge>
      )}
    </div>
  )
}
