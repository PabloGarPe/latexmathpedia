"use client"

import Link from "next/link"
import { UserAvatar } from "@/components/user-avatar"
import type { PDFDto } from "@/lib/api/pdfs"
import { authorLabel } from "@/lib/content/types"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"
import { PdfRatingCard } from "./pdf-rating"

export const formatPdfDate = (iso?: string | null, options: Intl.DateTimeFormatOptions = { dateStyle: "medium" }) => {
  if (!iso) return null
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? null : date.toLocaleDateString("es-ES", options)
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b py-2.5 text-sm last:border-b-0">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right">{children}</dd>
    </div>
  )
}

// Pestaña "Detalles" del panel: valoración, ficha y descripción.
export function PdfDetails({
  pdfId,
  pdf,
  ratingEnabled,
  onWantComment,
}: {
  pdfId: number
  pdf?: PDFDto
  ratingEnabled: boolean
  onWantComment: () => void
}) {
  const authors = pdf?.authors ?? []
  const updated = formatPdfDate(pdf?.lastTimeEdited)
  const subjectId = pdf?.subject?.id

  return (
    <div className="space-y-5 p-4">
      <PdfRatingCard pdfId={pdfId} enabled={ratingEnabled} summary={pdf?.rating} onWantComment={onWantComment} />

      <dl>
        {pdf?.subject?.name && (
          <Row label="Asignatura">
            {subjectId != null ? (
              <Link
                href={`/dashboard/subjects/${subjectId}`}
                className={cn("font-medium hover:underline", getSubjectTheme(subjectId).text)}
              >
                {pdf.subject.name}
                {pdf.subjectUnit?.name && ` · ${pdf.subjectUnit.name}`}
              </Link>
            ) : (
              pdf.subject.name
            )}
          </Row>
        )}
        {updated && <Row label="Actualizado">{updated}</Row>}
        {pdf?.viewCount != null && <Row label="Vistas">{pdf.viewCount.toLocaleString("es-ES")}</Row>}
        {authors.length > 0 && (
          <Row label={authors.length === 1 ? "Autor" : "Autores"}>
            {/* Principal primero. Los nombres no son enlaces: no hay perfil público de otros usuarios. */}
            <ul className="flex flex-col items-end gap-1.5">
              {authors.map((author, index) => (
                <li key={author.id ?? index} className="flex items-center gap-1.5">
                  <UserAvatar user={author} className="h-5 w-5 text-[10px]" />
                  <span className={author.username ? undefined : "italic text-muted-foreground"}>{authorLabel(author)}</span>
                  {index === 0 && authors.length > 1 && <span className="text-xs text-muted-foreground">(principal)</span>}
                </li>
              ))}
            </ul>
          </Row>
        )}
      </dl>

      {pdf?.description && <p className="whitespace-pre-line text-sm text-muted-foreground">{pdf.description}</p>}
    </div>
  )
}
