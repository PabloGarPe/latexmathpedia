import type { Metadata } from "next"
import { pageMetadata } from "@/lib/seo"
import CookiesPolicyPage from "./cookies-client"

export const metadata: Metadata = pageMetadata({
  title: "Política de cookies",
  description: "Qué cookies usa MathTexpedia, para qué sirven y cómo gestionarlas.",
  path: "/legal/cookies",
})

export default function Page() {
  return <CookiesPolicyPage />
}
