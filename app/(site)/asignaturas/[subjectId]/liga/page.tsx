"use client"

import Link from "next/link"
import { useParams } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { LeagueView } from "@/components/league/league-view"
import { PageContainer, PageHeader } from "@/components/page-shell"
import { Button } from "@/components/ui/button"
import { useSubject } from "@/hooks/api/use-subjects"
import { useProtectedRoute } from "@/hooks/use-protected-route"

// Liga mensual de una asignatura. Privada: la clasificación solo se pide con sesión.
export default function SubjectLeaguePage() {
  const { isAuthenticated, loading } = useProtectedRoute()
  const params = useParams<{ subjectId: string }>()
  const subjectId = Number(params.subjectId)
  const validId = Number.isInteger(subjectId) && subjectId > 0
  const { data: subject } = useSubject(validId ? subjectId : null)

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
      <Button asChild variant="ghost" size="sm" className="mb-4 -ml-2">
        <Link href={`/asignaturas/${subjectId}`}>
          <ArrowLeft className="h-4 w-4" />
          {subject?.name ?? "Volver a la asignatura"}
        </Link>
      </Button>
      <PageHeader
        title="Liga mensual"
        description={subject ? `Clasificación de ${subject.name}. Se reinicia el día 1 de cada mes.` : "Se reinicia el día 1 de cada mes."}
      />
      <LeagueView subjectId={subjectId} />
    </PageContainer>
  )
}
