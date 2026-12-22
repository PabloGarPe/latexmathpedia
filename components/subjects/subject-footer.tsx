import Link from "next/link"
import { ContentRow } from "@/components/content-row"
import type { PublicSubject } from "@/lib/api/server"
import type { BlogPostMeta } from "@/lib/content/posts"
import { formatYearLong } from "@/lib/degrees"
import { toolHref, type ToolMeta } from "@/lib/tools/registry"
import { formatDate } from "@/lib/utils"

// Final de la ficha de asignatura (#435), bajo los temas: «Herramientas», «Del blog» y «Sobre…». Son
// componentes de servidor (los enlaces van en el HTML); `ContentRow` es de cliente pero aquí no recibe
// funciones. Una sección sin nada no sale.

const MAX_POSTS = 6

function SectionHeader({ id, title, count, hint, href, linkLabel }: { id: string; title: string; count: number; hint?: string; href: string; linkLabel: string }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <h2 id={id} className="text-lg font-semibold">
        {title} <span className="font-normal text-muted-foreground">({count})</span>
      </h2>
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      <Link href={href} className="ml-auto text-sm font-medium text-primary hover:underline">
        {linkLabel}
      </Link>
    </div>
  )
}

type LooseTool = Pick<ToolMeta, "slug" | "title" | "summary">

export function SubjectToolsSection({ tools, subjectId }: { tools: LooseTool[]; subjectId: number }) {
  if (tools.length === 0) return null
  return (
    <section aria-labelledby="subject-tools" className="space-y-3">
      <SectionHeader
        id="subject-tools"
        title="Herramientas"
        count={tools.length}
        hint="Funcionan en tu navegador, sin cuenta"
        href="/herramientas"
        linkLabel="Todas las herramientas →"
      />
      <ul className="grid list-none grid-cols-1 gap-2 sm:grid-cols-2">
        {tools.map((tool) => (
          <li key={tool.slug}>
            <ContentRow href={toolHref(tool.slug)} kind="tool" title={tool.title} meta={tool.summary} subjectId={subjectId} />
          </li>
        ))}
      </ul>
    </section>
  )
}

// Solo las entradas que ningún tema enseña (#698).
export function SubjectPostsSection({ posts, subjectId }: { posts: BlogPostMeta[]; subjectId: number }) {
  if (posts.length === 0) return null
  const shown = posts.slice(0, MAX_POSTS)
  return (
    <section aria-labelledby="subject-posts" className="space-y-3">
      <SectionHeader id="subject-posts" title="Del blog" count={posts.length} href="/blog" linkLabel="Ver en el blog →" />
      <ul className="grid list-none grid-cols-1 gap-2 sm:grid-cols-2">
        {shown.map((post) => (
          <li key={post.slug}>
            <ContentRow
              href={`/blog/${post.slug}`}
              kind="blog"
              title={post.question ?? post.title}
              subjectId={subjectId}
              meta={[post.series && `Serie · parte ${post.series.part}`, formatDate(post.date), post.estimatedReadTime].filter(Boolean).join(" · ")}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

export function SubjectAboutCard({ subject, summary }: { subject: PublicSubject; summary: string }) {
  const placements = subject.placements ?? []
  return (
    <section aria-labelledby="subject-about" className="rounded-xl border bg-muted/30 p-5 sm:p-6">
      <div className={placements.length > 0 ? "grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-10" : undefined}>
        <div className="space-y-2">
          <h2 id="subject-about" className="text-base font-semibold">
            Sobre {subject.name}
          </h2>
          <p className="max-w-[62ch] text-sm leading-relaxed text-muted-foreground">{summary}</p>
        </div>
        {placements.length > 0 && (
          <dl className="space-y-2">
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Se cursa en</dt>
            {placements.map((placement) => (
              <dd key={`${placement.degreeId}-${placement.year ?? ""}-${placement.semester ?? ""}`} className="text-sm">
                <Link href={`/grados/${placement.degreeId}`} className="font-medium hover:underline">
                  {placement.degreeName ?? "Grado"}
                </Link>
                {placement.year != null && <span className="text-muted-foreground"> · {formatYearLong(placement.year)}</span>}
              </dd>
            ))}
          </dl>
        )}
      </div>
    </section>
  )
}
