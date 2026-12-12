import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ServerHydration } from "@/components/providers/server-hydration"
import { getCurriculum, getDegree, parseId } from "@/lib/api/server"
import { queryKeys } from "@/lib/query/keys"
import { prefetchQueries } from "@/lib/query/server"
import { formatDegree } from "@/lib/degrees"
import { pageMetadata, truncateDescription } from "@/lib/seo"
import DegreeCurriculumPage from "./degree-client"
import { JsonLd } from "@/components/seo/json-ld"
import { breadcrumbJsonLd } from "@/lib/seo/json-ld"

type Props = { params: Promise<{ degreeId: string }> }

async function loadDegree(rawId: string) {
  const id = parseId(rawId)
  if (id == null) return null
  const degree = await getDegree(id)
  return degree ? { id, degree } : null
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await loadDegree((await params).degreeId)
  if (!found) notFound()
  const { id, degree } = found

  const years = degree.years ?? 0
  const description = truncateDescription(
    `Plan de estudios del ${formatDegree(degree)}${years > 0 ? `, ${years} ${years === 1 ? "curso" : "cursos"}` : ""}: ` +
      "asignaturas por curso y cuatrimestre con sus apuntes en PDF y cuestionarios.",
  )

  return pageMetadata({ title: `Plan de estudios de ${degree.name ?? "grado"}`, description, path: `/grados/${id}`, generatedImage: true })
}

export default async function Page({ params }: Props) {
  const found = await loadDegree((await params).degreeId)
  if (!found) notFound()
  const { id, degree } = found

  // Plan completo, todos los años (como `useCurriculum` sin filtros). Que el usuario esté
  // suscrito al curso (`Suscribirme a este curso`) depende de la sesión: se pide en el cliente.
  const state = await prefetchQueries([
    [queryKeys.degrees.curriculum(id), () => getCurriculum(id)],
    [queryKeys.degrees.detail(id), () => Promise.resolve(degree)],
  ])

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Grados", path: "/grados" },
          { name: degree.name ?? "Grado", path: `/grados/${id}` },
        ])}
      />
      <ServerHydration state={state}>
        <DegreeCurriculumPage />
      </ServerHydration>
    </>
  )
}
