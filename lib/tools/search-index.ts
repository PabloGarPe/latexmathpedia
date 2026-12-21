import { TOOL_CATEGORY_LABELS, toolGroupLabel, toolHref, TOOLS, type ToolMeta } from "./registry.ts"
import { TOOL_SEARCH_TERMS } from "./search-terms.ts"

// Lo que los buscadores necesitan de cada herramienta (#582). Es para el servidor: importa el registro, que trae el
// texto entero de cada una, y al navegador solo debe llegarle esto (por `/api/tool-index` o como props).
export type ToolIndexEntry = {
  title: string
  href: string
  summary: string
  // Área y sección, en texto.
  area: string
  subjectIds: number[]
  // Las del registro y los términos de búsqueda. No se enseñan.
  keywords: string[]
}

export const toolKeywords = (tool: ToolMeta): string[] => [...tool.keywords, ...TOOL_SEARCH_TERMS[tool.slug]]

export function toolIndex(): ToolIndexEntry[] {
  return TOOLS.map((tool) => ({
    title: tool.title,
    href: toolHref(tool.slug),
    summary: tool.summary,
    area: `${toolGroupLabel(tool.group)} · ${TOOL_CATEGORY_LABELS[tool.category]}`,
    subjectIds: tool.subjectIds,
    keywords: toolKeywords(tool),
  }))
}
