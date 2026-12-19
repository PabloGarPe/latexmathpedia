"use client"

import { useMemo } from "react"
import Link from "next/link"
import { ArrowRight, ListChecks } from "lucide-react"
import { ActivitySummary } from "@/components/activity/activity-summary"
import { QuizActivityTable } from "@/components/activity/quiz-activity-table"
import { SubjectProgressList } from "@/components/activity/subject-progress"
import { MyLeagues } from "@/components/league/my-leagues"
import { ReviewButton } from "@/components/quizzes/review-button"
import { SimulationHistory } from "@/components/simulation/simulation-history"
import { SettingsPageHeader } from "@/components/settings/settings-page-header"
import { StudyStreakCard } from "@/components/streak/streak-card"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/contexts/auth-context"
import { useAllQuizzes, useMyQuizStats, useMyStats, usePublicQuizzes } from "@/hooks/api/use-quizzes"
import { useMySubscriptions } from "@/hooks/api/use-subscriptions"
import { activityFromStats, subjectProgress } from "@/lib/activity"
import type { QuizAttemptStatsDto } from "@/lib/api/quizzes"

// «Por asignatura» y «Tus cuestionarios» salen del resumen por cuestionario (`GET /me/quiz-stats`, #505);
// el historial de intentos de cada fila se pide al desplegarla.
function ActivityBody({ stats }: { stats?: QuizAttemptStatsDto }) {
  const { isAdmin } = useAuth()
  const quizStats = useMyQuizStats()

  // Los intentos solo traen quizId: nombre y asignatura salen del catálogo. El admin usa el
  // completo para resolver también los cuestionarios ocultos.
  const publicQuizzes = usePublicQuizzes()
  const allQuizzes = useAllQuizzes(isAdmin)
  const quizzes = isAdmin ? allQuizzes : publicQuizzes
  const quizById = useMemo(
    () => new Map((quizzes.data ?? []).filter((quiz) => quiz.id != null).map((quiz) => [quiz.id!, quiz])),
    [quizzes.data],
  )
  const subscriptions = useMySubscriptions()

  const activity = useMemo(() => activityFromStats(quizStats.data), [quizStats.data])
  const subscribed = useMemo(
    () =>
      (subscriptions.data ?? []).flatMap(({ subject }) =>
        subject?.id != null && subject.name ? [{ id: subject.id, name: subject.name }] : [],
      ),
    [subscriptions.data],
  )
  // Con el resumen sin llegar, N de M saldría mal: «Por asignatura» espera a tenerlo.
  const progress = useMemo(
    () => (quizStats.isSuccess && publicQuizzes.data ? subjectProgress(activity, publicQuizzes.data, subscribed) : []),
    [quizStats.isSuccess, publicQuizzes.data, activity, subscribed],
  )

  return (
    <>
      <StudyStreakCard />
      {stats && (
        <ActivitySummary stats={stats} quizzesDone={quizStats.isSuccess ? activity.length : null} />
      )}
      {activity.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4.5 py-3.5">
          <div className="min-w-0">
            <p className="font-medium">Repasa tus fallos</p>
            <p className="text-[13px] text-muted-foreground">
            Practica con las preguntas que más has fallado, de una asignatura o de todas. No cuenta para la clasificación, la liga ni la racha.
            </p>
          </div>
          <ReviewButton variant="default" />
        </div>
      )}
      <SubjectProgressList items={progress} />
      <MyLeagues />
      <SimulationHistory />

      <section aria-labelledby="activity-quizzes" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 id="activity-quizzes" className="text-lg font-semibold">
            Tus cuestionarios
          </h2>
          <span className="text-[13px] text-muted-foreground">
            Un cuestionario por fila; el historial de intentos, al desplegar
          </span>
        </div>

        {quizStats.isLoading ? (
          <div className="space-y-2" aria-busy="true">
            {[0, 1, 2, 3].map((key) => (
              <Skeleton key={key} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : quizStats.isError ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-8 text-center">
            <p className="text-sm text-muted-foreground">No se pudo cargar tu historial.</p>
            <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => void quizStats.refetch()}>
              Reintentar
            </Button>
          </div>
        ) : activity.length === 0 ? (
          <p className="rounded-xl border border-dashed py-8 text-center text-sm text-muted-foreground">
            Todavía no has enviado ningún cuestionario.
          </p>
        ) : (
          <QuizActivityTable rows={activity} quizById={quizById} quizzesLoading={quizzes.isLoading} />
        )}
      </section>
    </>
  )
}

function EmptyActivity() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
        <div className="rounded-full bg-purple-100 p-3 dark:bg-purple-900/40">
          <ListChecks className="h-6 w-6 text-purple-600 dark:text-purple-300" />
        </div>
        <p className="font-semibold">Aún no has hecho ningún cuestionario</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          Cuando envíes uno, aquí verás tus notas y el historial de todos tus intentos.
        </p>
        <Button asChild className="mt-2">
          <Link href="/cuestionarios">
            Explorar cuestionarios
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  )
}

export default function ProfileActivityPage() {
  const { data: stats, isLoading } = useMyStats()

  const header = (
    <SettingsPageHeader
      title="Actividad"
      description="Tus cuestionarios y cómo vas en cada asignatura. Solo lo ves tú."
    />
  )

  if (isLoading) {
    return (
      <>
        {header}
        <Skeleton className="h-64 rounded-xl" />
      </>
    )
  }

  // La racha va siempre: también cuenta abrir PDFs, así que quien aún no ha hecho cuestionarios puede tenerla.
  // Sin intentos (con 0 el back devuelve el resto de cifras a 0) no hay nada más que enseñar.
  if (stats && !stats.totalAttempts) {
    return (
      <>
        {header}
        <StudyStreakCard />
        <SimulationHistory />
        <EmptyActivity />
      </>
    )
  }

  // Si fallan las estadísticas, el historial se pinta igualmente (sin el resumen).
  return (
    <>
      {header}
      <ActivityBody stats={stats} />
    </>
  )
}
