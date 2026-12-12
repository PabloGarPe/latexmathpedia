"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ArrowLeft, CircleCheck, Info, RefreshCw } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ContentUnavailable } from "@/components/content-unavailable"
import { PageContainer } from "@/components/page-shell"
import { AttemptForm } from "@/components/quizzes/attempt-form"
import { AttemptReview, ScoreRing } from "@/components/quizzes/attempt-review"
import { useReviewQuestions, useSubmitReview } from "@/hooks/api/use-quizzes"
import { useSubject } from "@/hooks/api/use-subjects"
import { useProtectedRoute } from "@/hooks/use-protected-route"
import { useToast } from "@/hooks/use-toast"
import type { QuizAttemptResultDto } from "@/lib/api/quizzes"
import { REVIEW_MODE_API, REVIEW_MODE_LABEL, REVIEW_NOT_COUNTED, parseReviewParams } from "@/lib/review"

// Repaso de fallos (#423): las preguntas que has respondido mal, de una asignatura o de todas,
// con la pantalla de un intento (`AttemptForm`) y su revisión (`AttemptReview`). Corregirlo no
// guarda nada: ni ranking, ni liga, ni estadísticas, ni racha.
export function ReviewClient() {
  const search = useSearchParams()
  const params = useMemo(() => parseReviewParams((key) => search.get(key)), [search])
  const toast = useToast()
  const { isAuthenticated, loading: authLoading } = useProtectedRoute()

  // Cada «Otro repaso» pide preguntas nuevas (cambia la clave de la query).
  const [round, setRound] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [result, setResult] = useState<QuizAttemptResultDto | null>(null)

  const { data: subject } = useSubject(params.subjectId)
  const review = useReviewQuestions(
    { subjectId: params.subjectId, mode: REVIEW_MODE_API[params.mode], limit: params.size },
    round,
    isAuthenticated,
  )
  const submitReview = useSubmitReview()

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    )
  }
  if (!isAuthenticated) return null

  const subjectName = params.subjectId == null ? null : (subject?.name ?? null)
  const scopeLabel = params.subjectId == null ? "Todas las asignaturas" : (subjectName ?? "Asignatura")
  const backHref = params.subjectId == null ? "/perfil/actividad" : `/asignaturas/${params.subjectId}`
  const backLabel = params.subjectId == null ? "Volver a Actividad" : "Volver a la asignatura"

  if (review.error) {
    return (
      <ContentUnavailable
        title="No se pudo cargar el repaso"
        description="Inténtalo de nuevo en un momento."
        backHref={backHref}
        backLabel={backLabel}
      />
    )
  }

  if (review.isLoading || !review.data) {
    return <p className="p-8 text-muted-foreground">Preparando tu repaso...</p>
  }

  const questions = review.data

  // Sin fallos no hay nada que repasar: mejor decirlo que enseñar una pantalla de intento vacía.
  if (questions.length === 0) {
    return (
      <PageContainer className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300">
          <CircleCheck className="h-7 w-7" />
        </div>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold">
            No tienes fallos que repasar{params.subjectId == null ? "" : ` en ${subjectName ?? "esta asignatura"}`}
          </h1>
          <p className="max-w-md text-sm text-muted-foreground">
            Aquí salen las preguntas que has respondido mal en los cuestionarios. Haz alguno y vuelve.
          </p>
        </div>
        <Button asChild>
          <Link href={params.subjectId == null ? "/cuestionarios" : `/asignaturas/${params.subjectId}`}>
            {params.subjectId == null ? "Ver cuestionarios" : "Ver sus cuestionarios"}
          </Link>
        </Button>
      </PageContainer>
    )
  }

  const handleSubmit = async () => {
    try {
      const submitted = await submitReview.mutateAsync({
        answers: Object.entries(answers).map(([questionId, selectedOptionId]) => ({
          questionId: Number(questionId),
          selectedOptionId,
        })),
      })
      setResult(submitted)
      window.scrollTo({ top: 0 })
    } catch {
      toast.error("No se pudo corregir el repaso.")
    }
  }

  const anotherReview = () => {
    setAnswers({})
    setResult(null)
    setRound((value) => value + 1)
    window.scrollTo({ top: 0 })
  }

  if (result) {
    const total = result.totalQuestions ?? questions.length
    const correct = result.correctAnswers ?? 0
    const percentage = result.percentage ?? (total > 0 ? (correct / total) * 100 : 0)

    return (
      <PageContainer className="max-w-3xl space-y-6">
        <Card className="overflow-hidden">
          <div className="bg-linear-to-br from-purple-500/20 via-fuchsia-500/10 to-transparent px-6 py-8 text-center dark:from-purple-500/30">
            <h1 className="text-sm font-normal text-muted-foreground">Repaso de fallos · {scopeLabel}</h1>
            <div className="mt-4 flex justify-center">
              <ScoreRing percentage={percentage} correct={correct} total={total} />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{Math.round(percentage)}% de aciertos</p>
          </div>
          {result.score != null && (
            <CardContent className="pt-6">
              <div className="mx-auto max-w-48 rounded-lg border p-3 text-center">
                <p className="text-2xl font-bold tabular-nums">{result.score.toFixed(1)}/10</p>
                <p className="text-xs text-muted-foreground">Nota del repaso</p>
              </div>
            </CardContent>
          )}
        </Card>

        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>{REVIEW_NOT_COUNTED}</AlertDescription>
        </Alert>

        <div className="flex flex-wrap gap-2">
          <Button className="cursor-pointer gap-2" onClick={anotherReview}>
            <RefreshCw className="h-4 w-4" />
            Otro repaso
          </Button>
          <Button asChild variant="outline" className="gap-2">
            <Link href={backHref}>
              <ArrowLeft className="h-4 w-4" />
              {backLabel}
            </Link>
          </Button>
        </div>

        <AttemptReview answers={result.answers} questions={questions} />
      </PageContainer>
    )
  }

  return (
    <AttemptForm
      key={round}
      title={`Repaso de fallos · ${scopeLabel}`}
      meta={REVIEW_MODE_LABEL[params.mode]}
      questions={questions}
      answers={answers}
      onAnswer={(questionId, optionId) => setAnswers((prev) => ({ ...prev, [questionId]: optionId }))}
      onSubmit={handleSubmit}
      submitting={submitReview.isPending}
    />
  )
}
