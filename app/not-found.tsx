import type { Metadata } from "next"
import { ContentUnavailable } from "@/components/content-unavailable"

export const metadata: Metadata = { title: "Página no encontrada" }

// 404 de las URLs que no encajan con ninguna ruta (sin menú: no hay layout de sitio). Sin esto, Next
// saca su 404 en inglés.
export default function NotFound() {
  return (
    <ContentUnavailable
      title="Página no encontrada"
      description="La dirección no existe o el contenido ya no está disponible."
      backLabel="Ir al inicio"
    />
  )
}
