import { CircleAlert, CircleCheck, CircleX } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { RichText } from "@/components/rich-text"
import type { AttemptQuestion } from "@/components/quizzes/attempt-form"
import { QuestionOrigin } from "@/components/quizzes/question-origin"
import type { AttemptAnswerResultDto } from "@/lib/api/quizzes"
import { studentRateLabel } from "@/lib/question-stats"
import { SCORE_TONE_TEXT, scoreTone } from "@/lib/quiz-score"
import { cn } from "@/lib/utils"

// «Revisión» de un intento o de un repaso: cada pregunta con lo que respondiste, la correcta y la
// explicación. Compartido por la pantalla de intento y la de repaso de fallos.
export function AttemptReview({
  answers,
  questions,
}: {
  answers: AttemptAnswerResultDto[] | undefined
  questions: AttemptQuestion[]
}) {
  const questionById = new Map(questions.map((question) => [question.id, question]))
  return (
    <>
      <h2 className="pt-2 text-lg font-semibold">Revisión</h2>
      {answers?.map((answer, index) => {
        const question = answer.questionId != null ? questionById.get(answer.questionId) : undefined
        if (!question) return null
        const selectedOption = question.options?.find((o) => o.id === answer.selectedOptionId)
        const correctOption = question.options?.find((o) => o.id === answer.correctOptionId)
        // «Acierta el 70 %» (#490): solo si el back lo da (10 respuestas como mínimo; un intento pasado no lo trae).
        const rateLabel = studentRateLabel(answer.successRate, answer.correct)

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
              <div className="min-w-0 flex-1">
                <QuestionOrigin question={question} />
                <div role="heading" aria-level={3} className="flex items-start gap-1.5 text-base font-medium leading-snug">
                  <span className="shrink-0">{index + 1}.</span>
                  <RichText variant="full" content={question.text ?? ""} className="min-w-0 flex-1" />
                </div>
                {rateLabel && <p className="mt-1 text-xs text-muted-foreground">{rateLabel}</p>}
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
    </>
  )
}

// Anillo de progreso con las respuestas correctas en el centro.
export function ScoreRing({ percentage, correct, total }: { percentage: number; correct: number; total: number }) {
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
