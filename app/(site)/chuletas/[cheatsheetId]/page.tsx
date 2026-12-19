import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { CheatsheetAccess } from "@/components/cheatsheets/cheatsheet-access"
import { CheatsheetLanding } from "@/components/cheatsheets/cheatsheet-landing"
import { CheatsheetView } from "@/components/cheatsheets/cheatsheet-view"
import { BreadcrumbLabel } from "@/contexts/breadcrumb-label-context"
import { subjectHref } from "@/lib/routes"
import { JsonLd } from "@/components/seo/json-ld"
import { getCheatsheet, getCheatsheetContent, parseId } from "@/lib/api/server"
import { cheatsheetHref, normalizeSections } from "@/lib/cheatsheet"
import { pageMetadata, truncateDescription } from "@/lib/seo"
import { breadcrumbJsonLd, learningResourceJsonLd } from "@/lib/seo/json-ld"

type Props = { params: Promise<{ cheatsheetId: string }> }

async function load(raw: string) {
  const id = parseId(raw)
  if (id == null) return null
  const cheatsheet = await getCheatsheet(id)
  return cheatsheet ? { id, cheatsheet } : null
}

// 404 real si no existe o está oculta. El título lleva el nombre de la asignatura: las chuletas se llaman
// «Tema 3» o «Fórmulas» y se repetirían.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await load((await params).cheatsheetId)
  if (!found) notFound()
  const { id, cheatsheet } = found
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
  const found = await load((await params).cheatsheetId)
  if (!found) notFound()
  const { id, cheatsheet } = found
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
      <BreadcrumbLabel
        label={cheatsheet.title ?? "Chuleta"}
        parents={[
          ...(subject?.id != null && subject.name ? [{ label: subject.name, href: subjectHref(subject.id) }] : []),
          ...(subject?.id != null && cheatsheet.subjectUnit?.id != null && cheatsheet.subjectUnit.name
            ? [{ label: cheatsheet.subjectUnit.name, href: subjectHref(subject.id, cheatsheet.subjectUnit.id) }]
            : []),
        ]}
      />
      <CheatsheetAccess
        cheatsheet={cheatsheet}
        publicView={<CheatsheetLanding cheatsheet={cheatsheet} />}
        fullView={content && sections.length > 0 ? <CheatsheetView cheatsheet={{ ...cheatsheet, ...content }} sections={sections} /> : undefined}
      />
    </>
  )
}
