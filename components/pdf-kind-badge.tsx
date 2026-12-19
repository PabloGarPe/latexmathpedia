import { CheckCircle2, FileText, GraduationCap, PencilRuler, type LucideIcon } from "lucide-react"
import { PDF_KIND_BADGES, type PdfKind } from "@/lib/pdf-kind"
import { cn } from "@/lib/utils"

export const PDF_KIND_ICONS: Record<PdfKind, LucideIcon> = {
  NOTES: FileText,
  EXERCISES: PencilRuler,
  EXAM: GraduationCap,
}

// El tipo de un documento (#378) a simple vista: icono y etiqueta («Apuntes», «Ejercicios», «Examen»). Va donde se
// mezclan tipos (el buscador, el catálogo, el admin); en una sección que ya se llama «Exámenes» sobra.
export function PdfKindBadge({ kind, className }: { kind: PdfKind; className?: string }) {
  const Icon = PDF_KIND_ICONS[kind]
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-md bg-muted px-1.5 py-px text-[11px] font-medium text-muted-foreground",
        kind === "EXAM" && "bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200",
        kind === "EXERCISES" && "bg-sky-100 text-sky-900 dark:bg-sky-400/15 dark:text-sky-200",
        className,
      )}
    >
      <Icon className="size-3" aria-hidden="true" />
      {PDF_KIND_BADGES[kind]}
    </span>
  )
}

// «Con solución» de un examen: el dato que más se busca, a la vista en la fila.
export function SolutionBadge({ className, iconOnlyOnMobile }: { className?: string; iconOnlyOnMobile?: boolean }) {
  return (
    <span
      title="Con solución"
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-100 px-1.5 py-px text-[11px] font-medium text-emerald-900 dark:bg-emerald-400/15 dark:text-emerald-200",
        className,
      )}
    >
      <CheckCircle2 className="size-3" aria-hidden="true" />
      {/* En una fila estrecha solo el icono: el texto le quitaría el sitio al título. */}
      <span className={cn(iconOnlyOnMobile && "max-sm:sr-only")}>Con solución</span>
    </span>
  )
}
