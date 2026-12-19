"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { AlertTriangle, GraduationCap, Plus } from "lucide-react"
import { AdminMenu } from "@/components/admin/admin-menu"
import { EditModeToggle } from "@/components/admin/edit-mode-toggle"
import { SubjectFormDialog } from "@/components/admin/subject-form-dialog"
import { PageContainer, PageHeader } from "@/components/page-shell"
import { PlacementBadges } from "@/components/subjects/placement-badges"
import { SubjectFolder } from "@/components/subjects/subject-folder"
import { SubscribeButton } from "@/components/subscriptions/subscribe-button"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useAuth } from "@/contexts/auth-context"
import { useEditMode } from "@/contexts/edit-mode-context"
import { useDegrees } from "@/hooks/api/use-degrees"
import { useMe } from "@/hooks/api/use-profile"
import { useDeleteSubject, useSubjects } from "@/hooks/api/use-subjects"
import { useToast } from "@/hooks/use-toast"
import { ApiError } from "@/lib/api/errors"
import type { SubjectDetailDto } from "@/lib/api/subjects"
import { curriculumHref, degreeYears, formatDegree, formatYearLong } from "@/lib/degrees"
import { cn } from "@/lib/utils"

const GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"

// Valor de los Select de filtro para "sin filtrar" (Radix no admite items con value vacío).
const ALL = "all"

// Entero positivo en un parámetro de la URL; cualquier otra cosa se ignora como si no estuviera.
function positiveInt(value: string | null): number | undefined {
  if (value == null || !/^\d+$/.test(value)) return undefined
  const parsed = Number(value)
  return parsed >= 1 ? parsed : undefined
}

// `useSearchParams` en una página prerenderizada exige un límite de Suspense (si no, falla el build).
export default function SubjectsCatalogPage() {
  return (
    <Suspense fallback={<PageContainer />}>
      <SubjectsCatalog />
    </Suspense>
  )
}

