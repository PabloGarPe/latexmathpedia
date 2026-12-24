import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { CheatsheetAccess, CheatsheetBreadcrumb, HiddenCheatsheet } from "@/components/cheatsheets/cheatsheet-access"
import { CheatsheetLanding } from "@/components/cheatsheets/cheatsheet-landing"
import { CheatsheetView } from "@/components/cheatsheets/cheatsheet-view"
import { ContentUnavailable } from "@/components/content-unavailable"
import { JsonLd } from "@/components/seo/json-ld"
import { getCheatsheet, getCheatsheetContent, parseId } from "@/lib/api/server"
import { cheatsheetHref, normalizeSections } from "@/lib/cheatsheet"
import { NO_INDEX_METADATA, pageMetadata, truncateDescription } from "@/lib/seo"
import { breadcrumbJsonLd, learningResourceJsonLd } from "@/lib/seo/json-ld"

type Props = { params: Promise<{ cheatsheetId: string }> }

async function load(raw: string) {
  const id = parseId(raw)
  if (id == null) notFound()
  return { id, cheatsheet: await getCheatsheet(id) }
}

// Si el servidor no la encuentra (no existe o está oculta) no se da un 404 real: no ve la sesión y el admin sí abre las
// ocultas, así que la página sale con `noindex` y, para los demás, con el aviso de «no disponible». El título lleva el nombre de la asignatura: las chuletas se llaman
// «Tema 3» o «Fórmulas» y se repetirían.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, cheatsheet } = await load((await params).cheatsheetId)
  if (!cheatsheet) return { ...NO_INDEX_METADATA, title: "Chuleta no disponible" }
  const subjectName = cheatsheet.subject?.name
  const title = `Chuleta: ${cheatsheet.title}${subjectName ? ` - ${subjectName}` : ""}`
  const index = cheatsheet.index ?? []
  const description = cheatsheet.description?.trim()
    ? truncateDescription(cheatsheet.description)
    : truncateDescription(
        `Chuleta de ${subjectName ?? "MathTexpedia"}${cheatsheet.subjectUnit?.name ? ` (${cheatsheet.subjectUnit.name})` : ""}: ${cheatsheet.title}.${index.length > 0 ? ` Incluye ${index.slice(0, 4).join(", ")}${index.length > 4 ? "…" : ""}.` : ""} Fórmulas, definiciones y teoremas en una página, lista para imprimir.`,
      )
  return pageMetadata({ title, description, path: cheatsheetHref(id), generatedImage: true })
}

export default async function Page({ params }: Props) {
  const { id, cheatsheet } = await load((await params).cheatsheetId)
  if (!cheatsheet) {
    return (
      <HiddenCheatsheet
        id={id}
        unavailable={<ContentUnavailable title="Esta chuleta no está disponible" backHref="/asignaturas" backLabel="Ver asignaturas" />}
      />
    )
  }
  const subject = cheatsheet.subject
  const isPublic = cheatsheet.accessLevel === "PUBLIC"
  // Una chuleta PUBLIC va entera en el HTML (también para el buscador); el resto, la ficha y, con sesión, el contenido.
  const content = isPublic ? await getCheatsheetContent(id).catch(() => null) : null
  const sections = normalizeSections(content?.sections)

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Asignaturas", path: "/asignaturas" },
            ...(subject?.id != null && subject.name ? [{ name: subject.name, path: `/asignaturas/${subject.id}` }] : []),
            { name: cheatsheet.title ?? "Chuleta", path: cheatsheetHref(id) },
          ]),
          learningResourceJsonLd({
            id,
            name: cheatsheet.title ?? "Chuleta",
            description: cheatsheet.description,
            subjectName: subject?.name,
            dateModified: cheatsheet.lastTimeEdited,
            free: isPublic,
            viewerSelector: ".cheatsheet-print",
            resourceType: "Chuleta",
            path: cheatsheetHref(id),
          }),
        ]}
      />
      <CheatsheetBreadcrumb cheatsheet={cheatsheet} />
      <CheatsheetAccess
        cheatsheet={cheatsheet}
        publicView={<CheatsheetLanding cheatsheet={cheatsheet} />}
        fullView={content && sections.length > 0 ? <CheatsheetView cheatsheet={{ ...cheatsheet, ...content }} sections={sections} /> : undefined}
      />
    </>
  )
}
