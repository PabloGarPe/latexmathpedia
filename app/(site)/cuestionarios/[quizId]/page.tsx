import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { parseId } from "@/lib/api/server"
import { pageMetadata } from "@/lib/seo"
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
  })
}

export default async function Page({ params }: Props) {
  if (parseId((await params).quizId) == null) notFound()
  return <QuizDetailPage />
}
