import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import FAQPage from "./faq-client"

export const metadata: Metadata = pageMetadata({
  title: "Preguntas frecuentes",
  description: "Respuestas a las dudas habituales sobre MathTexpedia: qué es, cómo usar los apuntes, cuestionarios y cómo colaborar.",
  path: "/preguntas-frecuentes",
})

export default function Page() {
  return <FAQPage />
}
