"use client"

import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, Flag, LayoutGrid } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { ConfirmDialog } from "@/components/admin/confirm-dialog"
import { RichText } from "@/components/rich-text"
import { PageContainer } from "@/components/page-shell"
import { QuestionNavigator } from "@/components/quizzes/question-navigator"
import { Progress } from "@/components/ui/progress"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { QuestionOrigin } from "@/components/quizzes/question-origin"
import type { ReviewQuestionDto } from "@/lib/api/quizzes"
import { cn } from "@/lib/utils"

// Una pregunta de un intento; la del repaso de fallos trae además el cuestionario de origen (#423).
export type AttemptQuestion = ReviewQuestionDto

export type AttemptFormProps = {
  title: string
  // "Asignatura · Tema" (vacío mientras carga la ficha).
  meta: string
  questions: AttemptQuestion[]
  answers: Record<number, number>
  onAnswer: (questionId: number, optionId: number) => void
  onSubmit: () => void
  submitting: boolean
  // Algo fijo en la cabecera junto al progreso: el cronómetro del simulacro (#390).
  timer?: React.ReactNode
}

// Respuesta del intento. Escritorio: todas las preguntas en scroll, con la rejilla de navegación
// fija al lado. Móvil: una pregunta por pantalla y barra inferior (anterior, rejilla, siguiente,
// entregar). La cabecera con el progreso y "Entregar" queda siempre visible.
export function AttemptForm({ title, meta, questions, answers, onAnswer, onSubmit, submitting, timer }: AttemptFormProps) {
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
          {timer}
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
                  <div className="min-w-0 flex-1">
                    <QuestionOrigin question={question} />
                    <div role="heading" aria-level={3} className="pt-0.5 text-base font-medium leading-snug">
                      <RichText variant="full" content={question.text ?? ""} />
                    </div>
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
