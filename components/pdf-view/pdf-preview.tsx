"use client"

import Link from "next/link"
import { Lock } from "lucide-react"
import PdfViewer from "@/components/pdf-viewer"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/auth-context"
import { usePdfContent, usePdfPreview } from "@/hooks/api/use-pdfs"
import type { PDFDto } from "@/lib/api/pdfs"
import { loginHref, registerHref } from "@/lib/auth-links"

// Lo que se puede leer desde la ficha pública: el PDF entero si es PUBLIC y, si no, las primeras
// páginas con la llamada a registrarse (o al plan) al final.
export function PdfPreview({
  pdfId,
  accessLevel,
  hasPreview,
  pageCount,
}: {
  pdfId: number
  accessLevel: PDFDto["accessLevel"]
  hasPreview: boolean
  pageCount?: number | null
}) {
  const { loading } = useAuth()
  const free = accessLevel === "PUBLIC"
  // Se espera a saber si hay sesión: con ella esta vista se sustituye por el visor completo.
  const full = usePdfContent(pdfId, !loading && free)
  const preview = usePdfPreview(pdfId, !loading && !free && hasPreview)
  const { data, isError } = free ? full : preview

  const cta = free ? undefined : <PreviewCta pdfId={pdfId} premium={accessLevel === "PREMIUM"} pageCount={pageCount} />

  if (!free && (!hasPreview || isError)) return cta
  if (isError) return <p className="rounded-lg border py-8 text-center text-destructive">No se pudo cargar el PDF.</p>
  if (!data) return <div className="h-[80dvh] min-h-105 animate-pulse rounded-lg border bg-muted" />

  return <PdfViewer data={data} endOfDocument={cta} />
}

function PreviewCta({ pdfId, premium, pageCount }: { pdfId: number; premium: boolean; pageCount?: number | null }) {
  const { isAuthenticated } = useAuth()
  const path = `/apuntes/${pdfId}`
  const whole = pageCount ? `las ${pageCount} páginas` : "el documento completo"

  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border bg-card px-4 py-8 text-center">
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-muted">
        <Lock className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="text-balance font-semibold">
        {premium ? "Este documento requiere un plan" : `Crea una cuenta gratis para ver ${whole}`}
      </p>
      {premium && (
        <p className="text-sm text-muted-foreground">
          Forma parte del contenido de pago de Mathtexpedia. Los planes todavía no están disponibles.
        </p>
      )}
      {!isAuthenticated && (
        <div className="flex flex-wrap justify-center gap-2">
          {!premium && (
            <Button asChild>
              <Link href={registerHref(path)}>Crear cuenta gratis</Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link href={loginHref(path)}>Iniciar sesión</Link>
          </Button>
        </div>
      )}
    </div>
  )
}
