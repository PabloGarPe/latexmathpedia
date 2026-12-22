import type { BlogPostMeta } from "@/lib/content/posts"

// Helpers puros del blog (sin fs): valen en cliente y en servidor.

// Partes de una serie, en orden.
export function getSeriesParts(posts: BlogPostMeta[], seriesId: string): BlogPostMeta[] {
  return posts
    .filter((post) => post.series?.id === seriesId)
    .sort((a, b) => (a.series?.part ?? 0) - (b.series?.part ?? 0))
}
