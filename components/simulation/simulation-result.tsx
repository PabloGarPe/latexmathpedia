"use client"

import Link from "next/link"
import { ArrowLeft, Clock, Info, RefreshCw, TriangleAlert } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { AttemptReview, ScoreRing } from "@/components/quizzes/attempt-review"
import { useSubjectPdfs, useSubjectQuizzes } from "@/hooks/api/use-subjects"
import type { QuestionForAttemptDto } from "@/lib/api/quizzes"
import type { SimulationResultDto, SimulationTopicResultDto } from "@/lib/api/simulations"
import { SCORE_TONE_TEXT, formatScore, scoreTone } from "@/lib/quiz-score"
import {
  SIMULATION_NOT_COUNTED,
  materialOfUnit,
  topicName,
  topicRate,
  unitHref,
  weakestTopics,
} from "@/lib/simulation"
import { cn } from "@/lib/utils"

function TopicBar({ topic }: { topic: SimulationTopicResultDto }) {
  const rate = topicRate(topic) ?? 0
  const total = topic.totalQuestions ?? 0
  const tone = scoreTone(rate)
  return (
    <li className="space-y-1">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 truncate font-medium">{topicName(topic)}</span>
        <span className="shrink-0 tabular-nums text-muted-foreground">
          {topic.correctAnswers ?? 0} de {total}
          <span className={cn("ml-2 font-semibold", SCORE_TONE_TEXT[tone])}>{Math.round(rate)} %</span>
        </span>
      </div>
      <div
        role="img"
        aria-label={`${Math.round(rate)} % de aciertos en ${topicName(topic)}`}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn("h-full rounded-full", tone === "good" ? "bg-green-500" : tone === "fair" ? "bg-amber-500" : "bg-red-500")}
          style={{ width: `${rate}%` }}
        />
      </div>
    </li>
  )
}

