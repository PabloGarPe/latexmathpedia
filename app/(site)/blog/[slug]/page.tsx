import fs from "fs"
import path from "path"
import matter from "gray-matter"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { BlogSeriesNav } from "@/components/blog/blog-series-nav"
import { PostAside } from "@/components/blog/post-aside"
import { NextIdea, PostNextSteps } from "@/components/blog/post-next"
import MDXContent from "@/components/mdx-content"
import { mdxComponents } from "@/components/mdx/components"
import { JsonLd } from "@/components/seo/json-ld"
import { BreadcrumbLabel } from "@/contexts/breadcrumb-label-context"
import { getSeriesParts } from "@/lib/content/blog"
import { BLOG_TABS, placeLabel, shortSubject, subjectKey, tabOf, unitsLabel } from "@/lib/content/blog-catalog"
import { outlineOf } from "@/lib/content/headings"
import { themeTone } from "@/lib/content/post-fields"
import { postNext } from "@/lib/content/post-next"
import { getPostPlaces } from "@/lib/content/post-places"
import { getAllBlogPosts } from "@/lib/content/posts"
import { subjectHref } from "@/lib/routes"
import { pageMetadata, truncateDescription } from "@/lib/seo"
import { blogPostingJsonLd, breadcrumbJsonLd } from "@/lib/seo/json-ld"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn, formatDate } from "@/lib/utils"

// Todos los posts se conocen en el build: cualquier otro slug da 404 y nunca se construye una ruta de fichero con él
export const dynamicParams = false

export async function generateStaticParams() {
  const postsDir = path.join(process.cwd(), "content/posts")
  const filenames = fs.readdirSync(postsDir)

  return filenames.map((file) => ({
    slug: file.replace(/\.mdx?$/, ""),
  }))
}

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const { title, description, date, updated } = getAllBlogPosts().find((post) => post.slug === slug) ?? {}
  if (!title) notFound()

  return pageMetadata({
    title,
    description: truncateDescription(description || `${title}. Artículo del blog de MathTexpedia.`),
    path: `/blog/${slug}`,
    type: "article",
    publishedTime: date,
    modifiedTime: updated,
    generatedImage: true,
  })
}

export default async function BlogPost({ params }: Props) {
  const { slug } = await params
  const post = getAllBlogPosts().find((candidate) => candidate.slug === slug)
  if (!post) notFound()
  const { content } = matter(fs.readFileSync(path.join(process.cwd(), "content/posts", `${slug}.mdx`), "utf-8"))

  const place = (await getPostPlaces([post])).get(slug) ?? { units: [] }
  const { steps, idea, ideaPlace } = await postNext(post, place, content)
  const outline = outlineOf(content)
  const parts = post.series ? getSeriesParts(getAllBlogPosts(), post.series.id) : []
  const seriesNav = post.series && <BlogSeriesNav title={post.series.title} parts={parts} slug={slug} />

  const tab = BLOG_TABS.find((item) => item.tab === tabOf(post))!
  const parents = tab.tab === "idea" ? [] : [{ label: tab.label, href: tab.href }]
  const unitLabel = unitsLabel(place.units.map((unit) => unit.name))
  // «el tema 1», «los temas 2 y 3»; un tema con otro nombre, tal cual.
  const theUnit = unitLabel?.replace(/^Tema (?=\d)/, "el tema ").replace(/^Temas (?=\d)/, "los temas ")
  const notes = steps.find((step) => step.verb === "Estudia")?.links[0]
  const companion =
    post.kind === "idea" && place.subjectId != null && theUnit && notes
      ? { subjectId: place.subjectId, label: `Acompaña ${theUnit.startsWith("el ") ? `al ${theUnit.slice(3)}` : `a ${theUnit}`} de ${shortSubject(post.subject)}`, href: notes.href }
      : undefined
  // El código animado con su diagrama necesita todo el ancho: ahí la columna de al lado va tumbada bajo la cabecera.
  const wide = /^<CodeSteps/m.test(content)

  const meta = [
    formatDate(post.date),
    post.updated && post.updated !== post.date && `Actualizado el ${formatDate(post.updated)}`,
    `${post.estimatedReadTime} de lectura`,
    post.animations > 0 && `${post.animations} ${post.animations === 1 ? "animación" : "animaciones"}`,
  ].filter(Boolean)

  return (
    <div className="mx-auto w-full max-w-[1130px] px-4 py-6 sm:px-8 lg:py-8">
      <BreadcrumbLabel label={post.title} parents={parents} />
      <JsonLd
        data={[
          breadcrumbJsonLd([{ name: "Blog", path: "/blog" }, ...parents.map(({ label, href }) => ({ name: label, path: href })), { name: post.title, path: `/blog/${slug}` }]),
          blogPostingJsonLd({ slug, title: post.title, description: post.description, date: post.date, updated: post.updated, tags: post.tags }),
        ]}
      />

      <div className={wide ? "space-y-8" : "grid grid-cols-1 gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_260px] lg:grid-rows-[auto_1fr]"}>
        <header className="max-w-3xl space-y-3.5">
          <p className="flex flex-wrap items-center gap-2 text-[13.5px]">
            <Link href={tab.href} className="font-medium text-muted-foreground hover:text-foreground">
              {tab.label}
            </Link>
            {post.theme && (
              <>
                <span aria-hidden="true" className="text-muted-foreground">
                  /
                </span>
                <Link href={`${tab.href}#${subjectKey(post)}`} className={cn("font-semibold hover:underline", getSubjectTheme(themeTone(post.theme)).text)}>
                  {placeLabel(post)}
                </Link>
              </>
            )}
            {post.subject && (
              <>
                <span aria-hidden="true" className="text-muted-foreground">
                  /
                </span>
                {place.subjectId != null ? (
                  <Link href={subjectHref(place.subjectId, place.units[0]?.id)} className={cn("font-semibold hover:underline", getSubjectTheme(place.subjectId).text)}>
                    {[shortSubject(post.subject), unitLabel].filter(Boolean).join(", ")}
                  </Link>
                ) : (
                  <span className="font-semibold">{shortSubject(post.subject)}</span>
                )}
              </>
            )}
          </p>
          <h1 className="text-3xl leading-tight font-bold tracking-tight text-balance md:text-4xl">{post.title}</h1>
          <p className="text-[13.5px] text-muted-foreground">{meta.join(" · ")}</p>
        </header>

        <div className={wide ? undefined : "lg:col-start-2 lg:row-span-2 lg:row-start-1"}>
          <PostAside companion={companion} headings={outline.headings} strip={wide} />
        </div>

        <article className="min-w-0 space-y-10">
          {seriesNav}
          <MDXContent source={content} components={mdxComponents({ source: slug })} outline={outline} />
          {seriesNav}
          <PostNextSteps
            title={theUnit ? (post.kind === "idea" ? `Ya tienes la idea. Ahora, ${theUnit}` : `Sigue con ${theUnit}`) : post.theme ? "Si quieres la teoría" : "Para seguir"}
            steps={steps}
            tone={place.subjectId ?? themeTone(post.theme)}
          />
          {idea && <NextIdea from={post} idea={idea} place={ideaPlace} />}
        </article>
      </div>
    </div>
  )
}
