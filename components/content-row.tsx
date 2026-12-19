"use client"

import Link from "next/link"
import { Check, ChevronRight, ScrollText, Wrench } from "lucide-react"
import { AdminKeywordChips } from "@/components/admin/keyword-chips"
import { ResourceSheet, type ResourceKind } from "@/components/resource-sheet"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

// Las herramientas (#441) no tienen hojita: llevan una llave en un recuadro del mismo tamaño.
// Las chuletas (#379) tampoco: un pergamino en el mismo recuadro.
type RowKind = ResourceKind | "tool" | "cheatsheet"

const KIND_LABEL: Record<RowKind, string> = { pdf: "PDF", quiz: "Cuestionario", blog: "Artículo", tool: "Herramienta", cheatsheet: "Chuleta" }

type ContentRowProps = {
  href: string
  // Se llama antes de navegar; con preventDefault() la fila no navega (p. ej. apuntes sin sesión).
  onNavigate?: (event: React.MouseEvent<HTMLAnchorElement>) => void
  // Decide el dibujo de la hojita en miniatura.
  kind: RowKind
  // Lo que lee un lector de pantalla antes del título, si no es el del `kind` («Examen» en un PDF de examen, #378).
  label?: string
  title: string
  subjectId?: number
  // Delante, solo si se pasa: ✓ (hecho) o círculo vacío (pendiente). Solo con sesión.
  state?: "done" | "todo"
  // Línea de meta: autores en apuntes, dificultad en tests.
  meta?: React.ReactNode
  // Una línea más bajo la meta (la usa la ruta de estudio, #391).
  note?: React.ReactNode
  // Detrás, antes del chevron: la nota de un test, el % de 👍, el candado…
  trailing?: React.ReactNode
  // Palabras clave del buscador (#365): solo las pinta el modo edición, una línea bajo lo demás.
  keywords?: string[]
  // Controles del admin (modo edición): a la derecha, fuera del enlace.
  actions?: React.ReactNode
  // Test oculto (solo lo ve el admin): atenuado y con «Oculto» en la línea de meta.
  hidden?: boolean
  // Tinte y borde del color de la asignatura (el paso siguiente de una ruta, #391).
  highlighted?: boolean
  className?: string
}

// Fila compacta (~56 px) de un recurso, para listas densas: la ficha de asignatura (#346), `/cuestionarios`
// (#349) y la ruta de estudio (#391). Toda la fila es el enlace (el del título se estira con after:), salvo
// los controles de `actions`; el foco rodea la fila entera.
export function ContentRow({
  href,
  onNavigate,
  kind,
  label,
  title,
  subjectId,
  state,
  meta,
  note,
  trailing,
  keywords,
  actions,
  hidden,
  highlighted,
  className,
}: ContentRowProps) {
  const theme = getSubjectTheme(subjectId)

  return (
    <div
      className={cn(
        "relative flex min-h-14 items-center gap-3 rounded-[10px] border bg-card px-3 py-2 text-card-foreground transition-colors has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-ring",
        highlighted ? [theme.tint, theme.hoverBorder] : "hover:border-foreground/30",
        hidden && "opacity-70",
        className,
      )}
    >
      {state && (
        <span
          aria-hidden="true"
          className={cn(
            "grid size-5 shrink-0 place-items-center rounded-full border-2",
            state === "done"
              ? "border-transparent bg-emerald-700 text-white dark:bg-emerald-300 dark:text-emerald-950"
              : "border-border",
          )}
        >
          {state === "done" && <Check className="size-3" strokeWidth={3} />}
        </span>
      )}
      {kind === "tool" || kind === "cheatsheet" ? (
        <span aria-hidden="true" className="grid h-[35px] w-[26px] shrink-0 place-items-center rounded-[3px] border bg-muted text-muted-foreground">
          {kind === "tool" ? <Wrench className="size-3.5" /> : <ScrollText className="size-3.5" />}
        </span>
      ) : (
        <ResourceSheet kind={kind} subjectId={subjectId} size="sm" />
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-px">
        <Link href={href} onClick={onNavigate} className="truncate text-sm font-medium outline-none after:absolute after:inset-0 after:rounded-[10px]">
          <span className="sr-only">
            {label ?? KIND_LABEL[kind]}
            {state ? (state === "done" ? " hecho" : " pendiente") : ""}:{" "}
          </span>
          {title}
        </Link>
        {(meta || hidden) && (
          <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            {meta && <span className="truncate">{meta}</span>}
            {hidden && <span className="shrink-0 rounded bg-muted px-1.5 text-[11px] font-medium">Oculto</span>}
          </span>
        )}
        {note && <span className="truncate text-[12.5px] text-muted-foreground">{note}</span>}
        <AdminKeywordChips keywords={keywords} />
      </div>
      {trailing && <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold tabular-nums">{trailing}</span>}
      {actions && <div className="relative z-10 shrink-0">{actions}</div>}
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </div>
  )
}
