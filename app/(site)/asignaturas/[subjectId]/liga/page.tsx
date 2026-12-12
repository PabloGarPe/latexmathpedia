"use client"

import { Suspense } from "react"
import { useParams } from "next/navigation"
import { LeagueView } from "@/components/league/league-view"
import { PageContainer } from "@/components/page-shell"
import { useProtectedRoute } from "@/hooks/use-protected-route"

// Liga mensual de una asignatura. Privada: la clasificación solo se pide con sesión. El mes va en la
// URL (`?mes=yyyy-MM`), así que la vista lee `useSearchParams` dentro de un `Suspense`.
export default function SubjectLeaguePage() {
  const { isAuthenticated, loading } = useProtectedRoute()
  const params = useParams<{ subjectId: string }>()
  const subjectId = Number(params.subjectId)
  const validId = Number.isInteger(subjectId) && subjectId > 0

  if (loading || !isAuthenticated) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="h-32 w-32 animate-spin rounded-full border-b-2 border-gray-900"></div>
      </div>
    )
  }

  if (!validId) {
    return (
      <PageContainer>
        <p className="text-muted-foreground">Esta asignatura no existe.</p>
      </PageContainer>
    )
  }

  return (
    <PageContainer className="max-w-3xl">
      <Suspense fallback={null}>
        <LeagueView subjectId={subjectId} />
      </Suspense>
    </PageContainer>
  )
}
