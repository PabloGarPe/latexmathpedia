import Link from "next/link"
import { ChevronLeft, ChevronRight, Layers } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { BlogPostMeta } from "@/lib/content/posts"

// "Parte 2 de 7" con anterior/siguiente dentro de una serie del blog.
export function BlogSeriesNav({ title, parts, slug }: { title: string; parts: BlogPostMeta[]; slug: string }) {
  const index = parts.findIndex((part) => part.slug === slug)
  if (index === -1 || parts.length < 2) return null
  const previous = parts[index - 1]
  const next = parts[index + 1]

  return (
    <nav aria-label="Serie" className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/40 px-4 py-3 text-sm">
      <Layers className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <p className="min-w-0 flex-1">
        <span className="font-medium">{title}</span>
        <span className="text-muted-foreground"> · Parte {index + 1} de {parts.length}</span>
      </p>
      <div className="flex gap-2">
        {previous ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/dashboard/blog/${previous.slug}`} title={previous.title}>
              <ChevronLeft className="h-4 w-4" />
              Anterior
            </Link>
          </Button>
        ) : null}
        {next ? (
          <Button asChild size="sm">
            <Link href={`/dashboard/blog/${next.slug}`} title={next.title}>
              Siguiente
              <ChevronRight className="h-4 w-4" />
            </Link>
          </Button>
        ) : null}
      </div>
    </nav>
  )
}
