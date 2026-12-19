"use client"

import { Suspense } from "react"
import { useParams } from "next/navigation"
import { PageContainer } from "@/components/page-shell"
import { SimulationView } from "@/components/simulation/simulation-view"
import { useProtectedRoute } from "@/hooks/use-protected-route"

// Simulacro de examen de una asignatura (#390). Privado: se hace con cuenta y se corrige en el servidor.
export default function SubjectSimulationPage() {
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

  // `useSearchParams` (los parámetros que trae un paso de la ruta de estudio) pide una frontera de Suspense.
  return (
    <Suspense fallback={<p className="p-8 text-muted-foreground">Cargando...</p>}>
      <SimulationView subjectId={subjectId} />
    </Suspense>
  )
}
