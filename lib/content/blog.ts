import type { BlogPostMeta } from "@/lib/content/posts"
import { normalizeForSearch } from "@/lib/pdf-search"

// Helpers puros del blog (sin fs): valen en cliente y en servidor.

// Partes de una serie, en orden.
export function getSeriesParts(posts: BlogPostMeta[], seriesId: string): BlogPostMeta[] {
  return posts
    .filter((post) => post.series?.id === seriesId)
    .sort((a, b) => (a.series?.part ?? 0) - (b.series?.part ?? 0))
}

export type BlogEntry =
  | { kind: "post"; post: BlogPostMeta }
  | { kind: "series"; id: string; title: string; subject?: string; parts: BlogPostMeta[]; latest: string }

// Agrupa las series en una sola entrada (ordenada por su parte más reciente) y deja el resto suelto.
export function groupBlogEntries(posts: BlogPostMeta[]): BlogEntry[] {
  const entries: BlogEntry[] = []
  const seen = new Set<string>()
  for (const post of posts) {
    if (!post.series) {
      entries.push({ kind: "post", post })
      continue
    }
    if (seen.has(post.series.id)) continue
    seen.add(post.series.id)
    const parts = getSeriesParts(posts, post.series.id)
    const latest = parts.reduce((max, part) => (Date.parse(part.date) > Date.parse(max) ? part.date : max), parts[0].date)
    entries.push({ kind: "series", id: post.series.id, title: post.series.title, subject: post.subject, parts, latest })
  }
  const dateOf = (entry: BlogEntry) => Date.parse(entry.kind === "post" ? entry.post.date : entry.latest) || 0
  return entries.sort((a, b) => dateOf(b) - dateOf(a))
}

const postText = (post: BlogPostMeta) => [post.title, post.description, post.subject, ...post.tags].join(" ")

// Todas las palabras deben aparecer (sin tildes ni mayúsculas). Una serie coincide si coincide
// su título o cualquiera de sus partes.
export function matchesBlogQuery(entry: BlogEntry, query: string): boolean {
  const tokens = normalizeForSearch(query.trim()).split(/\s+/).filter(Boolean)
  if (tokens.length === 0) return true
  const texts =
    entry.kind === "post" ? [postText(entry.post)] : [entry.title, ...entry.parts.map(postText)]
  return texts.some((text) => {
    const normalized = normalizeForSearch(text)
    return tokens.every((token) => normalized.includes(token))
  })
}
