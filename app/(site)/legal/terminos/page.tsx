import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import TermsOfServicePage from "./terms-client"

export const metadata: Metadata = pageMetadata({
  title: "Términos de servicio",
  description: "Condiciones de uso de MathTexpedia: contenidos, cuentas de usuario y responsabilidades.",
  path: "/legal/terminos",
})

export default function Page() {
  return <TermsOfServicePage />
}
