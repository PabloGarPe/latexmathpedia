"use client"

import { useTransition } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { LayoutGrid, List } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  apuntesHref,
  matchesPlacement,
  type ApuntesQuery,
  type SubjectOption,
} from "@/lib/apuntes"
import { degreeYears, formatDegree, formatYearLong } from "@/lib/degrees"
import { PDF_SORT_OPTIONS } from "@/lib/pdf-sort"
import { cn } from "@/lib/utils"

// Valor de los Select para "sin filtrar" (Radix no admite items con value vacío).
const ALL = "all"

// Selector con su etiqueta visible encima (maqueta de #410): una etiqueta de texto es más clara que
// un `aria-label` solo y deja los selectores legibles en móvil.
function Field({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <span className="text-xs text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}

export type DegreeOption = { id: number; name: string; university?: string | null; years: number }

// Barra de filtros y conmutador de vista de `/apuntes`. El estado vive en la URL: cada cambio
// navega a otra URL y el servidor devuelve la página ya filtrada (no se filtra nada en el cliente).
export function ApuntesToolbar({
  query,
  degrees,
  subjects,
}: {
  query: ApuntesQuery
  degrees: DegreeOption[]
  subjects: SubjectOption[]
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  const go = (next: Partial<ApuntesQuery>) => {
    startTransition(() => router.push(apuntesHref({ ...query, pagina: 1, ...next }), { scroll: false }))
  }

  const selectedDegree = degrees.find((degree) => degree.id === query.grado)
  // Solo asignaturas que existen en el grado y curso elegidos: nunca una combinación sin resultados.
  const subjectChoices = subjects.filter((subject) => matchesPlacement(subject, query.grado, query.curso))
  const keepSubject = (grado?: number, curso?: number) => {
    const current = subjects.find((subject) => subject.id === query.asignatura)
    return current && matchesPlacement(current, grado, curso) ? query.asignatura : undefined
  }

  return (
    <div className="mb-6 space-y-3" aria-busy={pending}>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <Field label="Grado">
        <Select
          value={query.grado != null ? String(query.grado) : ALL}
          onValueChange={(value) => {
            const grado = value === ALL ? undefined : Number(value)
            go({ grado, curso: undefined, asignatura: keepSubject(grado) })
          }}
        >
          <SelectTrigger className="w-full sm:w-64" aria-label="Grado">
            <SelectValue placeholder="Grado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos</SelectItem>
            {degrees.map((degree) => (
              <SelectItem key={degree.id} value={String(degree.id)}>
                {formatDegree(degree)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        </Field>
        <Field label="Curso">
        <Select
          value={query.curso != null ? String(query.curso) : ALL}
          onValueChange={(value) => {
            const curso = value === ALL ? undefined : Number(value)
            go({ curso, asignatura: keepSubject(query.grado, curso) })
          }}
          disabled={query.grado == null || !selectedDegree}
        >
          <SelectTrigger className="w-full sm:w-40" aria-label="Curso">
            <SelectValue placeholder="Curso" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos</SelectItem>
            {degreeYears(selectedDegree).map((year) => (
              <SelectItem key={year} value={String(year)}>
                {formatYearLong(year)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        </Field>
        <Field label="Asignatura">
        <Select
          value={query.asignatura != null ? String(query.asignatura) : ALL}
          onValueChange={(value) => go({ asignatura: value === ALL ? undefined : Number(value) })}
        >
          <SelectTrigger className="w-full sm:w-64" aria-label="Asignatura">
            <SelectValue placeholder="Asignatura" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todas</SelectItem>
            {subjectChoices.map((subject) => (
              <SelectItem key={subject.id} value={String(subject.id)}>
                {subject.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        </Field>
        <Field label="Orden">
          {query.vista === "lista" ? (
            <Select value={query.orden} onValueChange={(value) => go({ orden: value as ApuntesQuery["orden"] })}>
              <SelectTrigger className="w-full sm:w-44" aria-label="Ordenar por">
                <SelectValue placeholder="Ordenar" />
              </SelectTrigger>
              <SelectContent>
                {PDF_SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.key} value={option.key}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            // Por asignatura el orden es fijo (asignatura por nombre, temas por posición): se muestra, no se elige.
            <Select value="tema" disabled>
              <SelectTrigger className="w-full sm:w-44" aria-label="Orden">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="tema">Por tema</SelectItem>
              </SelectContent>
            </Select>
          )}
        </Field>

        <nav aria-label="Vista del catálogo" className="inline-flex self-start rounded-lg border p-0.5 sm:ml-auto sm:self-end">
          {(
            [
              { vista: "asignaturas", label: "Por asignatura", icon: LayoutGrid },
              { vista: "lista", label: "Lista", icon: List },
            ] as const
          ).map(({ vista, label, icon: Icon }) => {
            const active = query.vista === vista
            return (
              <Link
                key={vista}
                href={apuntesHref({ ...query, vista, pagina: 1 })}
                aria-current={active ? "true" : undefined}
                scroll={false}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                  active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </Link>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
