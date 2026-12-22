"use client"

import type { ReactNode } from "react"
import PdfViewerPage from "@/app/(site)/apuntes/[pdfId]/pdf-client"
import { useAuth } from "@/contexts/auth-context"
import type { PDFDto } from "@/lib/api/pdfs"

// Sin sesión (y mientras se comprueba, que es lo que sale en el HTML del servidor) se ve la ficha
// pública; con sesión, el visor de siempre.
export function PdfAccess({ pdf, publicView, ideas }: { pdf: PDFDto; publicView: ReactNode; ideas?: ReactNode }) {
  const { isAuthenticated, loading } = useAuth()
  if (!loading && isAuthenticated) return <PdfViewerPage initialPdf={pdf} planView={publicView} ideas={ideas} />
  return <>{publicView}</>
}
