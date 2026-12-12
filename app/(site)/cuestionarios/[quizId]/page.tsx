import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { JsonLd } from "@/components/seo/json-ld"
import { findPublicQuiz, parseId } from "@/lib/api/server"
import { pageMetadata, truncateDescription } from "@/lib/seo"
import { breadcrumbJsonLd, quizJsonLd } from "@/lib/seo/json-ld"
import { DIFFICULTY_LABEL } from "@/components/ui/quiz-difficulty-badge"
import QuizDetailPage from "./quiz-client"

type Props = { params: Promise<{ quizId: string }> }

// Título y descripción a partir del listado público (ver `findPublicQuiz`); si el backend falla o
// el cuestionario no sale (o está oculto), quedan los genéricos. Cuando exista el detalle público
// (backend#158) habrá además 404 real para ids inexistentes. Hay cuestionarios con el mismo nombre
// y distinta dificultad, así que esta va en el título para que no se repitan.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).quizId)
  if (id == null) notFound()
  const quiz = await findPublicQuiz(id).catch(() => null)
  const difficulty = quiz?.difficulty ? DIFFICULTY_LABEL[quiz.difficulty] : undefined
  const subjectName = quiz?.subject?.name
  const title = quiz?.name
    ? `Test: ${quiz.name}${difficulty ? ` (${difficulty.toLowerCase()})` : ""}${subjectName ? ` - ${subjectName}` : ""}`
    : "Cuestionario"
  const description = quiz?.description?.trim()
    ? truncateDescription(quiz.description)
    : quiz?.name
      ? truncateDescription(`Cuestionario tipo test de ${subjectName ?? "MathTexpedia"}: ${quiz.name}. Practica y mide tu nivel online.`)
      : "Cuestionario tipo test de MathTexpedia para practicar y medir tu nivel."
  return pageMetadata({ title, description, path: `/cuestionarios/${id}`, generatedImage: true })
}

// Datos estructurados a partir del listado público (ver `findPublicQuiz`). Si el backend falla o el
// cuestionario no está (o está oculto), la página sale sin ellos.
async function structuredData(id: number) {
  const quiz = await findPublicQuiz(id).catch(() => null)
  if (!quiz) return null
  const subject = quiz.subject
  const name = quiz.name ?? "Cuestionario"
  return [
    breadcrumbJsonLd([
      { name: "Cuestionarios", path: "/cuestionarios" },
      { name, path: `/cuestionarios/${id}` },
    ]),
    quizJsonLd({ id, name, description: quiz.description, subjectName: subject?.name, dateModified: quiz.lastTimeEdited }),
  ]
}

export default async function Page({ params }: Props) {
  const id = parseId((await params).quizId)
  if (id == null) notFound()
  const data = await structuredData(id)
  return (
    <>
      {data && <JsonLd data={data} />}
      <QuizDetailPage />
    </>
  )
}
