import type { ToolIndexEntry } from "@/lib/tools/search-index"

// Lo sirve app/api/tool-index (mismo origen que el frontend, no el backend).
export async function getToolIndex(): Promise<ToolIndexEntry[]> {
  const response = await fetch("/api/tool-index")
  if (!response.ok) throw new Error(`No se pudo cargar el índice de herramientas (${response.status})`)
  return response.json()
}
