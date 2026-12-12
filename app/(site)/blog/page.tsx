import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import { BlogExplorer } from "@/components/blog/blog-explorer"
import { PageContainer, PageHeader } from "@/components/page-shell"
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

      <BlogExplorer posts={posts} />
    </PageContainer>
  )
}
