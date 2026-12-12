import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { formatDegree } from "@/lib/degrees"
import { ServerHydration } from "@/components/providers/server-hydration"
import { getSubject, getSubjectPdfs, getSubjectUnits, parseId, type PublicSubject } from "@/lib/api/server"
import { queryKeys } from "@/lib/query/keys"
import { prefetchQueries } from "@/lib/query/server"
import { pageMetadata, truncateDescription } from "@/lib/seo"
import SubjectDetailPage from "./subject-client"
import { JsonLd } from "@/components/seo/json-ld"
import { breadcrumbJsonLd, courseJsonLd } from "@/lib/seo/json-ld"

type Props = { params: Promise<{ subjectId: string }> }

// Next deduplica estos `fetch` con los de la página dentro del mismo render.
async function loadSubject(rawId: string) {
  const id = parseId(rawId)
  if (id == null) return null
  const subject = await getSubject(id)
  return subject ? { id, subject } : null
}

// La descripción la escribe un admin y a veces es solo una firma («By …»): se usa si dice algo.
function subjectBlurb(subject: PublicSubject) {
  const description = subject.description?.trim() ?? ""
  if (description.length >= 40) return description
  const placement = subject.placements?.[0]
  const degree = placement ? formatDegree({ name: placement.degreeName, university: placement.university }) : ""
  return `Apuntes de ${subject.name ?? "la asignatura"}${degree ? ` del ${degree}` : ""}.`
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await loadSubject((await params).subjectId)
  if (!found) notFound()
  const { id, subject } = found

  const [units, pdfs] = await Promise.all([getSubjectUnits(id), getSubjectPdfs(id)])
  const name = subject.name ?? "Asignatura"

  const contents = [
    units.length > 0 && `${units.length} ${units.length === 1 ? "tema" : "temas"}`,
    pdfs.length > 0 && `${pdfs.length} ${pdfs.length === 1 ? "apunte" : "apuntes"} en PDF`,
  ].filter(Boolean)
  const text = truncateDescription(
    [
      subjectBlurb(subject),
      contents.length > 0 ? `Incluye ${contents.join(" y ")}.` : "",
    ].join(" "),
  )

  return pageMetadata({ title: `Apuntes de ${name}`, description: text, path: `/asignaturas/${id}`, generatedImage: true })
}

export default async function Page({ params }: Props) {
  const found = await loadSubject((await params).subjectId)
  if (!found) notFound()
  const { id, subject } = found

  // Cabecera, temas y PDFs (públicos). Los cuestionarios de la asignatura piden sesión y se
  // quedan en el cliente, igual que las suscripciones.
  const state = await prefetchQueries([
    [queryKeys.subjects.detail(id), () => Promise.resolve(subject)],
    [queryKeys.subjects.units(id), () => getSubjectUnits(id)],
    [queryKeys.subjects.pdfs(id), () => getSubjectPdfs(id)],
  ])

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Asignaturas", path: "/asignaturas" },
            { name: subject.name ?? "Asignatura", path: `/asignaturas/${id}` },
          ]),
          courseJsonLd({
            id,
            name: subject.name ?? "Asignatura",
            description: subjectBlurb(subject),
            universityName: subject.placements?.[0]?.university,
          }),
        ]}
      />
      <ServerHydration state={state}>
        <SubjectDetailPage />
      </ServerHydration>
    </>
  )
}
