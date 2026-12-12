"use client"

import { useEffect, useRef, useState } from "react"
import { MessageSquare, ThumbsDown, ThumbsUp, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { ApiError } from "@/lib/api/errors"
import type { PdfRatingSummaryDto, PdfVote } from "@/lib/api/pdfs"
import { usePdfRating, useVotePdf } from "@/hooks/api/use-pdfs"
import { useToast } from "@/hooks/use-toast"
import { markNudged, wasNudged } from "@/lib/pdf-feedback-storage"
import { positiveRatio, ratingVotes } from "@/lib/pdf-rating"
import { cn } from "@/lib/utils"

// Motivo por el que el backend no deja votar (cannotVoteReason) → texto.
const CANNOT_VOTE_TEXT: Record<string, string> = {
  AUTHOR: "No puedes valorar tus propios apuntes.",
  NOT_VIEWED: "Ábrelo para poder valorarlo.",
}

export const RATING_QUESTION = "¿Te están sirviendo estos apuntes?"

// Aviso flotante del visor: tras este tiempo de lectura con la pestaña visible y habiendo visto al
// menos MIN_PAGES páginas distintas. Así vale igual para 10 páginas que para 1500.
const NUDGE_AFTER_SECONDS = 180
const NUDGE_MIN_PAGES = 2
const NUDGE_TICK_MS = 5000
const THANKS_MS = 2500

const VOTES: { value: PdfVote; label: string; aria: string; icon: typeof ThumbsUp; activeClass: string }[] = [
  {
    value: "LIKE",
    label: "Sí",
    aria: "Sí, me están sirviendo",
    icon: ThumbsUp,
    activeClass: "border-green-600/40 bg-green-600/10 text-green-700 hover:bg-green-600/15 dark:text-green-400",
  },
  {
    value: "DISLIKE",
    label: "No mucho",
    aria: "No me están sirviendo mucho",
    icon: ThumbsDown,
    activeClass: "border-rose-500/40 bg-rose-500/10 text-rose-700 hover:bg-rose-500/15 dark:text-rose-300",
  },
]

/** Valoración del PDF y mi voto + votar. La consulta solo se lanza con `enabled` (binario recibido). */
export function usePdfVote(pdfId: number, enabled: boolean) {
  const toast = useToast()
  const rating = usePdfRating(pdfId, enabled)
  const { mutate, isPending } = useVotePdf(pdfId)
  const data = rating.data

  // Pulsar el voto activo lo retira.
  const vote = (value: PdfVote, onSuccess?: (vote: PdfVote | null) => void) => {
    const next = data?.myVote === value ? null : value
    mutate(next, {
      onSuccess: () => onSuccess?.(next),
      onError: (error) => {
        // En 403 el hook ya relee el estado (autor o PDF no abierto).
        if (error instanceof ApiError && error.status === 403) toast.error("Ya no puedes valorar este PDF.")
        else toast.error("No se pudo guardar tu valoración.")
      },
    })
  }

  return {
    data,
    // Pendiente incluye la consulta aún desactivada (binario sin llegar).
    loading: rating.isPending,
    // Sin datos (p. ej. 401 en modo auth mock): mejor no enseñar botones que no funcionan.
    unavailable: rating.isError,
    canVote: data?.canVote !== false,
    myVote: data?.myVote ?? null,
    vote,
    voting: isPending,
  }
}

function VoteButtons({
  myVote,
  disabled,
  size,
  onVote,
}: {
  myVote: PdfVote | null
  disabled: boolean
  size: "lg" | "sm"
  onVote: (value: PdfVote) => void
}) {
  return (
    <div role="group" aria-label="Valorar estos apuntes" className={cn("flex gap-2", size === "lg" && "w-full")}>
      {VOTES.map(({ value, label, aria, icon: Icon, activeClass }) => {
        const active = myVote === value
        return (
          <Button
            key={value}
            type="button"
            variant="outline"
            aria-pressed={active}
            aria-label={active ? `${aria} (quitar mi voto)` : aria}
            disabled={disabled}
            onClick={() => onVote(value)}
            className={cn(
              "cursor-pointer",
              size === "lg" ? "h-10 flex-1 rounded-lg" : "h-8 rounded-full px-3 text-xs",
              active && activeClass,
            )}
          >
            <Icon className={cn(size === "lg" ? "h-4 w-4" : "h-3.5 w-3.5", active && "fill-current")} />
            {label}
          </Button>
        )
      })}
    </div>
  )
}

/** "92 % útil · 13 votos" con barra; con menos de 3 votos no se da porcentaje. */
export function RatingSummary({ summary }: { summary?: PdfRatingSummaryDto }) {
  const votes = ratingVotes(summary)
  const ratio = positiveRatio(summary)
  if (ratio === null) {
    return (
      <p className="text-xs text-muted-foreground">
        {votes === 0 ? "Todavía nadie los ha valorado." : "Aún hay pocos votos para dar un porcentaje."}
      </p>
    )
  }
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="font-semibold text-green-700 dark:text-green-400">{ratio} % útil</span>
        <span className="text-muted-foreground">
          {votes} {votes === 1 ? "voto" : "votos"}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-rose-500/20" aria-hidden="true">
        <div className="h-full rounded-full bg-green-600" style={{ width: `${ratio}%` }} />
      </div>
    </div>
  )
}

