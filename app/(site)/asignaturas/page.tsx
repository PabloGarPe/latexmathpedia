import type { Metadata } from "next"
import { ServerHydration } from "@/components/providers/server-hydration"
import { getPublicDegrees, getPublicSubjects } from "@/lib/api/server"
import { queryKeys } from "@/lib/query/keys"
import { prefetchQueries } from "@/lib/query/server"
import { pageMetadata } from "@/lib/seo"
import SubjectsCatalogPage from "./subjects-client"
import { JsonLd } from "@/components/seo/json-ld"
import { breadcrumbJsonLd } from "@/lib/seo/json-ld"

export const metadata: Metadata = pageMetadata({
  title: "Apuntes por asignatura",
  description: "Catálogo de asignaturas de la Universidad de Oviedo con sus apuntes en PDF, temas y cuestionarios. Filtra por grado, curso y cuatrimestre.",
  path: "/asignaturas",
})

// `useSearchParams` (filtros en la URL) solo llega al HTML del servidor si la página se renderiza
// por petición; estática, saldría el esqueleto del Suspense. Los datos vienen de la caché de `fetch`.
export const dynamic = "force-dynamic"

export default async function Page() {
  // Catálogo sin filtrar y grados (para los filtros): las queries de un visitante anónimo sin
  // `?degree=`. Con filtros en la URL o con el grado del perfil, el cliente pide la suya.
  const state = await prefetchQueries([
    [queryKeys.subjects.all(), getPublicSubjects],
    [queryKeys.degrees.all(), getPublicDegrees],
  ])

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Asignaturas", path: "/asignaturas" }])} />
      <ServerHydration state={state}>
        <SubjectsCatalogPage />
      </ServerHydration>
    </>
  )
}
