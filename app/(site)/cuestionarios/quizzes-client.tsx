"use client"

import { useMemo, useState } from "react"
import { Search } from "lucide-react"
import { PageContainer, PageHeader } from "@/components/page-shell"
import { FlatQuizList, SubjectBlock } from "@/components/quizzes/quiz-catalog"
import { ALL_SUBJECTS, MY_SUBJECTS, QuizSubjectFilter } from "@/components/quizzes/quiz-subject-filter"
import { PROGRESS_OPTIONS, Segmented } from "@/components/quizzes/segmented"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/contexts/auth-context"
import { usePublicQuizzes, useQuizStatus } from "@/hooks/api/use-quizzes"
import { useSubjects } from "@/hooks/api/use-subjects"
import { useMySubscriptions, useSubscribedSubjectIds } from "@/hooks/api/use-subscriptions"
import {
  doneBySubject,
  filterQuizzes,
  groupBySubject,
  sortRecent,
  type ProgressFilter,
  type QuizOrder,
} from "@/lib/quiz-catalog"

const ORDER_OPTIONS: { value: QuizOrder; label: string }[] = [
  { value: "subject", label: "Por asignatura" },
  { value: "recent", label: "Recientes" },
]

export default function QuizzesPage() {
  // Todo el estado de la barra es local (no va en la URL): el servidor pinta la vista por defecto.
  const [query, setQuery] = useState("")
  const [subjectFilter, setSubjectFilter] = useState<string>(ALL_SUBJECTS)
  const [progress, setProgress] = useState<ProgressFilter>("all")
  const [order, setOrder] = useState<QuizOrder>("subject")

  const { data: quizzes, isLoading } = usePublicQuizzes()
  const { data: subjects } = useSubjects()
  const { isAuthenticated } = useAuth()
  const { isPending: subscriptionsPending } = useMySubscriptions()
  const subscribedIds = useSubscribedSubjectIds()
  const { status: quizStatus, isLoading: statusLoading, isError: statusError } = useQuizStatus(isAuthenticated)
  const onlyMine = subjectFilter === MY_SUBJECTS

  // El estado personal (provisional, hasta backend#154) solo se usa cuando ha cargado bien.
  const status = isAuthenticated && !statusLoading && !statusError ? quizStatus : undefined

  const subjectIds = useMemo(() => {
    if (subjectFilter === ALL_SUBJECTS) return null
    if (onlyMine) return subscribedIds
    return new Set([Number(subjectFilter)])
  }, [subjectFilter, onlyMine, subscribedIds])

  const filtered = useMemo(
    () => filterQuizzes(quizzes ?? [], { query, subjectIds, status, progress: status ? progress : "all" }),
    [quizzes, query, subjectIds, status, progress],
  )
  const groups = useMemo(() => (order === "subject" ? groupBySubject(filtered) : []), [filtered, order])
  const recent = useMemo(() => (order === "recent" ? sortRecent(filtered) : []), [filtered, order])
  const subjectProgress = useMemo(() => (status ? doneBySubject(quizzes ?? [], status) : undefined), [quizzes, status])

  const searching = query.trim() !== ""
  const isFiltered = searching || subjectFilter !== ALL_SUBJECTS || (status != null && progress !== "all")
  const reset = () => {
    setQuery("")
    setSubjectFilter(ALL_SUBJECTS)
    setProgress("all")
  }

  return (
    <PageContainer>
      <PageHeader
        title="Cuestionarios"
        intro="Tests para practicar cada tema, con su asignatura y su dificultad. Búscalos o fíltralos por asignatura; para hacerlos y guardar tus intentos necesitas una cuenta gratuita."
        stats={[
          { value: quizzes?.length, one: "cuestionario", many: "cuestionarios" },
          {
            value: quizzes ? new Set(quizzes.flatMap((quiz) => (quiz.subject?.id != null ? [quiz.subject.id] : []))).size : undefined,
            one: "asignatura",
            many: "asignaturas",
          },
        ]}
      />

      <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2.5">
        <div className="relative min-w-56 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar test, asignatura o tema"
            aria-label="Buscar cuestionarios"
            className="pl-9"
          />
        </div>
        <QuizSubjectFilter value={subjectFilter} onChange={setSubjectFilter} subjects={subjects} showMine={isAuthenticated} />
        {status && <Segmented label="Filtrar por estado" value={progress} onChange={setProgress} options={PROGRESS_OPTIONS} />}
        <Segmented label="Ordenar" value={order} onChange={setOrder} options={ORDER_OPTIONS} className="lg:ml-auto" />
      </div>

      {isLoading || (onlyMine && subscriptionsPending) ? (
        <p className="text-muted-foreground">Cargando cuestionarios...</p>
      ) : filtered.length > 0 ? (
        <>
          <p aria-live="polite" className="mb-4 text-sm text-muted-foreground">
            {filtered.length} {filtered.length === 1 ? "cuestionario" : "cuestionarios"}
          </p>
          {order === "subject" ? (
            <div className="space-y-9">
              {groups.map((group) => (
                <SubjectBlock key={group.id ?? "none"} group={group} progress={subjectProgress?.get(group.id)} status={status} showAll={searching} />
              ))}
            </div>
          ) : (
            <FlatQuizList quizzes={recent} status={status} />
          )}
        </>
      ) : isFiltered ? (
        <div className="space-y-3 py-6">
          <p className="text-muted-foreground">No hay cuestionarios con estos filtros.</p>
          <Button type="button" variant="outline" className="cursor-pointer" onClick={reset}>
            Quitar los filtros
          </Button>
        </div>
      ) : (
        <p className="text-muted-foreground">No hay cuestionarios disponibles todavía.</p>
      )}
    </PageContainer>
  )
}
