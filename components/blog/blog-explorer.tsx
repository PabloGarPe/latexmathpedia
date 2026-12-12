"use client"

import { useMemo, useState } from "react"
import { Search } from "lucide-react"
import BlogCard from "@/components/blog-card"
import { BlogSeriesCard } from "@/components/blog/blog-series-card"
import { Input } from "@/components/ui/input"
import { useSubjects } from "@/hooks/api/use-subjects"
import { groupBlogEntries, matchesBlogQuery, type BlogEntry } from "@/lib/content/blog"
import type { BlogPostMeta } from "@/lib/content/posts"
import { normalizeForSearch } from "@/lib/pdf-search"
import { cn } from "@/lib/utils"

const ALL = "__all__"
const GENERAL = "__general__"

const entrySubject = (entry: BlogEntry) => (entry.kind === "post" ? entry.post.subject : entry.subject)

// Listado del blog: buscador, filtro por asignatura y series agrupadas en una tarjeta.
export function BlogExplorer({ posts }: { posts: BlogPostMeta[] }) {
  const [query, setQuery] = useState("")
  const [subject, setSubject] = useState(ALL)
  const entries = useMemo(() => groupBlogEntries(posts), [posts])

  // Id de catálogo de cada asignatura del blog (por nombre), solo para pintar su color.
  const { data: catalog } = useSubjects()
  const subjectIds = useMemo(() => {
    const byName = new Map<string, number>()
    for (const item of catalog ?? []) {
      if (item.id != null && item.name) byName.set(normalizeForSearch(item.name), item.id)
    }
    return byName
  }, [catalog])
  const idOf = (name?: string) => (name ? subjectIds.get(normalizeForSearch(name)) : undefined)

  const subjects = useMemo(() => {
    const counts = new Map<string, number>()
    let general = 0
    for (const entry of entries) {
      const name = entrySubject(entry)
      if (name) counts.set(name, (counts.get(name) ?? 0) + 1)
      else general++
    }
    return {
      named: [...counts.entries()].sort(([a], [b]) => a.localeCompare(b, "es")),
      general,
    }
  }, [entries])

  const visible = entries.filter((entry) => {
    const name = entrySubject(entry)
    if (subject === GENERAL ? name : subject !== ALL && name !== subject) return false
    return matchesBlogQuery(entry, query)
  })

  const chip = (value: string, label: string, count: number) => (
    <button
      key={value}
      type="button"
      onClick={() => setSubject(value)}
      aria-pressed={subject === value}
      className={cn(
        "cursor-pointer rounded-full border px-3 py-1 text-sm transition-colors",
        subject === value ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
      )}
    >
      {label} <span className="tabular-nums opacity-70">{count}</span>
    </button>
  )

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar en el blog…"
            aria-label="Buscar en el blog"
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por asignatura">
          {chip(ALL, "Todas", entries.length)}
          {subjects.named.map(([name, count]) => chip(name, name, count))}
          {subjects.general > 0 && chip(GENERAL, "General", subjects.general)}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-foreground">No hay entradas que coincidan.</p>
      ) : (
        <section aria-labelledby="blog-list-heading">
          {/* Los títulos de las tarjetas son h3: este h2 evita saltar del h1 al h3. */}
          <h2 id="blog-list-heading" className="sr-only">
            Artículos y series
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {visible.map((entry) =>
              entry.kind === "series" ? (
                <BlogSeriesCard
                  key={`series-${entry.id}`}
                  title={entry.title}
                  subject={entry.subject}
                  subjectId={idOf(entry.subject)}
                  parts={entry.parts}
                />
              ) : (
                <BlogCard
                  key={entry.post.slug}
                  title={entry.post.title}
                  description={entry.post.description}
                  date={entry.post.date}
                  estimatedReadTime={entry.post.estimatedReadTime}
                  tags={entry.post.tags}
                  link={entry.post.slug}
                  subject={entry.post.subject}
                  subjectId={idOf(entry.post.subject)}
                />
              ),
            )}
          </div>
        </section>
      )}
    </div>
  )
}
