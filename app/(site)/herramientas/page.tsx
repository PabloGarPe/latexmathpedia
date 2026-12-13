import type { Metadata } from "next"
import { PageContainer, PageHeader } from "@/components/page-shell"
import { JsonLd } from "@/components/seo/json-ld"
import { ToolCard } from "@/components/tools/tool-card"
import { getPublicSubjects } from "@/lib/api/server"
import { pageMetadata } from "@/lib/seo"
import { breadcrumbJsonLd } from "@/lib/seo/json-ld"
import { getSubjectTheme } from "@/lib/subject-theme"
import { TOOL_CATEGORY_LABELS, TOOLS, type ToolMeta } from "@/lib/tools/registry"
import Link from "next/link"

export const metadata: Metadata = pageMetadata({
  title: "Herramientas y calculadoras de matemáticas",
  description:
    "Calculadoras y simuladores gratis para estudiar: distribuciones de probabilidad, estadística descriptiva y más. Funcionan en tu navegador, sin cuenta.",
  path: "/herramientas",
})

// Los nombres de asignatura salen del backend (con la caché de `fetch`): renderizada por petición, como el resto de catálogos.
export const dynamic = "force-dynamic"

export default async function Page() {
  const subjects = await getPublicSubjects().catch(() => [])
  const nameById = new Map(subjects.map((subject) => [subject.id, subject.name]))

  // Una sección por asignatura (una herramienta aparece en cada una de las suyas) y, aparte, las generales.
  const bySubject = new Map<number, ToolMeta[]>()
  for (const tool of TOOLS) {
    for (const id of tool.subjectIds) bySubject.set(id, [...(bySubject.get(id) ?? []), tool])
  }
  const sections = [...bySubject.entries()]
    .filter(([id]) => nameById.has(id))
    .sort(([a], [b]) => String(nameById.get(a)).localeCompare(String(nameById.get(b)), "es"))
  const general = TOOLS.filter((tool) => tool.subjectIds.length === 0)
  // Si el backend no responde o no conoce esas asignaturas, todas van en una lista por categoría.
  const unplaced = sections.length === 0 ? TOOLS.filter((tool) => tool.subjectIds.length > 0) : []

  return (
    <PageContainer>
      <JsonLd data={breadcrumbJsonLd([{ name: "Herramientas", path: "/herramientas" }])} />
      <PageHeader
        title="Herramientas"
        intro="Calculadoras y simuladores para estudiar, cada uno con sus fórmulas y un ejemplo resuelto. Funcionan en tu navegador y sin cuenta: tus datos no salen de tu dispositivo."
        stats={[
          { value: TOOLS.length, one: "herramienta", many: "herramientas" },
          { value: new Set(TOOLS.map((tool) => tool.category)).size, one: "área", many: "áreas" },
        ]}
      />

      <div className="space-y-10">
        {sections.map(([id, tools]) => (
          <section key={id} aria-labelledby={`subject-${id}`} className="space-y-3">
            <h2 id={`subject-${id}`} className="flex items-center gap-2 text-lg font-semibold">
              <span aria-hidden="true" className={`size-2.5 rounded-full ${getSubjectTheme(id).accent}`} />
              <Link href={`/asignaturas/${id}`} className="underline-offset-2 hover:underline">
                {nameById.get(id)}
              </Link>
            </h2>
            <ul className="grid list-none gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {tools.map((tool) => (
                <li key={tool.slug}>
                  <ToolCard tool={tool} subjectId={id} />
                </li>
              ))}
            </ul>
          </section>
        ))}
        {(general.length > 0 || unplaced.length > 0) && (
          <section aria-labelledby="general-tools" className="space-y-3">
            <h2 id="general-tools" className="text-lg font-semibold">
              {unplaced.length > 0 ? "Todas las herramientas" : TOOL_CATEGORY_LABELS.utilidades}
            </h2>
            <ul className="grid list-none gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[...general, ...unplaced].map((tool) => (
                <li key={tool.slug}>
                  <ToolCard tool={tool} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </PageContainer>
  )
}
