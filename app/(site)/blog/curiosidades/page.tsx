import type { Metadata } from "next"
import { BlogListing } from "@/components/blog/blog-listing"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Curiosidades de matemáticas e informática con animaciones",
  description:
    "Por qué un QR roto se lee, cómo se acuerda un secreto a gritos o si conviene cambiar de puerta: curiosidades que se tocan, sin haber estudiado nada.",
  path: "/blog/curiosidades",
})

// Los nombres de los temas salen del backend (con la caché de `fetch`): por petición, como el resto de catálogos.
export const dynamic = "force-dynamic"

export default function Page() {
  return <BlogListing tab="curiosidad" />
}