// Los temas más flojos con enlace a su tema y a lo mejor de su material.
function WeakTopics({ subjectId, topics }: { subjectId: number; topics: SimulationTopicResultDto[] | undefined }) {
  const weak = weakestTopics(topics)
  const pdfs = useSubjectPdfs(subjectId)
  const quizzes = useSubjectQuizzes(subjectId, true)
  if (weak.length === 0) return null

  return (
    <section aria-labelledby="sim-weak" className="space-y-3">
      <h2 id="sim-weak" className="text-lg font-semibold">
        Para repasar
      </h2>
      <ul className="space-y-3">
        {weak.map(({ topic, rate }) => {
          const unitId = topic.subjectUnitId as number
          const material = materialOfUnit(unitId, pdfs.data, quizzes.data)
          return (
            <li key={unitId} className="rounded-xl border p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-medium">{topicName(topic)}</p>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {topic.correctAnswers ?? 0} de {topic.totalQuestions ?? 0} · {Math.round(rate)} %
                </span>
              </div>
              <ul className="mt-2 space-y-1 text-sm">
                {material.pdfs.map((pdf) => (
                  <li key={`pdf-${pdf.id}`}>
                    <Link href={`/apuntes/${pdf.id}`} className="text-purple-700 underline underline-offset-2 hover:text-purple-900 dark:text-purple-300 dark:hover:text-purple-200">
                      Apuntes: {pdf.name}
                    </Link>
                  </li>
                ))}
                {material.quizzes.map((quiz) => (
                  <li key={`quiz-${quiz.id}`}>
                    <Link href={`/cuestionarios/${quiz.id}`} className="text-purple-700 underline underline-offset-2 hover:text-purple-900 dark:text-purple-300 dark:hover:text-purple-200">
                      Cuestionario: {quiz.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href={unitHref(subjectId, unitId)}
                className="mt-2 inline-block text-sm font-medium text-purple-700 underline underline-offset-2 hover:text-purple-900 dark:text-purple-300 dark:hover:text-purple-200"
              >
                Ver el tema
                {material.pdfTotal + material.quizTotal > material.pdfs.length + material.quizzes.length
                  ? ` (${material.pdfTotal} ${material.pdfTotal === 1 ? "apunte" : "apuntes"} y ${material.quizTotal} ${material.quizTotal === 1 ? "cuestionario" : "cuestionarios"})`
                  : ""}
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

// Resultado del simulacro: nota, aciertos por tema, temas a repasar y corrección con explicaciones.
export function SimulationResult({
  subjectId,
  subjectName,
  result,
  questions,
  onAnother,
}: {
  subjectId: number
  subjectName: string
  result: SimulationResultDto
  questions: QuestionForAttemptDto[]
  onAnother: () => void
}) {
  const total = result.totalQuestions ?? questions.length
  const correct = result.correctAnswers ?? 0
  const percentage = result.percentage ?? (total > 0 ? (correct / total) * 100 : 0)
  const topics = result.topics ?? []

  return (
    <div className="space-y-6">
      <Card className="overflow-hidden">
        <div className="bg-linear-to-br from-purple-500/20 via-fuchsia-500/10 to-transparent px-6 py-8 text-center dark:from-purple-500/30">
          <h1 className="text-sm font-normal text-muted-foreground">Simulacro · {subjectName}</h1>
          <div className="mt-4 flex justify-center">
            <ScoreRing percentage={percentage} correct={correct} total={total} />
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{Math.round(percentage)}% de aciertos</p>
        </div>
        <CardContent className="pt-6">
          <dl className="mx-auto grid max-w-md grid-cols-2 gap-3 text-center sm:grid-cols-4">
            <div className="rounded-lg border p-3">
              <dt className="text-xs text-muted-foreground">Nota</dt>
              <dd className="text-2xl font-bold tabular-nums">{formatScore(result.score)}/10</dd>
            </div>
            <div className="rounded-lg border p-3">
              <dt className="text-xs text-muted-foreground">Aciertos</dt>
              <dd className="text-2xl font-bold tabular-nums text-green-600">{correct}</dd>
            </div>
            <div className="rounded-lg border p-3">
              <dt className="text-xs text-muted-foreground">Fallos</dt>
              <dd className="text-2xl font-bold tabular-nums text-red-600">{result.incorrectAnswers ?? 0}</dd>
            </div>
            <div className="rounded-lg border p-3">
              <dt className="text-xs text-muted-foreground">En blanco</dt>
              <dd className="text-2xl font-bold tabular-nums">{result.unansweredQuestions ?? 0}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {result.outOfTime && (
        <Alert>
          <Clock className="h-4 w-4" />
          <AlertTitle>Fuera de tiempo</AlertTitle>
          <AlertDescription>Se entregó pasado el tiempo límite. Se ha corregido igualmente.</AlertDescription>
        </Alert>
      )}

      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>{SIMULATION_NOT_COUNTED}</AlertDescription>
      </Alert>

      <div className="flex flex-wrap gap-2">
        <Button className="cursor-pointer gap-2" onClick={onAnother}>
          <RefreshCw className="h-4 w-4" />
          Otro simulacro
        </Button>
        <Button asChild variant="outline" className="gap-2">
          <Link href={`/asignaturas/${subjectId}`}>
            <ArrowLeft className="h-4 w-4" />
            Volver a la asignatura
          </Link>
        </Button>
      </div>

      {topics.length > 0 && (
        <section aria-labelledby="sim-topics" className="space-y-3">
          <h2 id="sim-topics" className="text-lg font-semibold">
            Aciertos por tema
          </h2>
          <ul className="space-y-3 rounded-xl border p-4">
            {topics.map((topic) => (
              <TopicBar key={topic.subjectUnitId ?? "sin-tema"} topic={topic} />
            ))}
          </ul>
        </section>
      )}

      <WeakTopics subjectId={subjectId} topics={topics} />

      {questions.length === 0 ? (
        <Alert>
          <TriangleAlert className="h-4 w-4" />
          <AlertDescription>No se pudo cargar la corrección de las preguntas.</AlertDescription>
        </Alert>
      ) : (
        <AttemptReview answers={result.answers} questions={questions} />
      )}
    </div>
  )
}
