"use client"

import Link from "next/link"
import type { LucideIcon } from "lucide-react"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

type ResourceCardProps = {
  href: string
  // Se llama antes de navegar; con preventDefault() la tarjeta no navega (p. ej. sin sesión).
  onNavigate?: (event: React.MouseEvent<HTMLAnchorElement>) => void
  icon: LucideIcon
  // Tipo de recurso para lectores de pantalla ("PDF", "Cuestionario").
  kind: string
  title: string
  subjectId?: number
  subjectName?: string
  subjectUnitName?: string
  description?: string | null
  // Insignias junto al antetítulo (oculto, nuevo…).
  badges?: React.ReactNode
  // Controles del admin (modo edición), por encima del enlace.
  actions?: React.ReactNode
  footer: React.ReactNode
  dimmed?: boolean
}

// Tarjeta compacta de un recurso (PDF, cuestionario): raya e icono con el color de la asignatura,
// "Asignatura · Tema" como antetítulo, el título y un pie de metadatos. Toda la tarjeta es el
// enlace (el del título se estira con after:), salvo los controles de `actions`.
export function ResourceCard({
  href,
  onNavigate,
  icon: Icon,
  kind,
  title,
  subjectId,
  subjectName,
  subjectUnitName,
  description,
  badges,
  actions,
  footer,
  dimmed,
}: ResourceCardProps) {
  const theme = getSubjectTheme(subjectId)
  const kicker = [subjectName, subjectUnitName].filter(Boolean).join(" · ")

  return (
    <div
      className={cn(
        "group relative flex h-full min-h-36 flex-col gap-2.5 rounded-xl border bg-card px-4 pb-3 pt-3.5 text-card-foreground shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring",
        dimmed && "opacity-70",
      )}
    >
      <span aria-hidden="true" className={cn("absolute inset-x-4 -top-px h-[3px] rounded-b-full", theme.accent)} />

      <div className="flex min-w-0 items-center gap-2">
        <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg", theme.chip)}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <span className={cn("min-w-0 flex-1 truncate text-xs font-semibold", theme.text)}>{kicker}</span>
        {badges}
        {actions && <div className="relative z-10 -my-1 shrink-0">{actions}</div>}
      </div>

      <h3 className={cn("line-clamp-2 text-[0.9375rem] font-semibold leading-snug transition-colors", theme.hoverText)}>
        <Link href={href} onClick={onNavigate} className="outline-none after:absolute after:inset-0 after:rounded-xl">
          <span className="sr-only">{kind}: </span>
          {title}
        </Link>
      </h3>

      {description && <p className="line-clamp-2 text-sm text-muted-foreground">{description}</p>}

      <div className="mt-auto flex min-w-0 items-center gap-3 whitespace-nowrap pt-1 text-xs text-muted-foreground">
        {footer}
      </div>
    </div>
  )
}
