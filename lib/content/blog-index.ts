import type { BlogPostMeta } from "@/lib/content/posts"

export type BlogIndexEntry = Pick<BlogPostMeta, "slug" | "title" | "kind" | "theme" | "question" | "description" | "tags" | "keywords">

// Lo sirve app/api/blog-index (mismo origen que el frontend, no el backend).
export async function getBlogIndex(): Promise<BlogIndexEntry[]> {
  const response = await fetch("/api/blog-index")
  if (!response.ok) throw new Error(`No se pudo cargar el índice del blog (${response.status})`)
  return response.json()
}
