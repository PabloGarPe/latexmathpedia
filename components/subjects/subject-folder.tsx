import Link from "next/link"
import { getSubjectTheme, subjectAbbreviation } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

// Carpeta con pestaña (#429, variante F de #368): la asignatura es la carpeta y lo de dentro son hojas.
// La pestaña lleva la abreviatura (decorativa: el nombre ya está en el título) con el tinte de la asignatura,
// opaco e igual que el arranque del degradado del cuerpo, así que tapa el borde superior y las dos piezas
// se ven como una sola. El tinte es el color de la asignatura al 14 % sobre `card` (22 % en oscuro).
// - `size="card"` (catálogo): el cuerpo es un enlace a `href`; `overlay` (campana, menú del admin) va
//   encima, posicionado respecto a la carpeta, y fuera del enlace para que su clic no navegue.
// - `size="hero"` (cabecera de la ficha): la misma carpeta en grande, con un `div` por cuerpo.
const SIZES = {
  card: {
    wrap: "pt-6",
    tab: "h-[25px] rounded-t-lg px-3 text-[11px]",
    body: "min-h-40 rounded-[0_12px_12px_12px] bg-[linear-gradient(var(--tint),var(--card)_64px)]",
  },
  hero: {
    wrap: "pt-[30px]",
    tab: "h-[31px] rounded-t-[10px] px-4 text-[12.5px]",
    body: "rounded-[0_16px_16px_16px] bg-[linear-gradient(var(--tint),var(--card)_140px)]",
  },
}

export function SubjectFolder({
  subjectId,
  name,
  size = "card",
  href,
  overlay,
  className,
  bodyClassName,
  children,
}: {
  subjectId?: number
  name?: string | null
  size?: "card" | "hero"
  href?: string
  overlay?: React.ReactNode
  className?: string
  bodyClassName?: string
  children: React.ReactNode
}) {
  const theme = getSubjectTheme(subjectId)
  const dims = SIZES[size]
  const body = cn(
    "box-border flex h-full flex-col border transition-colors group-hover/folder:border-(--folder)",
    dims.body,
    bodyClassName,
  )

  return (
    <div
      style={{ "--folder": theme.hex } as React.CSSProperties}
      className={cn(
        "group/folder relative box-border h-full [--tint:color-mix(in_srgb,var(--folder)_14%,var(--card))] dark:[--tint:color-mix(in_srgb,var(--folder)_22%,var(--card))]",
        dims.wrap,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute left-0 top-0 z-1 box-border flex max-w-[70%] items-center truncate border border-b-0 bg-(--tint) font-mono font-semibold uppercase tracking-[.08em] transition-colors group-hover/folder:border-(--folder) group-has-[[data-folder-link]:focus-visible]/folder:ring-2 group-has-[[data-folder-link]:focus-visible]/folder:ring-ring",
          theme.text,
          dims.tab,
        )}
      >
        {subjectAbbreviation(name)}
      </span>
      {href ? (
        <Link
          href={href}
          data-folder-link=""
          className={cn(body, "group/link outline-none focus-visible:ring-2 focus-visible:ring-ring")}
        >
          {children}
        </Link>
      ) : (
        <div className={body}>{children}</div>
      )}
      {overlay}
    </div>
  )
}
