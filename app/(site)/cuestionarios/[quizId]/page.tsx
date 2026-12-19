import type { Metadata } from "next"
import { JsonLd } from "@/components/seo/json-ld"
import { getQuiz, parseId } from "@/lib/api/server"
import { NO_INDEX_METADATA, pageMetadata, truncateDescription } from "@/lib/seo"
import { breadcrumbJsonLd, quizJsonLd } from "@/lib/seo/json-ld"
import { DIFFICULTY_LABEL } from "@/components/ui/quiz-difficulty-badge"
import { QuizAccess } from "@/components/quizzes/quiz-access"
import { QuizLanding } from "@/components/quizzes/quiz-landing"
import { ContentUnavailable } from "@/components/content-unavailable"

type Props = { params: Promise<{ quizId: string }> }

async function loadQuiz(raw: string) {
  const id = parseId(raw)
  if (id == null) return null
  const quiz = await getQuiz(id)
  return quiz ? { id, quiz } : null
}

// Hay cuestionarios con el mismo nombre y distinta dificultad, así que esta va en el título para que
// no se repitan. Si el servidor no lo encuentra (no existe o está oculto) no se da un 404 real: el servidor
// no ve la sesión y el admin sí puede abrir los ocultos (`GET /quiz/{id}`), así que la página sale con
// `noindex` y, sin sesión o sin permiso, con el aviso de «no disponible».
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await loadQuiz((await params).quizId)
  if (!found) return { ...NO_INDEX_METADATA, title: "Cuestionario no disponible" }
  const { id, quiz } = found
  const difficulty = quiz.difficulty ? DIFFICULTY_LABEL[quiz.difficulty] : undefined
  const subjectName = quiz.subject?.name
  const name = quiz.name ?? "Cuestionario"
  const title = `Test: ${name}${difficulty ? ` (${difficulty.toLowerCase()})` : ""}${subjectName ? ` - ${subjectName}` : ""}`
  const questions = quiz.questionCount ? ` de ${quiz.questionCount} ${quiz.questionCount === 1 ? "pregunta" : "preguntas"}` : ""
  const description = quiz.description?.trim()
    ? truncateDescription(quiz.description)
    : truncateDescription(
        `Cuestionario tipo test${questions} de ${subjectName ?? "MathTexpedia"}: ${name}. Practica y mide tu nivel online.`,
      )
  return pageMetadata({ title, description, path: `/cuestionarios/${id}`, generatedImage: true })
}

export default async function Page({ params }: Props) {
  const found = await loadQuiz((await params).quizId)
  if (!found) {
    return (
      <QuizAccess
        publicView={
          <ContentUnavailable
            title="Este cuestionario no está disponible"
            backHref="/cuestionarios"
            backLabel="Ver cuestionarios"
          />
        }
      />
    )
  }
  const { id, quiz } = found
  const name = quiz.name ?? "Cuestionario"
  const subject = quiz.subject
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Cuestionarios", path: "/cuestionarios" },
            ...(subject?.id != null && subject.name ? [{ name: subject.name, path: `/asignaturas/${subject.id}` }] : []),
            { name, path: `/cuestionarios/${id}` },
          ]),
          quizJsonLd({ id, name, description: quiz.description, subjectName: subject?.name, dateModified: quiz.lastTimeEdited }),
        ]}
      />
      <QuizAccess publicView={<QuizLanding id={id} quiz={quiz} />} />
    </>
  )
}
