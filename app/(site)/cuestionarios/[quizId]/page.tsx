import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { JsonLd } from "@/components/seo/json-ld"
import { findPublicQuiz, parseId } from "@/lib/api/server"
import { pageMetadata } from "@/lib/seo"
import { breadcrumbJsonLd, quizJsonLd } from "@/lib/seo/json-ld"
import QuizDetailPage from "./quiz-client"

type Props = { params: Promise<{ quizId: string }> }

// Título genérico hasta que el backend tenga un detalle público del cuestionario
// (PabloGarPe/mathtexpedia-backend#158); entonces habrá también 404 real para ids inexistentes.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = parseId((await params).quizId)
  if (id == null) notFound()
  return pageMetadata({
    title: "Cuestionario",
    description: "Cuestionario tipo test de MathTexpedia para practicar y medir tu nivel.",
    path: `/cuestionarios/${id}`,
    generatedImage: true,
  })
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
