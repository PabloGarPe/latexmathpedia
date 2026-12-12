import type { Metadata } from "next"
import { ServerHydration } from "@/components/providers/server-hydration"
import { getPublicQuizzes, getPublicSubjects } from "@/lib/api/server"
import { queryKeys } from "@/lib/query/keys"
import { prefetchQueries } from "@/lib/query/server"
import { pageMetadata } from "@/lib/seo"
import QuizzesPage from "./quizzes-client"
import { JsonLd } from "@/components/seo/json-ld"
import { breadcrumbJsonLd } from "@/lib/seo/json-ld"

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
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Cuestionarios", path: "/cuestionarios" }])} />
      <ServerHydration state={state}>
        <QuizzesPage />
      </ServerHydration>
    </>
  )
}
