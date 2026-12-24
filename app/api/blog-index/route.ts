import { getAllBlogPosts } from "@/lib/content/posts"

// Índice del blog para el buscador global (que corre en cliente y no puede leer content/posts).
// Se genera al compilar, igual que las páginas del blog.
export const dynamic = "force-static"

export function GET() {
  return Response.json(
    getAllBlogPosts().map(({ slug, title, kind, theme, question, description, tags, keywords }) => ({ slug, title, kind, theme, question, description, tags, keywords })),
  )
}
