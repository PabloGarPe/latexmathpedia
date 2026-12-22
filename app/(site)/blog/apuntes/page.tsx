import type { Metadata } from "next"
import { BlogListing } from "@/components/blog/blog-listing"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Apuntes en web de matemáticas e informática",
  description:
    "Temas enteros para leer en el navegador, con fórmulas y demostraciones: Análisis III, Inferencia, Optimización de Redes, Bases de Datos y más.",
  path: "/blog/apuntes",
})

// Los nombres de los temas salen del backend (con la caché de `fetch`): por petición, como el resto de catálogos.
export const dynamic = "force-dynamic"

export default function Page() {
  return <BlogListing kind="apuntes" />
}
