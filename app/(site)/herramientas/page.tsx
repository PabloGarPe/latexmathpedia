import type { Metadata } from "next"
import { PageContainer, PageHeader } from "@/components/page-shell"
import { JsonLd } from "@/components/seo/json-ld"
import { ToolCatalog } from "@/components/tools/tool-catalog"
import { getPublicSubjects } from "@/lib/api/server"
import { pageMetadata } from "@/lib/seo"
import { breadcrumbJsonLd } from "@/lib/seo/json-ld"
import {
  LEGACY_CATEGORIES,
  TOOL_BLOCK_LABELS,
  TOOL_CATEGORY_BLOCKS,
  TOOL_CATEGORY_DESCRIPTIONS,
  TOOL_CATEGORY_LABELS,
  TOOL_GROUPS,
  toolHref,
  toolShortTitle,
  TOOLS,
  type ToolCategory,
} from "@/lib/tools/registry"
import { toolKeywords } from "@/lib/tools/search-index"

export const metadata: Metadata = pageMetadata({
  title: "Herramientas y calculadoras de matemáticas",
  description:
    "Calculadoras y simuladores gratis para estudiar: distribuciones de probabilidad, estadística descriptiva y más. Funcionan en tu navegador, sin cuenta.",
  path: "/herramientas",
})

// Los nombres de asignatura salen del backend (con la caché de `fetch`): renderizada por petición, como el resto de catálogos.
export const dynamic = "force-dynamic"

export default async function Page() {
  // Si el backend no responde, no hay nombres de asignatura: la vista por asignatura no sale y el resto se ve igual.
  const subjects = await getPublicSubjects().catch(() => [])
  const nameById = new Map(subjects.map((subject) => [subject.id, subject.name]))

  // Cada herramienta una sola vez, en el área que le toca (#474), partida en secciones (#527); el orden de las áreas es el de las etiquetas.
  const areas = (Object.keys(TOOL_CATEGORY_LABELS) as ToolCategory[])
    .filter((category) => TOOLS.some((tool) => tool.category === category))
    .map((category) => ({
      category,
      label: TOOL_CATEGORY_LABELS[category],
      description: TOOL_CATEGORY_DESCRIPTIONS[category],
      block: TOOL_BLOCK_LABELS[TOOL_CATEGORY_BLOCKS[category]],
    }))
  const groups = TOOL_GROUPS.map((group) => ({ id: group.id, category: group.category, label: group.label }))
  const tools = TOOLS.map((tool) => ({
    slug: tool.slug,
    title: toolShortTitle(tool.title),
    href: toolHref(tool.slug),
    summary: tool.summary,
    category: tool.category,
    group: tool.group,
    subjectIds: tool.subjectIds,
    keywords: toolKeywords(tool),
  }))
  const subjectOptions = [...new Set(TOOLS.flatMap((tool) => tool.subjectIds))]
    .flatMap((id) => {
      const name = nameById.get(id)
      return name ? [{ id, name }] : []
    })
    .sort((a, b) => a.name.localeCompare(b.name, "es"))

  return (
    <PageContainer>
      <JsonLd data={breadcrumbJsonLd([{ name: "Herramientas", path: "/herramientas" }])} />
      <PageHeader
        title="Herramientas"
        intro="Calculadoras y simuladores para estudiar, cada uno con sus fórmulas y un ejemplo resuelto. Funcionan en tu navegador y sin cuenta: tus datos no salen de tu dispositivo."
        stats={[
          { value: TOOLS.length, one: "herramienta", many: "herramientas" },
          { value: areas.length, one: "área", many: "áreas" },
        ]}
      />
      <ToolCatalog tools={tools} areas={areas} groups={groups} subjects={subjectOptions} legacy={LEGACY_CATEGORIES} />
    </PageContainer>
  )
}
