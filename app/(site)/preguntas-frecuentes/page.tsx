import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import FAQPage from "./faq-client"
import { JsonLd } from "@/components/seo/json-ld"
import { FAQ_CATEGORIES } from "@/lib/faq"
import { breadcrumbJsonLd, faqPageJsonLd } from "@/lib/seo/json-ld"

export const metadata: Metadata = pageMetadata({
  title: "Preguntas frecuentes",
  description: "Respuestas a las dudas habituales sobre MathTexpedia: qué es, cómo usar los apuntes, cuestionarios y cómo colaborar.",
  path: "/preguntas-frecuentes",
})

export default function Page() {
  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([{ name: "Preguntas frecuentes", path: "/preguntas-frecuentes" }]),
          faqPageJsonLd(FAQ_CATEGORIES.flatMap((category) => category.questions)),
        ]}
      />
      <FAQPage />
    </>
  )
}
