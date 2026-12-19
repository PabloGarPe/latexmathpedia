"use client"

import type { ReactNode } from "react"
import QuizDetailPage from "@/app/(site)/cuestionarios/[quizId]/quiz-client"
import { useAuth } from "@/contexts/auth-context"

// Sin sesión (y mientras se comprueba, que es lo que sale en el HTML del servidor) se ve la ficha
// pública; con sesión, la ficha completa con estadísticas, ranking y el botón de empezar.
export function QuizAccess({ publicView }: { publicView: ReactNode }) {
  const { isAuthenticated, loading } = useAuth()
  if (!loading && isAuthenticated) return <QuizDetailPage />
  return <>{publicView}</>
}
