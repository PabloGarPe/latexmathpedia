import Link from "next/link"
import { ThumbsUp } from "lucide-react"
import { RichText } from "@/components/rich-text"
import type { PDFDto } from "@/lib/api/pdfs"
import { authorLabel } from "@/lib/content/types"
import { formatPdfDate } from "@/lib/format-date"
import { positiveRatio } from "@/lib/pdf-rating"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"
import { PdfKindBadge, SolutionBadge } from "@/components/pdf-kind-badge"
import { examMeta, kindOf } from "@/lib/pdf-kind"
import { PdfPreview } from "./pdf-preview"
import { PdfPublicComments } from "./pdf-public-comments"

// Ficha pública de un PDF, renderizada en el servidor: es lo que ve quien no tiene cuenta y lo que
// indexa el buscador. El PDF completo no está en la página.
export function PdfLanding({ id, pdf, ideas }: { id: number; pdf: PDFDto; ideas?: React.ReactNode }) {
  const subjectId = pdf.subject?.id
  const unit = pdf.subjectUnit
  const authors = (pdf.authors ?? []).map(authorLabel)
  const updated = formatPdfDate(pdf.lastTimeEdited, { day: "numeric", month: "short", year: "numeric" })
  const ratio = positiveRatio(pdf.rating)
  const outline = pdf.outline ?? []
  const kind = kindOf(pdf)

  return (
    <article className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6">
      <header className="space-y-1">
        {pdf.subject?.name && subjectId != null && (
          <p className={cn("text-[13px] font-medium", getSubjectTheme(subjectId).text)}>
            <Link href={`/asignaturas/${subjectId}`} className="hover:underline">
              {pdf.subject.name}
            </Link>
            {unit?.name && (
              <>
                {" · "}
                <Link href={`/asignaturas/${subjectId}?unit=${unit.id}`} className="hover:underline">
                  {unit.name}
                </Link>
              </>
            )}
          </p>
        )}
        <h1 className="text-2xl font-bold tracking-tight">{pdf.name ?? "Apuntes"}</h1>
        {/* El tipo y, en un examen, su curso y convocatoria (#378). Los apuntes no llevan chapa: son lo habitual. */}
        {kind !== "NOTES" && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
            <PdfKindBadge kind={kind} />
            {kind === "EXAM" && examMeta({ ...pdf, hasSolutions: false }, { year: true }) && <span>{examMeta({ ...pdf, hasSolutions: false }, { year: true })}</span>}
            {kind === "EXAM" && pdf.hasSolutions && <SolutionBadge />}
          </p>
        )}
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-muted-foreground [&>*+*]:before:mr-1.5 [&>*+*]:before:content-['·']">
          {authors.length > 0 && <span>{authors.join(", ")}</span>}
          {updated && <span>Actualizado el {updated}</span>}
          {pdf.pageCount != null && (
            <span>
              {pdf.pageCount} {pdf.pageCount === 1 ? "página" : "páginas"}
            </span>
          )}
          {ratio !== null && (
            <span className="inline-flex items-center gap-1 font-medium text-green-700 dark:text-green-400">
              <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
              {ratio} % útil
            </span>
          )}
        </p>
      </header>

      {ideas}

      {pdf.summary && (
        <section className="space-y-2">
          <h2 className="text-base font-semibold">Resumen</h2>
          <RichText content={pdf.summary} className="text-sm leading-relaxed" />
        </section>
      )}

      {/* `pdf-viewer`: selector de la parte restringida en los datos estructurados (apuntes/[pdfId]/page.tsx). */}
      <section className="pdf-viewer" aria-label="Vista previa del documento">
        <PdfPreview
          pdfId={id}
          accessLevel={pdf.accessLevel}
          hasPreview={pdf.hasPreview ?? false}
          pageCount={pdf.pageCount}
        />
      </section>

      {outline.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-base font-semibold">Índice</h2>
          <ul className="space-y-1 text-sm">
            {outline.map((entry, index) => (
              <li key={index} style={{ paddingLeft: ((entry.level ?? 1) - 1) * 16 }}>
                {entry.title}
              </li>
            ))}
          </ul>
        </section>
      )}

      <PdfPublicComments pdfId={id} />
    </article>
  )
}