function DislikeFollowUp({ onWantComment, compact = false }: { onWantComment: () => void; compact?: boolean }) {
  return (
    <div className={cn("rounded-lg bg-muted p-3", compact && "p-2.5")}>
      <p className="text-sm font-semibold">Gracias. ¿Qué les falta?</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Una errata, algo que no se entiende, un tema que no está… Si lo cuentas, el autor lo puede arreglar. Tu
        voto es anónimo; el comentario, no.
      </p>
      <Button type="button" variant="outline" size="sm" className="mt-2.5 cursor-pointer bg-background" onClick={onWantComment}>
        <MessageSquare className="h-3.5 w-3.5" />
        Escribir un comentario
      </Button>
    </div>
  )
}

/** Bloque de la pestaña "Detalles": la pregunta, los dos botones y el resumen. */
export function PdfRatingCard({
  pdfId,
  enabled,
  summary,
  onWantComment,
}: {
  pdfId: number
  enabled: boolean
  /** Resumen del catálogo, para enseñar algo mientras llega (o si falla) la valoración con sesión. */
  summary?: PdfRatingSummaryDto
  onWantComment: () => void
}) {
  const { data, loading, unavailable, canVote, myVote, vote, voting } = usePdfVote(pdfId, enabled)

  if (loading && !unavailable) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-10 w-full" />
      </div>
    )
  }
  if (unavailable || !data) return <RatingSummary summary={summary} />

  const reason = !canVote && data.cannotVoteReason ? CANNOT_VOTE_TEXT[data.cannotVoteReason] : undefined

  return (
    <div className="space-y-3">
      {canVote ? (
        <>
          <p className="text-sm font-semibold">{RATING_QUESTION}</p>
          <VoteButtons myVote={myVote} disabled={voting} size="lg" onVote={(value) => vote(value)} />
          {myVote === "DISLIKE" && <DislikeFollowUp onWantComment={onWantComment} />}
          {myVote && <p className="text-xs text-muted-foreground">Pulsar otra vez tu voto lo quita.</p>}
        </>
      ) : (
        <>
          <p className="text-sm font-semibold">Valoración</p>
          {reason && <p className="text-xs text-muted-foreground">{reason}</p>}
        </>
      )}
      <RatingSummary summary={data.rating} />
    </div>
  )
}

/** Tarjeta tras la última página: complemento, no la vía principal (con 1500 páginas no se llega). */
export function EndOfDocumentCard({
  pdfId,
  enabled,
  onWantComment,
}: {
  pdfId: number
  enabled: boolean
  onWantComment: () => void
}) {
  const { data, canVote, myVote, vote, voting } = usePdfVote(pdfId, enabled)
  const showVote = data !== undefined && canVote

  return (
    <div className="rounded-xl border bg-background p-4 text-center shadow-sm">
      <p className="font-semibold">Has llegado al final</p>
      {showVote && <p className="mt-0.5 text-sm text-muted-foreground">¿Te han servido estos apuntes?</p>}
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        {showVote && <VoteButtons myVote={myVote} disabled={voting} size="sm" onVote={(value) => vote(value)} />}
        <Button type="button" variant="outline" className="h-8 cursor-pointer rounded-full px-3 text-xs" onClick={onWantComment}>
          <MessageSquare className="h-3.5 w-3.5" />
          Comentar
        </Button>
      </div>
      {showVote && myVote === "DISLIKE" && (
        <p className="mt-3 text-xs text-muted-foreground">
          Si les falta algo, cuéntalo en un comentario: el autor lo puede arreglar.
        </p>
      )}
    </div>
  )
}

