import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getDegree, parseId } from "@/lib/api/server"
import { formatDegree } from "@/lib/degrees"
import { pageMetadata, truncateDescription } from "@/lib/seo"
import DegreeCurriculumPage from "./degree-client"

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

  return pageMetadata({ title: `Plan de estudios de ${degree.name ?? "grado"}`, description, path: `/grados/${id}` })
}

export default async function Page({ params }: Props) {
  if (!(await loadDegree((await params).degreeId))) notFound()
  return <DegreeCurriculumPage />
}
