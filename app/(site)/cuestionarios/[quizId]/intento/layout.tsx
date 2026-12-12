import type { Metadata } from "next"
import { NO_INDEX_METADATA } from "@/lib/seo"

export const metadata: Metadata = { title: "Intento de cuestionario", ...NO_INDEX_METADATA }

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
