import type { Metadata } from "next"
import { ServerHydration } from "@/components/providers/server-hydration"
import { getPublicDegrees } from "@/lib/api/server"
import { queryKeys } from "@/lib/query/keys"
import { prefetchQueries } from "@/lib/query/server"
import { pageMetadata } from "@/lib/seo"
import DegreesCatalogPage from "./degrees-client"
import { JsonLd } from "@/components/seo/json-ld"
import { breadcrumbJsonLd } from "@/lib/seo/json-ld"

export const metadata: Metadata = pageMetadata({
  title: "Grados y planes de estudio",
  description: "Planes de estudio de los grados en Informática y Matemáticas, curso a curso, con los apuntes y cuestionarios de cada asignatura.",
  path: "/grados",
})

// Renderizada por petición (los datos salen de la caché de `fetch`): ver la portada.
export const dynamic = "force-dynamic"

export default async function Page() {
  const state = await prefetchQueries([[queryKeys.degrees.all(), getPublicDegrees]])

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Grados", path: "/grados" }])} />
      <ServerHydration state={state}>
        <DegreesCatalogPage />
      </ServerHydration>
    </>
  )
}
