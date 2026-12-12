import { findPublicQuiz, parseId } from "@/lib/api/server"
import { DIFFICULTY_LABEL } from "@/components/ui/quiz-difficulty-badge"
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image"
import { getSubjectTheme } from "@/lib/subject-theme"

export const alt = "Cuestionario de MathTexpedia"
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image({ params }: { params: Promise<{ quizId: string }> }) {
  const id = parseId((await params).quizId)
  return ogImage(async () => {
    const quiz = id == null ? null : await findPublicQuiz(id)
    // La página responde 200 con cualquier id numérico (#396): sin cuestionario en el listado, tarjeta genérica.
    if (!quiz) return { kind: "Test", title: "Cuestionario tipo test", subtitle: "Practica y mide tu nivel" }
    return {
      kind: "Test",
      title: quiz.name ?? "Cuestionario",
      subtitle: [quiz.subject?.name, quiz.difficulty && `Dificultad ${(DIFFICULTY_LABEL[quiz.difficulty] ?? quiz.difficulty).toLowerCase()}`]
        .filter(Boolean)
        .join(" · "),
      hex: getSubjectTheme(quiz.subject?.id).hex,
    }
  })
}
