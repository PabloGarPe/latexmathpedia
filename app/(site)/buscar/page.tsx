import type { Metadata } from "next"
import { NO_INDEX_METADATA } from "@/lib/seo"
import SearchPage from "./search-client"

// Resultados de una búsqueda interna: no tienen sentido en el índice.
export const metadata: Metadata = { title: "Buscar", ...NO_INDEX_METADATA }

export default function Page() {
  return <SearchPage />
}
