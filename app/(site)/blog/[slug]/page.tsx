import fs from "fs"
import path from "path"
import matter from "gray-matter"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent } from "@/components/ui/card"
import { CalendarIcon, Clock, RefreshCw } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Button } from "@/components/ui/button"
import { formatDate } from "@/lib/utils"
import MDXContent from "@/components/mdx-content"
import { DemBox } from '@/components/mdx/DemBox';
import { EjBox } from '@/components/mdx/EjBox';
import { EjemBox } from '@/components/mdx/EjemBox';
import { Diagram } from '@/components/mdx/Diagram';
import { BlogSeriesNav } from "@/components/blog/blog-series-nav"
import { getSeriesParts } from "@/lib/content/blog"
import { getAllBlogPosts, type BlogPostMeta } from "@/lib/content/posts"
import { postsOfSubject, sameSubjectName } from "@/lib/content/related"
import { getPublicQuizzes, getPublicSubjects, getSubjectPdfs } from "@/lib/api/server"
import { RelatedContent, type RelatedGroup } from "@/components/related-content"
import { DIFFICULTY_LABEL } from "@/components/ui/quiz-difficulty-badge"
import { BreadcrumbLabel } from "@/contexts/breadcrumb-label-context"
import { pageMetadata, truncateDescription } from "@/lib/seo"
import type { Metadata } from "next"
import { JsonLd } from "@/components/seo/json-ld"
import { blogPostingJsonLd, breadcrumbJsonLd } from "@/lib/seo/json-ld"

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

// Enlaces al resto del contenido de la asignatura del post (asignatura, PDFs, cuestionarios y otros
// artículos). El post guarda solo el nombre de la asignatura: se enlaza por nombre. Si el backend
// falla, el bloque sale sin la parte de la API (la página se regenera cada 10 min, ver lib/api/server.ts).
async function relatedGroups(post: BlogPostMeta | undefined, slug: string): Promise<RelatedGroup[]> {
  const all = getAllBlogPosts()
  const seriesId = post?.series?.id
  const notSameSeries = (other: BlogPostMeta) => !(seriesId && other.series?.id === seriesId)
  const sameSubject = postsOfSubject(all, post?.subject, slug).filter(notSameSeries)
  // Sin asignatura (o sin otros posts de ella), los más recientes.
  const morePosts = (sameSubject.length > 0 ? sameSubject : all.filter((other) => other.slug !== slug && notSameSeries(other))).slice(0, 5)

  const groups: RelatedGroup[] = []
  if (post?.subject) {
    try {
      const subject = (await getPublicSubjects()).find((candidate) => sameSubjectName(candidate.name, post.subject))
      if (subject?.id != null) {
        const [pdfs, quizzes] = await Promise.all([getSubjectPdfs(subject.id), getPublicQuizzes()])
        groups.push(
          { title: "Asignatura", links: [{ href: `/asignaturas/${subject.id}`, label: subject.name ?? post.subject }] },
          {
            title: "Apuntes en PDF",
            links: pdfs.slice(0, 6).map((pdf) => ({ href: `/apuntes/${pdf.id}`, label: pdf.name ?? "Apuntes", hint: pdf.subjectUnit?.name })),
          },
          {
            title: "Cuestionarios",
            links: quizzes
              .filter((quiz) => quiz.subject?.id === subject.id)
              .slice(0, 6)
              .map((quiz) => ({ href: `/cuestionarios/${quiz.id}`, label: quiz.name ?? "Cuestionario", hint: quiz.difficulty ? DIFFICULTY_LABEL[quiz.difficulty] : undefined })),
          },
        )
      }
    } catch {
      // Sin backend: solo los artículos.
    }
  }
  groups.push({
    title: sameSubject.length > 0 ? `Más artículos de ${post?.subject}` : "Más artículos",
    links: morePosts.map((other) => ({ href: `/blog/${other.slug}`, label: other.title })),
  })
  return groups
}

export default async function BlogPost({ params }: Props) {
  const { slug } = await params;

  const filePath = path.join(process.cwd(), "content/posts", `${slug}.mdx`);
  const file = fs.readFileSync(filePath, "utf-8");
  const { content, data } = matter(file);

  // Calcular tiempo estimado de lectura (promedio 200 palabras/minuto)
  const wordCount = content.split(/\s+/).length;
  const estimatedReadTime = `${Math.ceil(wordCount / 80)} min`;

  const tags = (data.tags as string[]) || [];
  const subject = typeof data.subject === "string" ? data.subject : undefined;
  const series =
    typeof data.series === "string"
      ? { title: typeof data.seriesTitle === "string" ? data.seriesTitle : data.series, parts: getSeriesParts(getAllBlogPosts(), data.series) }
      : null;
  const seriesNav = series && <BlogSeriesNav title={series.title} parts={series.parts} slug={slug} />;

  const post = getAllBlogPosts().find((p) => p.slug === slug);
  const related = await relatedGroups(post, slug);

  return (
    <div className="container max-w-[1200px] mx-auto py-6">
      <BreadcrumbLabel label={String(data.title)} />
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Blog", path: "/blog" },
            { name: String(data.title), path: `/blog/${slug}` },
          ]),
          blogPostingJsonLd({ slug, title: String(data.title), description: post?.description, date: post?.date, updated: post?.updated, tags }),
        ]}
      />
      <div className="mb-6">
        <Link href="/blog">
          <Button variant="ghost" size="sm" className="mb-4">
            ← Volver a Blog
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="pt-6">
          <article className="space-y-6">
            <div>
              <h1 className="text-3xl md:text-4xl font-bold tracking-tight">{data.title}</h1>

              <div className="flex flex-wrap gap-2 mt-4">
                {subject && <Badge>{subject}</Badge>}
                {tags.filter((tag) => tag.toLowerCase() !== subject?.toLowerCase()).map((tag) => (
                  <Badge key={tag} variant="secondary">{tag}</Badge>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 mt-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4" />
                  <span>{formatDate(data.date as string)}</span>
                </div>
                {post?.updated && post.updated !== post.date && (
                  <div className="flex items-center gap-2">
                    <RefreshCw className="h-4 w-4" />
                    <span>Actualizado el {formatDate(post.updated)}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  <span>{estimatedReadTime} de lectura</span>
                </div>
              </div>
            </div>

            {seriesNav}

            <Separator className="my-4" />

            <MDXContent source={content} components={{ DemBox, EjBox, EjemBox, Diagram }} />

            {seriesNav}
          </article>
        </CardContent>
      </Card>

      <RelatedContent groups={related} className="mt-8 px-1" />
    </div>
  );
}
