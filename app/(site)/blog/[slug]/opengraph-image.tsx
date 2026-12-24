import { THEME_LABELS } from "@/lib/content/post-fields"
import { getAllBlogPosts } from "@/lib/content/posts"
import { OG_CONTENT_TYPE, OG_SIZE, ogImage } from "@/lib/seo/og-image"

export const alt = "Artículo del blog de MathTexpedia"
export const size = OG_SIZE
export const contentType = OG_CONTENT_TYPE

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return ogImage(async () => {
    const post = getAllBlogPosts().find((p) => p.slug === slug)
    // Sin asignatura es un post general; el color es el de la marca (el post solo guarda el nombre).
    return post ? { kind: "Blog", title: post.title, subtitle: post.subject ?? (post.theme ? THEME_LABELS[post.theme] : post.tags[0]) } : null
  })
}
