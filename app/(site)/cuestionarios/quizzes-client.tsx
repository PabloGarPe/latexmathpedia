"use client"

import { useMemo, useState } from "react"
import { PageContainer, PageHeader, PageIntro } from "@/components/page-shell"
import { QuizCard } from "@/components/quiz-card"
import { ALL_SUBJECTS, MY_SUBJECTS, QuizSubjectFilter } from "@/components/quizzes/quiz-subject-filter"
import { useAuth } from "@/contexts/auth-context"
import { usePublicQuizzes } from "@/hooks/api/use-quizzes"
import { useSubjects } from "@/hooks/api/use-subjects"
import { useMySubscriptions, useSubscribedSubjectIds } from "@/hooks/api/use-subscriptions"

export default function QuizzesPage() {
  const [subjectFilter, setSubjectFilter] = useState<string>(ALL_SUBJECTS)
  const { data: quizzes, isLoading } = usePublicQuizzes()
  const { data: subjects } = useSubjects()
  const { isAuthenticated } = useAuth()
  const { isPending: subscriptionsPending } = useMySubscriptions()
  const subscribedIds = useSubscribedSubjectIds()
  const onlyMine = subjectFilter === MY_SUBJECTS

  const filteredQuizzes = useMemo(() => {
    if (!quizzes) return []
    if (subjectFilter === ALL_SUBJECTS) return quizzes
    if (onlyMine) return quizzes.filter((quiz) => quiz.subject?.id != null && subscribedIds.has(quiz.subject.id))
    const subjectId = Number(subjectFilter)
    return quizzes.filter((quiz) => quiz.subject?.id === subjectId)
  }, [quizzes, subjectFilter, onlyMine, subscribedIds])

  return (
    <PageContainer>
      <PageHeader
        title="Cuestionarios"
        description="Practica, mide tu nivel y compite en la tabla de líderes."
        actions={
          <QuizSubjectFilter
            value={subjectFilter}
            onChange={setSubjectFilter}
            subjects={subjects}
            showMine={isAuthenticated}
          />
        }
      />
      <PageIntro>
        Cuestionarios tipo test para practicar cada tema de las asignaturas de MathTexpedia. Cada uno indica su asignatura, el tema y su dificultad (fácil, media o difícil). Puedes filtrarlos por asignatura; para hacerlos y guardar tus intentos necesitas una cuenta gratuita.
      </PageIntro>

      {isLoading || (onlyMine && subscriptionsPending) ? (
        <p className="text-muted-foreground">Cargando cuestionarios...</p>
      ) : filteredQuizzes.length > 0 ? (
        <section aria-labelledby="quiz-list-heading">
          {/* Los títulos de las tarjetas son h3: este h2 evita saltar del h1 al h3. */}
          <h2 id="quiz-list-heading" className="sr-only">
            Todos los cuestionarios
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {filteredQuizzes.map((quiz) => (
              <QuizCard key={quiz.id} quiz={quiz} />
            ))}
          </div>
        </section>
      ) : (
        <p className="text-muted-foreground">
          {onlyMine
            ? "No hay cuestionarios en tus asignaturas todavía."
            : "No hay cuestionarios disponibles todavía."}
        </p>
      )}
    </PageContainer>
  )
}
