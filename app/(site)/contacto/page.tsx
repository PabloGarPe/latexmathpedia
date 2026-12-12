import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import ContactUsPage from "./contact-client"

export const metadata: Metadata = pageMetadata({
  title: "Contacto",
  description: "Contacta con el equipo de MathTexpedia para resolver dudas, sugerir mejoras o avisar de errores.",
  path: "/contacto",
})

export default function Page() {
  return <ContactUsPage />
}
