import type { Metadata } from "next"
import { BlogListing } from "@/components/blog/blog-listing"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Ejercicios resueltos de matemáticas e informática",
  description:
    "Ejercicios resueltos paso a paso de Análisis III, Probabilidad y Estadística, Bases de Datos y Fundamentos de Computadores, por asignatura y en orden.",
  path: "/blog/ejercicios",
})

// Los nombres de los temas salen del backend (con la caché de `fetch`): por petición, como el resto de catálogos.
export const dynamic = "force-dynamic"

export default function Page() {
  return <BlogListing kind="ejercicios" />
}
