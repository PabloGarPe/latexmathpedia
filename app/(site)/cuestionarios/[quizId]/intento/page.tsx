"use client"

import { useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { RotateCcw, Trophy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { ContentUnavailable } from "@/components/content-unavailable"
import { PageContainer } from "@/components/page-shell"
import { AttemptForm } from "@/components/quizzes/attempt-form"
import { AttemptReview, ScoreRing } from "@/components/quizzes/attempt-review"
import { ShareQuizButton } from "@/components/quizzes/share-quiz-button"
import { useToast } from "@/hooks/use-toast"
import { useProtectedRoute } from "@/hooks/use-protected-route"
import { useQuiz, useQuizForAttempt, useSubmitQuizAttempt } from "@/hooks/api/use-quizzes"
import type { QuizAttemptResultDto } from "@/lib/api/quizzes"
import { formatScore } from "@/lib/quiz-score"
import { reviewHref } from "@/lib/review"

export default function QuizAttemptPage() {
  const params = useParams<{ quizId: string }>()
  const quizId = Number(params.quizId)
  const toast = useToast()
  const router = useRouter()

  const { isAuthenticated, loading: authLoading } = useProtectedRoute()
  const { data: quiz, isLoading, error: quizError } = useQuizForAttempt(isAuthenticated ? quizId : null)
  // Solo para la asignatura y el tema de la cabecera (QuizForAttemptDto no los trae).
  const { data: quizDetail } = useQuiz(isAuthenticated ? quizId : null)
  const submitAttempt = useSubmitQuizAttempt(quizId)

  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [result, setResult] = useState<QuizAttemptResultDto | null>(null)

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return null
  }

  if (quizError) {
    return (
      <ContentUnavailable
        title="Este cuestionario no está disponible"
        backHref="/cuestionarios"
        backLabel="Ver cuestionarios"
      />
    )
  }

  if (isLoading || !quiz) {
    return <p className="p-8 text-muted-foreground">Cargando cuestionario...</p>
  }

  const questions = quiz.questions ?? []

  const handleSubmit = async () => {
    try {
      const submitted = await submitAttempt.mutateAsync({
        answers: Object.entries(answers).map(([questionId, selectedOptionId]) => ({
          questionId: Number(questionId),
          selectedOptionId,
        })),
      })
      setResult(submitted)
    } catch (error) {
      toast.error("No se pudo enviar el cuestionario.")
    }
  }

  // Vista de resultado: reemplaza el contenido de esta misma página, no navega a otra URL.
  if (result) {
    const total = result.totalQuestions ?? questions.length
    const correct = result.correctAnswers ?? 0
    const percentage = result.percentage ?? (total > 0 ? (correct / total) * 100 : 0)
    const isRetry = (result.attemptNumber ?? 1) > 1
    const adjustedDiffers =
      result.score != null &&
      result.adjustedScore != null &&
      Math.abs(result.score - result.adjustedScore) > 0.05

    return (
      <PageContainer className="max-w-3xl space-y-6">
        <Card className="overflow-hidden">
          <div className="bg-linear-to-br from-purple-500/20 via-fuchsia-500/10 to-transparent px-6 py-8 text-center dark:from-purple-500/30">
            <p className="text-sm text-muted-foreground">Resultado de &quot;{quiz.name}&quot;</p>
            <div className="mt-4 flex justify-center">
              <ScoreRing percentage={percentage} correct={correct} total={total} />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{Math.round(percentage)}% de aciertos</p>
          </div>
          {result.score != null && (
            <CardContent className="grid grid-cols-1 gap-3 pt-6 sm:grid-cols-3">
              <div className="rounded-lg border p-3 text-center">
                <p className="text-2xl font-bold tabular-nums">{result.score.toFixed(1)}/10</p>
                <p className="text-xs text-muted-foreground">Nota del intento</p>
              </div>
              <div className="rounded-lg border p-3 text-center">
                <p className="text-2xl font-bold tabular-nums">#{result.attemptNumber ?? 1}</p>
                <p className="text-xs text-muted-foreground">Intento</p>
              </div>
              <div className="rounded-lg border border-amber-300/60 bg-amber-50 p-3 text-center dark:border-amber-700/50 dark:bg-amber-950/30">
                <p className="flex items-center justify-center gap-1 text-2xl font-bold tabular-nums">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  {(result.adjustedScore ?? result.score).toFixed(1)}
                </p>
                <p className="text-xs text-muted-foreground">Puntuación para el ranking</p>
              </div>
              {(isRetry || adjustedDiffers) && (
                <p className="text-xs text-muted-foreground sm:col-span-3">
                  Al ser tu intento nº {result.attemptNumber}, la nota se pondera para el ranking
                  ({result.score.toFixed(1)} → {result.adjustedScore?.toFixed(1)}). Se guarda tu mejor
                  puntuación ponderada.
                </p>
              )}
            </CardContent>
          )}
        </Card>

        <div className="flex flex-wrap gap-2">
          <Button className="cursor-pointer gap-2" onClick={() => router.push(`/cuestionarios/${quizId}`)}>
            <Trophy className="h-4 w-4" />
            Ver tabla de líderes
          </Button>
          <Button variant="outline" className="cursor-pointer gap-2" onClick={() => {
              setAnswers({})
              setResult(null)
              window.scrollTo({ top: 0 })
            }}>
            <RotateCcw className="h-4 w-4" />
            Reintentar
          </Button>
          {/* Los fallos de este intento ya cuentan en el repaso. Las sin responder no son fallo. */}
          {(result.incorrectAnswers ?? 0) > 0 && quizDetail?.subject?.id != null && (
            <Button asChild variant="outline" className="gap-2">
              <Link href={reviewHref({ subjectId: quizDetail.subject.id })}>
                <RotateCcw className="h-4 w-4" />
                Repasar los fallos de {quizDetail.subject.name}
              </Link>
            </Button>
          )}
          <ShareQuizButton
            quizId={quizId}
            text={
              result.score != null
                ? `He sacado ${formatScore(result.score)}/10 en "${quiz.name}". ¿Me superas?`
                : `He acertado ${correct}/${total} en "${quiz.name}". ¿Me superas?`
            }
          />
        </div>

        <AttemptReview answers={result.answers} questions={questions} />
      </PageContainer>
    )
  }

  return (
    <AttemptForm
      title={quiz.name ?? ""}
      meta={[quizDetail?.subject?.name, quizDetail?.subjectUnit?.name].filter(Boolean).join(" · ")}
      questions={questions}
      answers={answers}
      onAnswer={(questionId, optionId) => setAnswers((prev) => ({ ...prev, [questionId]: optionId }))}
      onSubmit={handleSubmit}
      submitting={submitAttempt.isPending}
    />
  )
}
