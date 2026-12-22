import type { Metadata } from "next"
import { BlogListing } from "@/components/blog/blog-listing"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Blog: las ideas detrás de cada tema",
  description:
    "Conceptos de matemáticas e informática explicados con animaciones que se tocan: qué idea hay detrás de cada tema, por asignatura y sin cuenta.",
  path: "/blog",
})

// Los nombres de los temas salen del backend (con la caché de `fetch`): por petición, como el resto de catálogos.
export const dynamic = "force-dynamic"

export default function Page() {
  return <BlogListing kind="idea" />
}
