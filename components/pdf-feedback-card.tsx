"use client"

import { useEffect, useMemo, useState } from "react"
import { parseTime } from "@/lib/continue"
import Link from "next/link"
import { FileText, ThumbsDown, ThumbsUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/auth-context"
import { useMe } from "@/hooks/api/use-profile"
import { useMyPdfVotes, useMyRecentPdfs, useVotePdf } from "@/hooks/api/use-pdfs"
import { useToast } from "@/hooks/use-toast"
import type { PDFDto, PdfVote } from "@/lib/api/pdfs"
import { OPENED_MAX_AGE_MS, isFeedbackSnoozed, snoozeFeedback } from "@/lib/pdf-feedback-storage"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn, formatRelativeTime } from "@/lib/utils"

const MAX_ROWS = 3

function FeedbackRow({ pdf, openedAt, onDone }: { pdf: PDFDto; openedAt: number; onDone: (id: number) => void }) {
  const toast = useToast()
  const { mutate, isPending } = useVotePdf(pdf.id as number)
  const theme = getSubjectTheme(pdf.subject?.id)

  const vote = (value: PdfVote) =>
    mutate(value, {
      onSuccess: () => onDone(pdf.id as number),
      onError: () => toast.error("No se pudo guardar tu valoración."),
    })

  return (
    <li className="flex items-center gap-3 border-t py-2.5">
      <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-lg", theme.chip)}>
        <FileText className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <Link href={`/apuntes/${pdf.id}`} className="block truncate text-sm font-semibold hover:underline">
          {pdf.name}
        </Link>
        <p className="truncate text-xs text-muted-foreground">
          {pdf.subject?.name ? `${pdf.subject.name} · ` : ""}
          {formatRelativeTime(new Date(openedAt).toISOString())}
        </p>
      </div>
      <div role="group" aria-label={`Valorar ${pdf.name}`} className="flex shrink-0 gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Me sirvieron"
          className="h-8 w-8 cursor-pointer hover:border-green-600/40 hover:bg-green-600/10 hover:text-green-700"
          disabled={isPending}
          onClick={() => vote("LIKE")}
        >
          <ThumbsUp className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="No me sirvieron mucho"
          className="h-8 w-8 cursor-pointer hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-700"
          disabled={isPending}
          onClick={() => vote("DISLIKE")}
        >
          <ThumbsDown className="h-4 w-4" />
        </Button>
      </div>
    </li>
  )
}

type OpenedPdf = { pdf: PDFDto; at: number }

// Los PDFs abiertos en los últimos 30 días y las valoraciones que ya hay de ellos. Lo comparten la tarjeta y
// `useHomeReady` (Inicio espera a saber si la tarjeta sale antes de pintar su zona, #526).
export function useOpenedPdfs(enabled = true) {
  const { isAuthenticated } = useAuth()
  const recent = useMyRecentPdfs()
  const opened = useMemo<OpenedPdf[]>(() => {
    const now = Date.now()
    return (recent.data ?? []).flatMap((pdf) => {
      const at = parseTime(pdf.lastViewedAt)
      return pdf.id != null && at != null && now - at <= OPENED_MAX_AGE_MS ? [{ pdf, at }] : []
    })
  }, [recent.data])
  const ids = useMemo(() => opened.map((entry) => entry.pdf.id as number), [opened])
  const active = isAuthenticated && enabled && ids.length > 0
  const votes = useMyPdfVotes(ids, active)
  return { opened, active, votes, loading: recent.isLoading || votes.isLoading }
}

// "¿Te sirvieron estos apuntes?" en Inicio: PDFs abiertos en los últimos 30 días que aún no has valorado.
// Salen de `GET /pdf/recent/me` (#506), así que funciona en todos los dispositivos; la memoria del navegador
// solo guarda «Ahora no». Al volver otro día es cuando mejor se sabe si sirvieron.
export function PdfFeedbackCard() {
  const { isAuthenticated, email } = useAuth()
  const { data: me } = useMe(isAuthenticated)
  const [done, setDone] = useState<number[]>([])
  // localStorage solo en el cliente y tras montar, para no descuadrar la hidratación.
  const [snoozed, setSnoozed] = useState(false)

  useEffect(() => {
    if (email) setSnoozed(isFeedbackSnoozed(email))
  }, [email])

  const { opened, active, votes } = useOpenedPdfs(!snoozed)
  const rows = useMemo(() => {
    if (!votes.data) return []
    const voted = new Set(votes.data.map((v) => v.pdfId))
    return opened
      .filter((entry) => !voted.has(entry.pdf.id as number) && !done.includes(entry.pdf.id as number))
      // Propios (no se pueden votar).
      .filter((entry) => me?.id == null || !(entry.pdf.authors ?? []).some((author) => author.id === me.id))
      .slice(0, MAX_ROWS)
  }, [votes.data, opened, done, me?.id])

  if (!active || rows.length === 0) return null

  return (
    <section aria-labelledby="pdf-feedback-title" className="mb-6 rounded-xl border bg-card p-4">
      <div className="flex items-center gap-2">
        <ThumbsUp className="h-4 w-4 shrink-0" />
        <h2 id="pdf-feedback-title" className="text-[15px] font-semibold">
          ¿Te sirvieron estos apuntes?
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="ml-auto h-7 cursor-pointer px-2 text-xs text-muted-foreground"
          onClick={() => {
            snoozeFeedback(email)
            setSnoozed(true)
          }}
        >
          Ahora no
        </Button>
      </div>
      <p className="mb-2 mt-0.5 text-xs text-muted-foreground">
        Los abriste hace poco y aún no los has valorado. Tu voto es anónimo.
      </p>
      <ul>
        {rows.map(({ pdf, at }) => (
          <FeedbackRow key={pdf.id} pdf={pdf} openedAt={at} onDone={(id) => setDone((list) => [...list, id])} />
        ))}
      </ul>
    </section>
  )
}
