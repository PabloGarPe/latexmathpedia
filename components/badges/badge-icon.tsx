import type { LucideIcon } from "lucide-react"
import { LOCKED_CHIP, tierStyle } from "@/lib/badges"
import { cn } from "@/lib/utils"

// Icono redondo de una familia de insignias: en el color del nivel más alto conseguido, o en gris con
// borde discontinuo si no se tiene ninguno (`tierIndex` null).
export function BadgeIcon({
  icon: Icon,
  tierIndex,
  className,
}: {
  icon: LucideIcon
  tierIndex: number | null
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full",
        tierIndex == null ? LOCKED_CHIP : tierStyle(tierIndex).chip,
        className,
      )}
    >
      <Icon className="size-5" />
    </span>
  )
}
