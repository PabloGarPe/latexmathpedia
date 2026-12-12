import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import AboutUsPage from "./about-client"
import { JsonLd } from "@/components/seo/json-ld"
import { breadcrumbJsonLd } from "@/lib/seo/json-ld"

export const metadata: Metadata = pageMetadata({
  title: "Sobre MathTexpedia",
  description: "Quiénes somos y por qué creamos MathTexpedia, el repositorio de apuntes de Informática y Matemáticas de la Universidad de Oviedo.",
  path: "/sobre-nosotros",
})

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: "Sobre MathTexpedia", path: "/sobre-nosotros" }])} />
      <AboutUsPage />
    </>
  )
}
