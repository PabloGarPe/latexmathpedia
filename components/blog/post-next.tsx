import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { BlogCover } from "@/components/blog/blog-cover"
import type { PostPlace } from "@/lib/content/post-places"
import type { NextStep } from "@/lib/content/post-next"
import type { BlogPostMeta } from "@/lib/content/posts"
import { placeLabel, unitsLabel } from "@/lib/content/blog-catalog"
import { themeTone } from "@/lib/content/post-fields"
import { sameSubjectName } from "@/lib/content/related"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

const FOCUS = "outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"

// Al final del artículo (#697): qué hacer ahora con el tema y, en las ideas, la siguiente.
export function PostNextSteps({ title, steps, tone }: { title: string; steps: NextStep[]; tone?: number }) {
  if (steps.length === 0) return null
  return (
    <section aria-labelledby="y-ahora" className="space-y-4">
      <h2 id="y-ahora" className="text-2xl font-bold tracking-tight text-balance">
        {title}
      </h2>
      <div className="divide-y overflow-hidden rounded-[14px] border bg-card">
        {steps.map((step) => (
          <div key={step.verb} className="flex flex-col sm:flex-row">
            <p className={cn("shrink-0 px-4 pt-3 text-[13px] font-semibold sm:w-28 sm:pt-4", tone != null ? getSubjectTheme(tone).text : "text-muted-foreground")}>{step.verb}</p>
            <ul className="m-0 min-w-0 flex-1 list-none divide-y p-0">
              {step.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={cn("flex min-h-16 items-center gap-3 px-4 py-2.5 sm:pl-0", FOCUS)}>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-[15px] leading-snug font-semibold">{link.title}</span>
                      <span className="text-[13px] text-muted-foreground">{link.hint}</span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}

export function NextIdea({ from, idea, place }: { from: BlogPostMeta; idea: BlogPostMeta; place?: PostPlace }) {
  const same = from.theme ? from.theme === idea.theme : !!from.subject && sameSubjectName(from.subject, idea.subject)
  const tone = place?.subjectId ?? themeTone(idea.theme)
  const where = [!same && placeLabel(idea), unitsLabel(place?.units.map((unit) => unit.name) ?? [])].filter(Boolean).join(" · ")
  const animations = idea.animations > 0 ? ` · ${idea.animations} ${idea.animations === 1 ? "animación" : "animaciones"}` : ""
  return (
    <section aria-labelledby="siguiente-idea" className="space-y-3.5">
      <h2 id="siguiente-idea" className="text-lg font-semibold">
        {!same ? (from.theme ? "Otra curiosidad" : "Otra idea") : from.theme ? `Sigue en «${placeLabel(from)}»` : "Siguiente idea de la asignatura"}
      </h2>
      <Link href={`/blog/${idea.slug}`} className={cn("flex overflow-hidden rounded-[14px] border bg-card", FOCUS)}>
        <span className="w-28 shrink-0 sm:h-32 sm:w-64">
          <BlogCover slug={idea.slug} subject={idea.subject} tone={tone} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col justify-center gap-1.5 px-4 py-3.5 sm:px-5">
          {where && <span className={cn("text-[12.5px] font-semibold", tone != null ? getSubjectTheme(tone).text : "text-muted-foreground")}>{where}</span>}
          <span className="text-[17px] leading-snug font-semibold text-balance">{idea.question ?? idea.title}</span>
          <span className="text-[13px] text-muted-foreground">
            {idea.estimatedReadTime} de lectura{animations}
          </span>
        </span>
      </Link>
    </section>
  )
}