function SubjectsCatalog() {
  const toast = useToast()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const { isAuthenticated } = useAuth()
  const { editing } = useEditMode()
  const { data: me } = useMe(isAuthenticated)
  const { data: degrees, isLoading: degreesLoading } = useDegrees()
  // Las cifras de la cabecera son las del catálogo entero, no las del filtro (la query del servidor).
  const { data: allSubjects } = useSubjects()

  // Filtros en la URL: ?degree=<id|all>&year=<n>&semester=<1|2>. Año y cuatrimestre solo
  // tienen sentido con un grado (el back responde 400 si no), así que sin grado se ignoran.
  const degreeParam = searchParams.get("degree")
  const degreeId = positiveInt(degreeParam)
  const year = degreeId != null ? positiveInt(searchParams.get("year")) : undefined
  const semesterParam = positiveInt(searchParams.get("semester"))
  const semester = degreeId != null && (semesterParam === 1 || semesterParam === 2) ? semesterParam : undefined

  // Reescribe los filtros en la URL sin añadir historial ni mover el scroll. `degree=all` se
  // escribe a propósito: distingue "elegí todos" de "no he elegido nada" (preselección del perfil).
  const setFilters = (next: { degree: string; year?: number; semester?: number }) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("degree", next.degree)
    if (next.year != null) params.set("year", String(next.year))
    else params.delete("year")
    if (next.semester != null) params.set("semester", String(next.semester))
    else params.delete("semester")
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  // Preselección: sin `degree` en la URL, se aplica el grado y curso del perfil.
  const profileDegreeId = me?.degree?.id
  const profileYear = me?.currentYear
  const preselect = degreeParam == null && profileDegreeId != null
  useEffect(() => {
    if (!preselect) return
    setFilters({ degree: String(profileDegreeId), year: profileYear ?? undefined })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo debe reaccionar a que haya algo que preseleccionar
  }, [preselect, profileDegreeId, profileYear])

  // Mientras llega el perfil se sigue viendo el catálogo que pintó el servidor (todos los grados): al
  // llegar y aplicarse la preselección, la lista anterior se queda, atenuada, hasta tener la filtrada
  // (`placeholderData`). Nunca se sustituye lo que ya hay por un esqueleto (#526).
  const {
    data: subjects,
    isLoading,
    isPlaceholderData: refreshing,
    error,
  } = useSubjects({ degreeId, year, semester })
  // El back da 404 si el grado de la URL no existe (borrado o enlace antiguo).
  const unknownDegree = degreeId != null && error instanceof ApiError && error.status === 404

  const selectedDegree = degrees?.find((degree) => degree.id === degreeId)
  const filtered = degreeId != null
  const deleteSubject = useDeleteSubject()
  // `{}` = nueva asignatura; con `subject` = editar esa.
  const [dialog, setDialog] = useState<{ subject?: SubjectDetailDto } | null>(null)

  const handleDelete = async (subject: SubjectDetailDto) => {
    if (subject.id == null) return
    try {
      await deleteSubject.mutateAsync(subject.id)
      toast.success("Asignatura eliminada.")
    } catch (error) {
      toast.error(
        error instanceof ApiError && error.status === 409
          ? "No se puede eliminar: la asignatura todavía tiene temas, PDFs o cuestionarios. Elimínalos antes."
          : "No se pudo eliminar la asignatura.",
      )
    }
  }

  return (
    <PageContainer>
      <PageHeader
        title="Asignaturas"
        intro="Las asignaturas de los grados de Matemáticas e Informática de la Universidad de Oviedo. Cada una reúne sus temas con los apuntes en PDF, los cuestionarios y los artículos del blog; filtra por grado y curso para quedarte con las tuyas."
        stats={[
          { value: allSubjects?.length, one: "asignatura", many: "asignaturas" },
          { value: degrees?.length, one: "grado", many: "grados" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <EditModeToggle />
            {editing && (
              <Button size="sm" className="cursor-pointer" onClick={() => setDialog({})}>
                <Plus className="h-4 w-4" />
                Nueva asignatura
              </Button>
            )}
          </div>
        }
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Select
          value={filtered ? String(degreeId) : ALL}
          onValueChange={(value) => setFilters({ degree: value })}
          disabled={degreesLoading}
        >
          <SelectTrigger className="w-full sm:w-88" aria-label="Grado">
            <SelectValue placeholder="Grado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos los grados</SelectItem>
            {degrees?.map((degree) => (
              <SelectItem key={degree.id} value={String(degree.id)}>
                {formatDegree(degree)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={year != null ? String(year) : ALL}
          onValueChange={(value) =>
            setFilters({ degree: String(degreeId), year: value === ALL ? undefined : Number(value), semester })
          }
          disabled={!filtered || !selectedDegree}
        >
          <SelectTrigger className="min-w-36 flex-1 sm:w-40 sm:flex-none" aria-label="Curso">
            <SelectValue placeholder="Curso" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Todos los cursos</SelectItem>
            {degreeYears(selectedDegree).map((option) => (
              <SelectItem key={option} value={String(option)}>
                {formatYearLong(option)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={semester != null ? String(semester) : ALL}
          onValueChange={(value) =>
            setFilters({ degree: String(degreeId), year, semester: value === ALL ? undefined : Number(value) })
          }
          disabled={!filtered || !selectedDegree}
        >
          <SelectTrigger className="min-w-48 flex-1 sm:w-52 sm:flex-none" aria-label="Cuatrimestre">
            <SelectValue placeholder="Cuatrimestre" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Ambos cuatrimestres</SelectItem>
            <SelectItem value="1">1.er cuatrimestre</SelectItem>
            <SelectItem value="2">2.º cuatrimestre</SelectItem>
          </SelectContent>
        </Select>
        {filtered && !unknownDegree && (
          <Button variant="ghost" size="sm" asChild className="sm:ml-auto">
            <Link href={curriculumHref(degreeId, year)}>
              <GraduationCap className="h-4 w-4" />
              Ver plan de estudios
            </Link>
          </Button>
        )}
      </div>

      {unknownDegree ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed p-6">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            El grado indicado ya no existe.
          </p>
          <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => setFilters({ degree: ALL })}>
            Ver todas las asignaturas
          </Button>
        </div>
      ) : isLoading ? (
        <div className={GRID}>
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="animate-pulse pt-6">
              <div className="h-[25px] w-20 rounded-t-lg bg-muted" />
              <div className="h-40 rounded-[0_12px_12px_12px] bg-muted" />
            </div>
          ))}
        </div>
      ) : subjects && subjects.length > 0 ? (
        // `key` por contenido: al llegar la lista filtrada se monta una rejilla nueva en vez de reordenar las
        // tarjetas de la anterior (que se verían correr por la pantalla, y cuentan como desplazamiento).
        <div
          key={`${subjects.length}:${subjects[0]?.id}:${subjects[subjects.length - 1]?.id}`}
          className={cn(GRID, refreshing && "opacity-60 transition-opacity")}
          aria-busy={refreshing}
        >
          {subjects.map((subject) => {
            return (
              <SubjectFolder
                key={subject.id}
                subjectId={subject.id}
                name={subject.name}
                href={`/asignaturas/${subject.id}`}
                bodyClassName="gap-1.5 px-4 py-3.5"
                overlay={
                  <>
                    {/* Hermanos del enlace (no hijos), así el clic no navega; en modo edición la campana deja sitio al menú. */}
                    <SubscribeButton
                      compact
                      subjectId={subject.id}
                      subjectName={subject.name}
                      className={cn("absolute top-[34px] z-10", editing ? "right-13" : "right-3")}
                    />
                    {editing && (
                      <AdminMenu
                        className="absolute right-3 top-[34px] z-10"
                        label={subject.name ?? "asignatura"}
                        onEdit={() => setDialog({ subject })}
                        onDelete={() => handleDelete(subject)}
                        deleteTitle={`¿Eliminar "${subject.name}"?`}
                        deleteDescription="Esta acción no se puede deshacer. Si la asignatura todavía tiene temas, PDFs o cuestionarios no se podrá eliminar: elimínalos antes."
                      />
                    )}
                  </>
                }
              >
                {/* El título deja sitio a los botones para que un nombre largo no quede debajo. */}
                <h2 className={cn("text-base font-semibold leading-snug", editing ? "pr-[78px]" : isAuthenticated && "pr-10")}>
                  {subject.name}
                </h2>
                {subject.description && (
                  <p className="line-clamp-2 text-[13px] leading-snug text-muted-foreground wrap-anywhere">{subject.description}</p>
                )}
                {/* Una sola colocación (la del grado elegido o del perfil primero) y «+N» con el resto en el tooltip. */}
                <PlacementBadges
                  placements={subject.placements}
                  variant="compact"
                  max={1}
                  preferDegreeId={degreeId ?? profileDegreeId}
                  className="pt-0.5"
                />
                <span className="mt-auto flex justify-end pt-2.5 text-[12.5px] font-medium text-muted-foreground transition-colors group-hover/link:text-foreground">
                  Ver asignatura →
                </span>
              </SubjectFolder>
            )
          })}
        </div>
      ) : filtered ? (
        <div className="flex flex-col items-start gap-3 rounded-xl border border-dashed p-6">
          <p className="text-sm text-muted-foreground">No hay asignaturas que coincidan con estos filtros.</p>
          <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => setFilters({ degree: ALL })}>
            Quitar filtros
          </Button>
        </div>
      ) : (
        <p className="text-muted-foreground">No hay asignaturas disponibles todavía.</p>
      )}

      <SubjectFormDialog
        open={dialog != null}
        onOpenChange={(open) => !open && setDialog(null)}
        subject={dialog?.subject}
      />
    </PageContainer>
  )
}
