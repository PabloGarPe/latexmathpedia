import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import SubjectsCatalogPage from "./subjects-client"

export const metadata: Metadata = pageMetadata({
  title: "Apuntes por asignatura",
  description: "Catálogo de asignaturas de la Universidad de Oviedo con sus apuntes en PDF, temas y cuestionarios. Filtra por grado, curso y cuatrimestre.",
  path: "/asignaturas",
})

export default function Page() {
  return <SubjectsCatalogPage />
}
