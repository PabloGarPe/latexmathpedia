import type { Metadata } from "next"
import { ContentUnavailable } from "@/components/content-unavailable"

export const metadata: Metadata = { title: "Página no encontrada" }

// 404 de las páginas del sitio (`notFound()` en una ficha inexistente), con el menú y el pie.
export default function NotFound() {
  return (
    <ContentUnavailable
      title="Página no encontrada"
      description="La dirección no existe o el contenido ya no está disponible. Prueba a buscarlo desde el inicio o en las asignaturas."
      backLabel="Ir al inicio"
    />
  )
}
