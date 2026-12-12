import { BlogExplorer } from "@/components/blog/blog-explorer"
import { PageContainer, PageHeader } from "@/components/page-shell"
import { getAllBlogPosts } from "@/lib/content/posts"

export default function BlogIndex() {
  const posts = getAllBlogPosts()

  return (
    <PageContainer>
      <PageHeader title="Blog de Matemáticas" />

      <BlogExplorer posts={posts} />
    </PageContainer>
  )
}
