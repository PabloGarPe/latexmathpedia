import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import AboutUsPage from "./about-client"

export const metadata: Metadata = pageMetadata({
  title: "Sobre MathTexpedia",
  description: "Quiénes somos y por qué creamos MathTexpedia, el repositorio de apuntes de Informática y Matemáticas de la Universidad de Oviedo.",
  path: "/sobre-nosotros",
})

export default function Page() {
  return <AboutUsPage />
}
