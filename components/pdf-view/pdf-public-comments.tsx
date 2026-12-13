"use client"

import { Suspense } from "react"
import { PdfComments, useCommentTotal } from "@/components/comments/pdf-comments"

// Comentarios publicados, debajo de la ficha pública. Sin sesión son de solo lectura.
export function PdfPublicComments({ pdfId }: { pdfId: number }) {
  const total = useCommentTotal(pdfId)
  return (
    <section id="comments" className="space-y-3">
      <h2 className="text-base font-semibold">Comentarios{total !== undefined && ` (${total})`}</h2>
      <div className="overflow-hidden rounded-lg border">
        {/* useSearchParams (?comment=ID) exige el límite de Suspense. */}
        <Suspense fallback={null}>
          <PdfComments pdfId={pdfId} />
        </Suspense>
      </div>
    </section>
  )
}
