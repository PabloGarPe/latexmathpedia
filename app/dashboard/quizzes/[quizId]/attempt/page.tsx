"use client"

import { useEffect, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import { ChevronLeft, ChevronRight, CircleAlert, CircleCheck, CircleX, Flag, LayoutGrid, RotateCcw, Trophy } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { ConfirmDialog } from "@/components/admin/confirm-dialog"
import { ContentUnavailable } from "@/components/content-unavailable"
import { RichText } from "@/components/rich-text"
import { PageContainer } from "@/components/page-shell"
import { QuestionNavigator } from "@/components/quizzes/question-navigator"
import { ShareQuizButton } from "@/components/quizzes/share-quiz-button"
import { Progress } from "@/components/ui/progress"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { useToast } from "@/hooks/use-toast"
import { useProtectedRoute } from "@/hooks/use-protected-route"
import { useQuiz, useQuizForAttempt, useSubmitQuizAttempt } from "@/hooks/api/use-quizzes"
import type { QuizAttemptResultDto, QuizForAttemptDto } from "@/lib/api/quizzes"
import { SCORE_TONE_TEXT, formatScore, scoreTone } from "@/lib/quiz-score"
import { cn } from "@/lib/utils"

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
        backHref="/dashboard/quizzes"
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
    const questionById = new Map(questions.map((question) => [question.id, question]))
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
          <Button className="cursor-pointer gap-2" onClick={() => router.push(`/dashboard/quizzes/${quizId}`)}>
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
          <ShareQuizButton
            quizId={quizId}
            text={
              result.score != null
                ? `He sacado ${formatScore(result.score)}/10 en "${quiz.name}". ¿Me superas?`
                : `He acertado ${correct}/${total} en "${quiz.name}". ¿Me superas?`
            }
          />
        </div>

        <h2 className="pt-2 text-lg font-semibold">Revisión</h2>
        {result.answers?.map((answer, index) => {
          const question = answer.questionId != null ? questionById.get(answer.questionId) : undefined
          if (!question) return null
          const selectedOption = question.options?.find((o) => o.id === answer.selectedOptionId)
          const correctOption = question.options?.find((o) => o.id === answer.correctOptionId)

          return (
            <Card
              key={question.id}
              className={cn(
                "border-l-4",
                answer.correct ? "border-l-green-500" : "border-l-red-500",
              )}
            >
              <CardHeader className="flex flex-row items-start gap-2 space-y-0">
                {answer.correct ? (
                  <CircleCheck className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
                ) : (
                  <CircleX className="h-5 w-5 text-destructive mt-0.5 shrink-0" />
                )}
                {/* No es un CardTitle (<h3>): el enunciado puede traer párrafos, listas o fórmulas en bloque. */}
                <div role="heading" aria-level={3} className="flex min-w-0 flex-1 items-start gap-1.5 text-base font-medium leading-snug">
                  <span className="shrink-0">{index + 1}.</span>
                  <RichText variant="full" content={question.text ?? ""} className="min-w-0 flex-1" />
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex gap-1.5">
                  <span className="shrink-0">Tu respuesta:</span>
                  {selectedOption ? (
                    <RichText
                      variant="compact"
                      content={selectedOption.text ?? ""}
                      className={cn("min-w-0 flex-1", answer.correct ? "text-green-600" : "text-destructive")}
                    />
                  ) : (
                    <span className="text-destructive">Sin responder</span>
                  )}
                </div>
                {!answer.correct && correctOption && (
                  <div className="flex gap-1.5">
                    <span className="shrink-0">Respuesta correcta:</span>
                    <RichText variant="compact" content={correctOption.text ?? ""} className="min-w-0 flex-1 text-green-600" />
                  </div>
                )}
                {answer.explanation && (
                  <Alert>
                    <CircleAlert className="h-4 w-4" />
                    <AlertTitle>Explicación</AlertTitle>
                    <AlertDescription>
                      <RichText variant="full" content={answer.explanation} className="w-full" />
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          )
        })}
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

type AttemptQuestion = NonNullable<QuizForAttemptDto["questions"]>[number]

type AttemptFormProps = {
  title: string
  // "Asignatura · Tema" (vacío mientras carga la ficha).
  meta: string
  questions: AttemptQuestion[]
  answers: Record<number, number>
  onAnswer: (questionId: number, optionId: number) => void
  onSubmit: () => void
  submitting: boolean
}

// Respuesta del intento. Escritorio: todas las preguntas en scroll, con la rejilla de navegación
// fija al lado. Móvil: una pregunta por pantalla y barra inferior (anterior, rejilla, siguiente,
// entregar). La cabecera con el progreso y "Entregar" queda siempre visible.
function AttemptForm({ title, meta, questions, answers, onAnswer, onSubmit, submitting }: AttemptFormProps) {
  const [current, setCurrent] = useState(0)
  const [flagged, setFlagged] = useState<Set<number>>(() => new Set())
  const [gridOpen, setGridOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const scrollToIndex = useRef<number | null>(null)

  const total = questions.length
  const answeredCount = questions.filter((q) => q.id != null && answers[q.id] != null).length
  const unanswered = total - answeredCount
  const progress = total > 0 ? (answeredCount / total) * 100 : 0
  const isAnswered = (index: number) => {
    const id = questions[index]?.id
    return id != null && answers[id] != null
  }
  const isFlagged = (index: number) => {
    const id = questions[index]?.id
    return id != null && flagged.has(id)
  }

  // La pregunta "actual" es la que ocupa la franja superior de la pantalla. En móvil solo se ve
  // una, así que coincide con la elegida.
  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>("[data-question-index]")
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting)
        if (visible.length === 0 || scrollToIndex.current != null) return
        setCurrent(Number((visible[0].target as HTMLElement).dataset.questionIndex))
      },
      { rootMargin: "-30% 0px -60% 0px" },
    )
    elements.forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [total])

  // Tras cambiar de pregunta desde la rejilla o las flechas: en móvil la pregunta acaba de
  // mostrarse, así que se desplaza después de pintar.
  useEffect(() => {
    const target = scrollToIndex.current
    if (target == null) return
    document.querySelector(`[data-question-index="${target}"]`)?.scrollIntoView({ block: "start" })
    const id = window.setTimeout(() => {
      scrollToIndex.current = null
    }, 100)
    return () => window.clearTimeout(id)
  }, [current])

  const goTo = (index: number) => {
    const next = Math.min(Math.max(index, 0), total - 1)
    scrollToIndex.current = next
    setGridOpen(false)
    if (next === current) {
      document.querySelector(`[data-question-index="${next}"]`)?.scrollIntoView({ block: "start" })
      scrollToIndex.current = null
    } else {
      setCurrent(next)
    }
  }

  const toggleFlag = (questionId: number) =>
    setFlagged((prev) => {
      const next = new Set(prev)
      if (next.has(questionId)) next.delete(questionId)
      else next.add(questionId)
      return next
    })

  const requestSubmit = () => {
    if (unanswered > 0) setConfirmOpen(true)
    else onSubmit()
  }

  const navigator = (
    <QuestionNavigator
      total={total}
      isAnswered={isAnswered}
      isFlagged={isFlagged}
      current={current}
      onSelect={goTo}
    />
  )

  return (
    <PageContainer className="max-w-5xl pb-28 md:pb-8">
      <div className="sticky top-(--header-height) z-20 -mx-8 -mt-8 mb-6 border-b bg-background/95 px-8 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-bold sm:text-xl">{title}</h1>
            <p className="truncate text-xs text-muted-foreground">
              {[meta, `${total} ${total === 1 ? "pregunta" : "preguntas"}`].filter(Boolean).join(" · ")}
            </p>
          </div>
          <Sheet open={gridOpen} onOpenChange={setGridOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="sm" className="hidden cursor-pointer gap-1.5 tabular-nums md:inline-flex lg:hidden">
                <LayoutGrid className="h-4 w-4" />
                {answeredCount}/{total}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[80vh] overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Preguntas</SheetTitle>
                <SheetDescription>
                  {answeredCount} de {total} respondidas
                </SheetDescription>
              </SheetHeader>
              <div className="px-4 pb-6">{navigator}</div>
            </SheetContent>
          </Sheet>
          <span className="hidden shrink-0 text-sm font-medium tabular-nums text-muted-foreground lg:inline">
            {answeredCount}/{total}
          </span>
          <Button
            className="hidden cursor-pointer md:inline-flex"
            onClick={requestSubmit}
            disabled={submitting || answeredCount === 0}
          >
            {submitting ? "Enviando..." : "Entregar"}
          </Button>
        </div>
        <Progress value={progress} className="mt-2 h-1.5 bg-purple-500/20 [&>div]:bg-purple-500" />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_14rem]">
        <div className="space-y-4">
          {questions.map((question, index) => {
            const questionId = question.id
            const isFlaggedQuestion = questionId != null && flagged.has(questionId)
            return (
              <Card
                key={questionId ?? index}
                data-question-index={index}
                className={cn("scroll-mt-40 overflow-hidden", index !== current && "max-md:hidden")}
              >
                <CardHeader className="flex flex-row items-start gap-3 space-y-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-800 dark:bg-purple-500/15 dark:text-purple-300">
                    {index + 1}
                  </span>
                  {/* No es un CardTitle (<h3>): el enunciado puede traer párrafos, listas o fórmulas en bloque. */}
                  <div role="heading" aria-level={3} className="min-w-0 flex-1 pt-0.5 text-base font-medium leading-snug">
                    <RichText variant="full" content={question.text ?? ""} />
                  </div>
                  {questionId != null && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className={cn(
                        "-mr-2 -mt-1 h-8 w-8 shrink-0 cursor-pointer",
                        isFlaggedQuestion ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground",
                      )}
                      aria-pressed={isFlaggedQuestion}
                      aria-label="Marcar para revisar"
                      title={isFlaggedQuestion ? "Quitar la marca" : "Marcar para revisar"}
                      onClick={() => toggleFlag(questionId)}
                    >
                      <Flag className={cn("h-4 w-4", isFlaggedQuestion && "fill-current")} />
                    </Button>
                  )}
                </CardHeader>
                <CardContent>
                  <RadioGroup
                    className="gap-2"
                    // "" (y no undefined) = controlado desde el principio, sin ninguna opción marcada.
                    value={questionId != null && answers[questionId] != null ? String(answers[questionId]) : ""}
                    onValueChange={(value) => {
                      if (questionId == null) return
                      onAnswer(questionId, Number(value))
                    }}
                  >
                    {question.options?.map((option, optionIndex) => (
                      <Label
                        key={option.id}
                        htmlFor={`option-${option.id}`}
                        className="flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 font-normal transition-colors hover:bg-muted/60 has-data-[state=checked]:border-purple-500 has-data-[state=checked]:bg-purple-500/10"
                      >
                        <RadioGroupItem value={String(option.id)} id={`option-${option.id}`} />
                        <span className="w-4 shrink-0 text-xs font-semibold text-muted-foreground">
                          {String.fromCharCode(65 + optionIndex)}
                        </span>
                        {/* leading-snug: el Label trae leading-none y una opción larga o con fórmulas se apelmazaría. */}
                        <RichText
                          variant="compact"
                          interactive={false}
                          content={option.text ?? ""}
                          className="min-w-0 flex-1 leading-snug"
                        />
                      </Label>
                    ))}
                  </RadioGroup>
                </CardContent>
              </Card>
            )
          })}

          <Button
            size="lg"
            className="hidden w-full cursor-pointer md:inline-flex"
            onClick={requestSubmit}
            disabled={submitting || answeredCount === 0}
          >
            {submitting
              ? "Enviando..."
              : unanswered > 0
                ? `Entregar (${unanswered} sin responder)`
                : "Entregar"}
          </Button>
        </div>

        <aside className="sticky top-[calc(var(--header-height)+6.5rem)] hidden rounded-xl border p-4 lg:block">
          <h2 className="mb-3 text-sm font-semibold">Preguntas</h2>
          {navigator}
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur md:hidden">
        <Button
          variant="outline"
          size="icon"
          className="cursor-pointer"
          aria-label="Pregunta anterior"
          disabled={current === 0}
          onClick={() => goTo(current - 1)}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          className="flex-1 cursor-pointer gap-1.5 tabular-nums"
          aria-label={`Pregunta ${current + 1} de ${total}. Ver todas`}
          onClick={() => setGridOpen(true)}
        >
          <LayoutGrid className="h-4 w-4" />
          {current + 1} / {total}
        </Button>
        <Button
          variant="outline"
          size="icon"
          className="cursor-pointer"
          aria-label="Pregunta siguiente"
          disabled={current >= total - 1}
          onClick={() => goTo(current + 1)}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
        <Button className="cursor-pointer" onClick={requestSubmit} disabled={submitting || answeredCount === 0}>
          {submitting ? "Enviando..." : "Entregar"}
        </Button>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Te ${unanswered === 1 ? "queda 1 pregunta" : `quedan ${unanswered} preguntas`} sin responder`}
        description="Las preguntas sin responder cuentan como fallos. ¿Quieres entregar igualmente?"
        confirmLabel="Entregar"
        variant="default"
        onConfirm={() => {
          setConfirmOpen(false)
          onSubmit()
        }}
      />
    </PageContainer>
  )
}

// Anillo de progreso con las respuestas correctas en el centro.
function ScoreRing({ percentage, correct, total }: { percentage: number; correct: number; total: number }) {
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - Math.min(Math.max(percentage, 0), 100) / 100)
  const color = SCORE_TONE_TEXT[scoreTone(percentage)]

  return (
    <div className="relative h-36 w-36">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
        <circle cx="64" cy="64" r={radius} fill="none" strokeWidth="10" className="stroke-muted" />
        <circle
          cx="64"
          cy="64"
          r={radius}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={cn("stroke-current transition-all duration-1000", color)}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-bold tabular-nums">
          {correct}/{total}
        </span>
        <span className="text-xs text-muted-foreground">aciertos</span>
      </div>
    </div>
  )
}
