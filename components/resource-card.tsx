"use client"

import Link from "next/link"
import { EyeOff } from "lucide-react"
import { AdminKeywordChips } from "@/components/admin/keyword-chips"
import { ResourceSheet, type ResourceKind } from "@/components/resource-sheet"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

const KIND_LABEL: Record<ResourceKind, string> = { pdf: "PDF", quiz: "Cuestionario", blog: "Artículo" }

type ResourceCardProps = {
  href: string
  // Se llama antes de navegar; con preventDefault() la tarjeta no navega (p. ej. sin sesión).
  onNavigate?: (event: React.MouseEvent<HTMLAnchorElement>) => void
  // Qué dibuja la hojita y cómo es la barra de acción: gris (apuntes, artículos) o sólida (tests).
  kind: ResourceKind
  title: string
  subjectId?: number
  // Antetítulo ya compuesto ("Asignatura · Tema", o "Blog · Asignatura"); en el color de la asignatura.
  kicker?: string
  description?: string | null
  date?: string
  // Test oculto (solo lo ve el admin): atenuado y con «Oculto» bajo el antetítulo.
  hidden?: boolean
  // Palabras clave del buscador (#365): solo las pinta el modo edición.
  keywords?: string[]
  // Controles del admin (modo edición), arriba a la derecha y por encima del enlace.
  actions?: React.ReactNode
  // Barra de acción, de una línea: lo que se hace (`verb`), un dato que ocupa el resto (`fill`, se
  // trunca) y lo que va pegado a la derecha (`aside`).
  verb: React.ReactNode
  fill?: React.ReactNode
  aside?: React.ReactNode
}

// Tarjeta de un recurso (#368, B + H): arriba la hojita dibujada (qué es) y el texto; abajo la barra
// de acción (qué se hace). Los tests van teñidos con el color de la asignatura y la barra sólida.
// Toda la tarjeta es el enlace (el del título se estira con after:), salvo los controles de `actions`.
export function ResourceCard({
  href,
  onNavigate,
  kind,
  title,
  subjectId,
  kicker,
  description,
  date,
  hidden,
  keywords,
  actions,
  verb,
  fill,
  aside,
}: ResourceCardProps) {
  const theme = getSubjectTheme(subjectId)
  const quiz = kind === "quiz"
  // El blog sin asignatura no tiene color propio.
  const kickerClass = kind === "blog" && subjectId == null ? "text-muted-foreground" : theme.text

  return (
    <div
      className={cn(
        "group relative flex h-full min-h-[150px] flex-col overflow-hidden rounded-[10px] border bg-card text-card-foreground transition-colors has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring",
        quiz ? [theme.tint, theme.hoverBorder] : "hover:border-foreground/30",
        hidden && "opacity-70",
      )}
    >
      <div className="flex min-w-0 flex-1 gap-3 px-3 pb-2.5 pt-3">
        <ResourceSheet kind={kind} subjectId={subjectId} />
        <div className={cn("flex min-w-0 flex-1 flex-col gap-[3px]", actions && "pr-7")}>
          {kicker && <span className={cn("truncate text-xs font-medium", kickerClass)}>{kicker}</span>}
          {hidden && (
            <span className="inline-flex w-fit items-center gap-1 rounded-md bg-muted px-[7px] py-px text-[11px] font-medium text-muted-foreground">
              <EyeOff className="size-3" aria-hidden="true" />
              Oculto
            </span>
          )}
          <h3 className="line-clamp-2 text-[14.5px] font-semibold leading-[1.3]">
            <Link href={href} onClick={onNavigate} className="outline-none after:absolute after:inset-0">
              <span className="sr-only">{KIND_LABEL[kind]}: </span>
              {title}
            </Link>
          </h3>
          {description && <p className="line-clamp-1 text-[12.5px] leading-[1.4] text-muted-foreground">{description}</p>}
          <AdminKeywordChips keywords={keywords} className="pt-0.5" />
          {date && <span className="mt-auto pt-1 text-[11.5px] text-muted-foreground">{date}</span>}
        </div>
      </div>

      <div
        className={cn(
          "flex min-w-0 items-center gap-2.5 whitespace-nowrap px-3 py-2 text-[12.5px]",
          quiz ? cn(theme.solid, "text-white/85") : "border-t text-muted-foreground",
        )}
      >
        <span className={cn("inline-flex shrink-0 items-center gap-[5px]", quiz ? "font-semibold text-white" : "font-semibold text-foreground")}>
          {verb}
        </span>
        {fill && <span className="min-w-0 truncate">{fill}</span>}
        {aside && <span className="ml-auto inline-flex shrink-0 items-center gap-2.5">{aside}</span>}
      </div>

      {actions && <div className="absolute right-2 top-2 z-10">{actions}</div>}
    </div>
  )
}
