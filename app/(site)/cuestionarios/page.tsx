import type { Metadata } from "next"
import { ServerHydration } from "@/components/providers/server-hydration"
import { getPublicQuizzes, getPublicSubjects } from "@/lib/api/server"
import { queryKeys } from "@/lib/query/keys"
import { prefetchQueries } from "@/lib/query/server"
import { pageMetadata } from "@/lib/seo"
import QuizzesPage from "./quizzes-client"

export const metadata: Metadata = pageMetadata({
  title: "Cuestionarios de práctica",
  description: "Cuestionarios tipo test de asignaturas universitarias para practicar, medir tu nivel y compararte en la tabla de líderes.",
  path: "/cuestionarios",
})

// Renderizada por petición (los datos salen de la caché de `fetch`): ver la portada.
export const dynamic = "force-dynamic"

export default async function Page() {
  // Catálogo público y asignaturas (para el filtro). "Mis asignaturas" depende de la sesión.
  const state = await prefetchQueries([
    [queryKeys.quizzes.all(), getPublicQuizzes],
    [queryKeys.subjects.all(), getPublicSubjects],
  ])

  return (
    <ServerHydration state={state}>
      <QuizzesPage />
    </ServerHydration>
  )
}
