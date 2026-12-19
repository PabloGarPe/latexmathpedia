"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { AttemptForm } from "@/components/quizzes/attempt-form"
import { SimulationTimer } from "@/components/simulation/simulation-timer"
import { useSubmitSimulation } from "@/hooks/api/use-simulations"
import { useToast } from "@/hooks/use-toast"
import { ApiError } from "@/lib/api/errors"
import type { SimulationResultDto } from "@/lib/api/simulations"
import { durationLabel, sessionKey, type SimulationSession } from "@/lib/simulation"

// Un simulacro en curso: la pantalla de un intento (`AttemptForm`) con el cronómetro en la cabecera.
// Las respuestas se guardan en sessionStorage a cada cambio (el back no tiene un GET del simulacro
// empezado). Al llegar el reloj a cero se entrega solo, con lo que haya respondido.
export function SimulationRunner({
  session,
  subjectName,
  onFinished,
  onDiscarded,
}: {
  session: SimulationSession
  subjectName: string
  onFinished: (result: SimulationResultDto, questions: SimulationSession["questions"]) => void
  // El back ya no admite la entrega (404 o 409): se vuelve a la configuración.
  onDiscarded: () => void
}) {
  const toast = useToast()
  const submit = useSubmitSimulation(session.simulationId)
  const [answers, setAnswers] = useState<Record<number, number>>(session.answers)
  const answersRef = useRef(answers)
  const sending = useRef(false)

  useEffect(() => {
    answersRef.current = answers
    try {
      window.sessionStorage.setItem(sessionKey(session.subjectId), JSON.stringify({ ...session, answers }))
    } catch {
      // Sin almacenamiento (modo privado muy estricto): el simulacro sigue, solo no sobrevive a una recarga.
    }
  }, [answers, session])

  const send = useCallback(
    async (auto: boolean) => {
      if (sending.current) return
      sending.current = true
      try {
        const result = await submit.mutateAsync({
          answers: Object.entries(answersRef.current).map(([questionId, selectedOptionId]) => ({
            questionId: Number(questionId),
            selectedOptionId,
          })),
        })
        try {
          window.sessionStorage.removeItem(sessionKey(session.subjectId))
        } catch {}
        window.scrollTo({ top: 0 })
        onFinished(result, session.questions)
      } catch (error) {
        sending.current = false
        if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
          try {
            window.sessionStorage.removeItem(sessionKey(session.subjectId))
          } catch {}
          toast.error(
            error.status === 409 ? "Este simulacro ya se había entregado." : "Este simulacro ya no existe.",
          )
          onDiscarded()
          return
        }
        toast.error(auto ? "Se acabó el tiempo y no se pudo entregar. Pulsa «Entregar»." : "No se pudo entregar el simulacro.")
      }
    },
    [submit, session, onFinished, onDiscarded, toast],
  )

  return (
    <AttemptForm
      title={`Simulacro · ${subjectName}`}
      meta={durationLabel(session.timeLimitMinutes)}
      questions={session.questions}
      answers={answers}
      onAnswer={(questionId, optionId) => setAnswers((prev) => ({ ...prev, [questionId]: optionId }))}
      onSubmit={() => void send(false)}
      submitting={submit.isPending}
      timer={session.deadline != null ? <SimulationTimer deadline={session.deadline} onExpire={() => void send(true)} /> : undefined}
    />
  )
}
