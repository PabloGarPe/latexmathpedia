import Link from "next/link"
import { ArrowRight, ListChecks } from "lucide-react"
import { Button } from "@/components/ui/button"
import { QuizDifficultyBadge } from "@/components/ui/quiz-difficulty-badge"
import type { PublicQuizDetail } from "@/lib/api/server"
import { loginHref, registerHref } from "@/lib/auth-links"
import { subjectHref } from "@/lib/routes"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

// Ficha pública de un cuestionario, renderizada en el servidor: es lo que ve quien no tiene cuenta y lo
// que indexa el buscador. Sin preguntas ni respuestas (el back no las da sin sesión): para hacerlo hay que entrar.
// Es de servidor a propósito (sin hooks), para que el HTML ya traiga todo.
export function QuizLanding({ id, quiz }: { id: number; quiz: PublicQuizDetail }) {
  const subjectId = quiz.subject?.id
  const unit = quiz.subjectUnit
  const path = `/cuestionarios/${id}`
  const questions = quiz.questionCount
  const attempts = quiz.attemptCount

  return (
    <article className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <header className="space-y-3">
        {quiz.subject?.name && subjectId != null && (
          <p className={cn("text-[13px] font-medium", getSubjectTheme(subjectId).text)}>
            <Link href={subjectHref(subjectId)} className="hover:underline">
              {quiz.subject.name}
            </Link>
            {unit?.name && unit.id != null && (
              <>
                {" · "}
                <Link href={subjectHref(subjectId, unit.id)} className="hover:underline">
                  {unit.name}
                </Link>
              </>
            )}
          </p>
        )}
        <h1 className="text-2xl font-bold tracking-tight">{quiz.name ?? "Cuestionario"}</h1>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
            Cuestionario tipo test
          </span>
          <QuizDifficultyBadge difficulty={quiz.difficulty} />
          {questions != null && questions > 0 && (
            <span>
              {questions} {questions === 1 ? "pregunta" : "preguntas"}
            </span>
          )}
          {attempts != null && attempts > 0 && (
            <span>
              Hecho {attempts} {attempts === 1 ? "vez" : "veces"}
            </span>
          )}
        </div>
        {quiz.description && <p className="max-w-prose text-muted-foreground">{quiz.description}</p>}
      </header>

      <section className="flex flex-col items-center gap-3 rounded-lg border bg-card px-4 py-8 text-center">
        <p className="text-balance font-semibold">Crea una cuenta gratis para hacer este cuestionario</p>
        <p className="max-w-prose text-sm text-muted-foreground">
          Con cuenta se corrige al momento, se guardan tus intentos y tu mejor nota, y puedes repasar lo que falles.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link href={registerHref(path)}>
              Crear cuenta gratis
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={loginHref(path)}>Iniciar sesión</Link>
          </Button>
        </div>
      </section>
    </article>
  )
}
