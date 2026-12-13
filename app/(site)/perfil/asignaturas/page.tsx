"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { GraduationCap, Plus, RefreshCw, Search } from "lucide-react"
import { SettingsPageHeader } from "@/components/settings/settings-page-header"
import { RouteProgressLine } from "@/components/subjects/study-path"
import { CourseSubscribeButton } from "@/components/subscriptions/course-subscribe-button"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/contexts/auth-context"
import { useMe } from "@/hooks/api/use-profile"
import { usePdfs } from "@/hooks/api/use-pdfs"
import { usePublicQuizzes } from "@/hooks/api/use-quizzes"
import { useSubjects } from "@/hooks/api/use-subjects"
import { useMyRoutes } from "@/hooks/api/use-study-path"
import {
  useMyCourseSubscriptions,
  useMySubscriptions,
  useToggleSubscription,
} from "@/hooks/api/use-subscriptions"
import { useToast } from "@/hooks/use-toast"
import type { SubjectDetailDto } from "@/lib/api/subjects"
import { curriculumHref, formatSemesterLong, formatYearLong } from "@/lib/degrees"
import { normalizeForSearch } from "@/lib/pdf-search"
import { degreeShortName, groupSubscribed, subscribedMeta } from "@/lib/profile"
import { subjectCounts } from "@/lib/subject-stats"
import type { RouteSummary } from "@/lib/study-path"
import { getSubjectTheme } from "@/lib/subject-theme"

const SEARCH_RESULTS_LIMIT = 8
const SUGGESTIONS_LIMIT = 8

// Una tarjeta por cada curso al que está suscrito: lo que reciben solas son las asignaturas que
// se coloquen en él después. Sin ninguno, o si la lista falla (modo mock, 401), no se pinta nada.
function CourseCards() {
  const { data } = useMyCourseSubscriptions()
  if (!data || data.length === 0) return null

  return (
    <>
      {data.map((course) => {
        const degree = course.degree
        if (degree?.id == null || course.year == null) return null
        // semester null = año entero (cualquier cuatrimestre y las anuales).
        const when =
          course.semester == null
            ? formatYearLong(course.year)
            : `${formatYearLong(course.year)} · ${formatSemesterLong(course.semester)}`
        return (
          <section
            key={`${degree.id}-${course.year}-${course.semester ?? "all"}`}
            className="flex flex-wrap items-center gap-3.5 rounded-xl border px-4.5 py-4"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-muted" aria-hidden>
              <GraduationCap className="size-4.5" />
            </span>
            <div className="min-w-60 flex-1 space-y-0.5">
              <h2 className="font-semibold">
                <Link href={curriculumHref(degree.id, course.year)} className="hover:underline">
                  Suscrito a {when} de {degreeShortName(degree.name ?? "")}
                </Link>
              </h2>
              <p className="text-[13px] leading-snug text-muted-foreground">
                Las asignaturas que se añadan a este curso se suscriben solas.
              </p>
            </div>
            <CourseSubscribeButton
              degreeId={degree.id}
              year={course.year}
              semester={course.semester ?? undefined}
              size="default"
              variant="outline"
              subscribedLabel="Dejar el curso"
              subscribedIcon={null}
            />
          </section>
        )
      })}
    </>
  )
}

function SubjectDot({ subjectId }: { subjectId: number }) {
  return <span aria-hidden className={`size-2.5 shrink-0 rounded-full ${getSubjectTheme(subjectId).accent}`} />
}

// Sin suscripciones: invita a suscribirse al curso del perfil o, si no hay, a elegir grado.
function EmptyState({ degree, year }: { degree: { id: number; name: string } | null; year: number | null }) {
  return (
    <section className="flex flex-col items-center gap-3 rounded-xl border px-5 py-8 text-center">
      <p className="font-semibold">Todavía no sigues ninguna asignatura</p>
      {degree && year != null ? (
        <>
          <p className="max-w-md text-sm text-muted-foreground">
            Suscríbete a {formatYearLong(year)} de {degreeShortName(degree.name)} y recibirás lo nuevo de todas
            sus asignaturas.
          </p>
          <CourseSubscribeButton degreeId={degree.id} year={year} size="default" label="Suscribirme al curso" />
        </>
      ) : (
        <>
          <p className="max-w-md text-sm text-muted-foreground">
            Elige tu grado y tu curso en el perfil para suscribirte a sus asignaturas con un clic, o añade
            asignaturas sueltas aquí debajo.
          </p>
          <Button asChild variant="outline">
            <Link href="/perfil">Elige tu grado</Link>
          </Button>
        </>
      )}
    </section>
  )
}

