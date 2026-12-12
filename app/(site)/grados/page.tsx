import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import DegreesCatalogPage from "./degrees-client"

export const metadata: Metadata = pageMetadata({
  title: "Grados y planes de estudio",
  description: "Planes de estudio de los grados en Informática y Matemáticas, curso a curso, con los apuntes y cuestionarios de cada asignatura.",
  path: "/grados",
})

export default function Page() {
  return <DegreesCatalogPage />
}
