import Link from "next/link"
import { Layers } from "lucide-react"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import type { BlogPostMeta } from "@/lib/content/posts"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

type BlogSeriesCardProps = {
  title: string
  subject?: string
  subjectId?: number
  parts: BlogPostMeta[]
}

// Una serie del blog en una sola tarjeta: lleva a la primera parte y tiene acceso directo a cada una.
export function BlogSeriesCard({ title, subject, subjectId, parts }: BlogSeriesCardProps) {
  const first = parts[0]
  return (
    <Card className="group relative flex h-full flex-col transition-all duration-200 hover:shadow-md">
      <CardHeader className="p-4 pb-0">
        {subject && (
          <span
            className={cn(
              "mb-1 w-fit max-w-full truncate rounded-full px-2 py-0.5 text-xs font-medium",
              subjectId != null ? getSubjectTheme(subjectId).chip : "bg-muted text-muted-foreground",
            )}
          >
            {subject}
          </span>
        )}
        <CardTitle className="text-lg font-semibold transition-colors duration-200 group-hover:text-primary">
          <Link href={`/dashboard/blog/${first.slug}`} className="after:absolute after:inset-0">
            {title}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="grow p-4 pt-2">
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Layers className="h-4 w-4" aria-hidden="true" />
          Serie de {parts.length} {parts.length === 1 ? "parte" : "partes"}
        </p>
      </CardContent>
      <CardFooter className="p-4 pt-0">
        {/* Por encima del enlace estirado del título. */}
        <ol className="relative z-10 flex flex-wrap gap-1" aria-label="Partes">
          {parts.map((part, index) => (
            <li key={part.slug}>
              <Link
                href={`/dashboard/blog/${part.slug}`}
                title={part.title}
                aria-label={part.title}
                className="grid h-7 min-w-7 place-items-center rounded-md border px-1.5 text-xs font-medium tabular-nums text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
              >
                {index + 1}
              </Link>
            </li>
          ))}
        </ol>
      </CardFooter>
    </Card>
  )
}