function AddButton({ subject, pending, onAdd }: { subject: SubjectDetailDto; pending: boolean; onAdd: () => void }) {
  return (
    <button
      type="button"
      disabled={pending}
      onClick={onAdd}
      className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[10px] border border-dashed px-3 text-left text-sm transition-colors hover:bg-accent/50 disabled:cursor-default disabled:opacity-60"
    >
      <span aria-hidden className={`size-2 shrink-0 rounded-full ${getSubjectTheme(subject.id).accent}`} />
      <span className="min-w-0 flex-1">{subject.name}</span>
      <Plus aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <span className="sr-only">Añadir {subject.name}</span>
    </button>
  )
}

// Buscador por nombre sobre todas las asignaturas y, debajo, sugerencias del curso anterior del
// grado del perfil (lo que probablemente falta por repasar).
function AddSubjects({
  catalog,
  subscribedIds,
  degreeId,
  degreeName,
  year,
  pendingId,
  onAdd,
}: {
  catalog: SubjectDetailDto[] | undefined
  subscribedIds: Set<number>
  degreeId: number | null
  degreeName: string | null
  year: number | null
  pendingId: number | undefined
  onAdd: (subject: SubjectDetailDto) => void
}) {
  const [query, setQuery] = useState("")
  const tokens = useMemo(() => normalizeForSearch(query.trim()).split(/\s+/).filter(Boolean), [query])

  const available = useMemo(
    () => (catalog ?? []).filter((subject) => subject.id != null && !subscribedIds.has(subject.id)),
    [catalog, subscribedIds],
  )

  const results = useMemo(() => {
    if (tokens.length === 0) return []
    return available
      .filter((subject) => {
        const name = normalizeForSearch(subject.name ?? "")
        return tokens.every((token) => name.includes(token))
      })
      .sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "", "es"))
      .slice(0, SEARCH_RESULTS_LIMIT)
  }, [available, tokens])

  // Curso anterior al del perfil; en 1.º, el propio 1.º.
  const suggestedYear = year != null ? Math.max(1, year - 1) : null
  const suggestions = useMemo(() => {
    if (degreeId == null || suggestedYear == null) return []
    return available
      .filter((subject) =>
        subject.placements?.some((placement) => placement.degreeId === degreeId && placement.year === suggestedYear),
      )
      .sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "", "es"))
      .slice(0, SUGGESTIONS_LIMIT)
  }, [available, degreeId, suggestedYear])

  return (
    <section className="space-y-3 rounded-xl border p-4.5">
      <h2 className="font-semibold">Añadir asignaturas</h2>
      <div className="space-y-1.5">
        <Label htmlFor="add-subject-search" className="sr-only">
          Buscar asignatura
        </Label>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="add-subject-search"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Busca por nombre, de cualquier grado"
            className="h-10.5 pl-9"
          />
        </div>
        {tokens.length > 0 && (
          <div aria-live="polite">
            {results.length > 0 ? (
              <div className="grid gap-2 pt-1 sm:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))]">
                {results.map((subject) => (
                  <AddButton
                    key={subject.id}
                    subject={subject}
                    pending={pendingId === subject.id}
                    onAdd={() => onAdd(subject)}
                  />
                ))}
              </div>
            ) : (
              <p className="pt-1 text-sm text-muted-foreground">
                {catalog ? "Ninguna asignatura nueva coincide con esa búsqueda." : "Cargando asignaturas…"}
              </p>
            )}
          </div>
        )}
      </div>

      {suggestions.length > 0 && suggestedYear != null && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            Sugeridas: {formatYearLong(suggestedYear)} de {degreeShortName(degreeName ?? "")}
          </p>
          <div className="grid gap-2 sm:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))]">
            {suggestions.map((subject) => (
              <AddButton
                key={subject.id}
                subject={subject}
                pending={pendingId === subject.id}
                onAdd={() => onAdd(subject)}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}

export default function ProfileSubjectsPage() {
  const toast = useToast()
  const { isAuthenticated } = useAuth()
  const { data: me, isLoading: meLoading } = useMe(isAuthenticated)
  const subscriptions = useMySubscriptions()
  const catalog = useSubjects()
  const pdfs = usePdfs()
  const quizzes = usePublicQuizzes()
  const toggle = useToggleSubscription()
  // «Sigue tu ruta» (#391): progreso de la ruta de cada asignatura que tenga una. Si falla, no se enseña.
  const routes = useMyRoutes()
  // Id de la asignatura cuya alta o baja está en curso, para deshabilitar solo ese botón.
  const pendingId = toggle.isPending ? toggle.variables?.subjectId : undefined

  const degree = me?.degree?.id != null && me.degree.name ? { id: me.degree.id, name: me.degree.name } : null
  const year = me?.currentYear ?? null

  const subscribed = useMemo(
    () =>
      (subscriptions.data ?? []).flatMap(({ subject }) =>
        subject?.id != null && subject.name ? [{ id: subject.id, name: subject.name }] : [],
      ),
    [subscriptions.data],
  )
  const subscribedIds = useMemo(() => new Set(subscribed.map((subject) => subject.id)), [subscribed])
  const counts = useMemo(
    () => (pdfs.data && quizzes.data ? subjectCounts(pdfs.data, quizzes.data) : undefined),
    [pdfs.data, quizzes.data],
  )
  const groups = useMemo(
    () => groupSubscribed(subscribed, catalog.data, degree?.id ?? null, counts),
    [subscribed, catalog.data, degree?.id, counts],
  )

  const handleUnsubscribe = (subjectId: number, name: string) =>
    toggle.mutate(
      { subjectId, subscribed: false },
      {
        onSuccess: () => toast.success(`Te has dado de baja de ${name}.`),
        onError: () => toast.error("No se pudo cancelar la suscripción. Inténtalo de nuevo."),
      },
    )

  const handleAdd = (subject: SubjectDetailDto) => {
    if (subject.id == null) return
    toggle.mutate(
      { subjectId: subject.id, subscribed: true },
      {
        onSuccess: () => toast.success(`Te has suscrito a ${subject.name}.`),
        onError: () => toast.error("No se pudo completar la suscripción. Inténtalo de nuevo."),
      },
    )
  }

  const loading = subscriptions.isLoading || meLoading || (degree != null && catalog.isLoading)

  return (
    <>
      <SettingsPageHeader
        title="Mis asignaturas"
        description="Salen en la barra lateral, en tu portada y en los avisos de «Solo mis asignaturas»."
      />

      <CourseCards />

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : subscriptions.isError ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border py-8 text-center">
          <p className="text-sm text-muted-foreground">No se pudieron cargar tus asignaturas.</p>
          <Button
            variant="outline"
            size="sm"
            className="cursor-pointer"
            disabled={subscriptions.isRefetching}
            onClick={() => void subscriptions.refetch()}
          >
            <RefreshCw className="h-4 w-4" />
            Reintentar
          </Button>
        </div>
      ) : subscribed.length === 0 ? (
        <EmptyState degree={degree} year={year} />
      ) : (
        groups.map((group) => (
          <section key={group.year ?? "otras"} className="rounded-xl border">
            <h2 className="border-b px-4.5 py-3.5 text-[15px] font-semibold">
              {group.year != null && degree
                ? `${formatYearLong(group.year)} · ${degree.name}`
                : degree
                  ? "Otras asignaturas"
                  : "Tus asignaturas"}
            </h2>
            <ul>
              {group.subjects.map((subject) => (
                <li key={subject.id} className="flex items-center gap-3 border-b px-4.5 py-2.5 last:border-b-0">
                  <SubjectDot subjectId={subject.id} />
                  <div className="min-w-0 flex-1 space-y-1">
                    <Link href={`/asignaturas/${subject.id}`} className="block space-y-px">
                      <span className="block font-medium">{subject.name}</span>
                      {subscribedMeta(subject) && (
                        <span className="block text-xs text-muted-foreground">{subscribedMeta(subject)}</span>
                      )}
                    </Link>
                    {routes.has(subject.id) && <RouteProgressLine route={routes.get(subject.id) as RouteSummary} />}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-h-9 cursor-pointer text-muted-foreground"
                    aria-label={`Quitar ${subject.name}`}
                    disabled={pendingId === subject.id}
                    onClick={() => handleUnsubscribe(subject.id, subject.name)}
                  >
                    Quitar
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}

      <AddSubjects
        catalog={catalog.data}
        subscribedIds={subscribedIds}
        degreeId={degree?.id ?? null}
        degreeName={degree?.name ?? null}
        year={year}
        pendingId={pendingId}
        onAdd={handleAdd}
      />
    </>
  )
}
