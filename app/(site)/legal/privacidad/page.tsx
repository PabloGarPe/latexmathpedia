import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import PrivacyPolicyPage from "./privacy-client"

export const metadata: Metadata = pageMetadata({
  title: "Política de privacidad",
  description: "Cómo trata MathTexpedia tus datos personales y qué derechos tienes sobre ellos.",
  path: "/legal/privacidad",
})

export default function Page() {
  return <PrivacyPolicyPage />
}
