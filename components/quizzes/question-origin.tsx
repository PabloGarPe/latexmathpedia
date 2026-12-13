import { ExternalLink } from "lucide-react"
import type { AttemptQuestion } from "@/components/quizzes/attempt-form"

// «De {cuestionario}» bajo el número de una pregunta del repaso de fallos (#423), que mezcla varios. Solo
// sale si el back trae el cuestionario de origen (los intentos normales no lo traen). Abre en otra pestaña:
// un repaso no se guarda, y salir de la página perdería las respuestas y el resultado.
export function QuestionOrigin({ question }: { question: Pick<AttemptQuestion, "quizId" | "quizName"> }) {
  if (question.quizId == null || !question.quizName) return null
  return (
    <p className="mb-1 text-xs text-muted-foreground">
      De{" "}
      <a
        href={`/cuestionarios/${question.quizId}`}
        target="_blank"
        rel="noopener"
        className="inline-flex items-center gap-0.5 font-medium underline-offset-2 hover:text-foreground hover:underline"
      >
        {question.quizName}
        <ExternalLink className="size-3" aria-hidden="true" />
        <span className="sr-only">(se abre en otra pestaña)</span>
      </a>
    </p>
  )
}