type NudgePhase = "waiting" | "ask" | "thanks" | "followup" | "done"

/**
 * Aviso flotante "¿Te están sirviendo?" del visor. Sale una sola vez por PDF (se recuerda en el
 * navegador), tras NUDGE_AFTER_SECONDS de lectura con la pestaña visible y NUDGE_MIN_PAGES páginas
 * vistas, y nunca si ya hay voto o no se puede votar.
 */
export function RatingNudge({
  pdfId,
  enabled,
  page,
  user,
  onWantComment,
}: {
  pdfId: number
  enabled: boolean
  page: number
  /** Clave del usuario para la memoria local (email). */
  user: string
  onWantComment: () => void
}) {
  const { data, canVote, myVote, vote, voting } = usePdfVote(pdfId, enabled)
  const [phase, setPhase] = useState<NudgePhase>("waiting")
  const pagesSeen = useRef(new Set<number>())
  const seconds = useRef(0)

  const eligible = enabled && data !== undefined && canVote && myVote === null && user !== ""

  useEffect(() => {
    pagesSeen.current.add(page)
  }, [page])

  useEffect(() => {
    if (phase !== "waiting" || !eligible) return
    if (wasNudged(user, pdfId)) {
      setPhase("done")
      return
    }
    const timer = setInterval(() => {
      if (document.visibilityState !== "visible") return
      seconds.current += NUDGE_TICK_MS / 1000
      if (seconds.current >= NUDGE_AFTER_SECONDS && pagesSeen.current.size >= NUDGE_MIN_PAGES) {
        markNudged(user, pdfId)
        setPhase("ask")
      }
    }, NUDGE_TICK_MS)
    return () => clearInterval(timer)
  }, [phase, eligible, user, pdfId])

  // Votar desde otro sitio (Detalles, final del documento) mientras se pregunta cierra el aviso.
  useEffect(() => {
    if (phase === "ask" && myVote !== null && !voting) setPhase("done")
  }, [phase, myVote, voting])

  useEffect(() => {
    if (phase !== "thanks") return
    const timer = setTimeout(() => setPhase("done"), THANKS_MS)
    return () => clearTimeout(timer)
  }, [phase])

  if (phase === "waiting" || phase === "done") return null

  const close = () => setPhase("done")

  return (
    <div
      role="status"
      className="absolute inset-x-0 bottom-4 z-20 flex justify-center px-3 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2"
    >
      <div className="flex max-w-full items-center gap-2 rounded-full border bg-background py-1.5 pl-4 pr-1.5 text-sm font-medium shadow-lg">
        {phase === "ask" && (
          <>
            <span className="truncate max-sm:hidden">{RATING_QUESTION}</span>
            <span className="truncate sm:hidden">¿Te están sirviendo?</span>
            <VoteButtons
              myVote={null}
              disabled={voting}
              size="sm"
              onVote={(value) => vote(value, (next) => setPhase(next === "DISLIKE" ? "followup" : "thanks"))}
            />
          </>
        )}
        {phase === "thanks" && <span className="pr-2">¡Gracias por valorarlos!</span>}
        {phase === "followup" && (
          <>
            <span className="truncate">Gracias. ¿Qué les falta?</span>
            <Button
              type="button"
              size="sm"
              className="h-8 cursor-pointer rounded-full px-3 text-xs"
              onClick={() => {
                close()
                onWantComment()
              }}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Contarlo
            </Button>
          </>
        )}
        {phase !== "thanks" && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Cerrar"
            className="h-8 w-8 shrink-0 cursor-pointer rounded-full text-muted-foreground"
            onClick={close}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  )
}
