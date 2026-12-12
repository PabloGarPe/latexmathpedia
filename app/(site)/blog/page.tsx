import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import { BlogExplorer } from "@/components/blog/blog-explorer"
import { PageContainer, PageHeader, PageIntro } from "@/components/page-shell"
import { getAllBlogPosts } from "@/lib/content/posts"
import { JsonLd } from "@/components/seo/json-ld"
import { breadcrumbJsonLd } from "@/lib/seo/json-ld"

export const metadata: Metadata = pageMetadata({
  title: "Blog",
  description:
    "Artículos y ejercicios resueltos de matemáticas e informática: análisis, álgebra, estadística y más, por asignatura y en series.",
  path: "/blog",
})

export default function BlogIndex() {
  const posts = getAllBlogPosts()

  return (
    <PageContainer>
      <JsonLd data={breadcrumbJsonLd([{ name: "Blog", path: "/blog" }])} />
      <PageHeader title="Blog" />
      <PageIntro>
        Artículos y ejercicios resueltos de matemáticas e informática, escritos con fórmulas en LaTeX. Se agrupan por asignatura y, cuando constan
        de varias partes, en series. Filtra por asignatura o busca por título para encontrar lo que necesitas.
      </PageIntro>

      <BlogExplorer posts={posts} />
    </PageContainer>
  )
}
