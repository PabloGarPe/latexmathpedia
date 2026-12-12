"use client"

import { useState } from "react"
import { CornerDownRight, EyeOff, Loader2, Clock, XCircle } from "lucide-react"
import { ConfirmDialog } from "@/components/admin/confirm-dialog"
import { RichText } from "@/components/rich-text"
import { UserAvatar } from "@/components/user-avatar"
import type { CommentDto, CommentStatus } from "@/lib/api/comments"
import { useDeleteComment, useMyComments } from "@/hooks/api/use-comments"
import { useMe } from "@/hooks/api/use-profile"
import { useToast } from "@/hooks/use-toast"
import { commentActionErrorMessage, moderationCategoryLabel } from "@/lib/comments"
import { cn } from "@/lib/utils"
import { CommentMeta } from "./comment-item"
import { useCommentPageRefs } from "./page-refs-context"

const BADGE_BASE = "inline-flex items-center gap-1 rounded-full px-1.5 py-px text-[11px] font-semibold"

// Insignia de estado. "En revisión" gira mientras se sondea; si el sondeo ya se rindió pasa a un
// reloj quieto (la IA puede estar caída y girar para siempre sería engañoso).
function StatusBadge({ status, polling }: { status: CommentStatus | null | undefined; polling: boolean }) {
  switch (status) {
    case "REJECTED":
      return (
        <span className={cn(BADGE_BASE, "bg-destructive/10 text-destructive")}>
          <XCircle className="h-3 w-3" aria-hidden="true" />
          No publicado
        </span>
      )
    case "HIDDEN":
      return (
        <span className={cn(BADGE_BASE, "bg-amber-500/15 text-amber-700 dark:text-amber-400")}>
          <EyeOff className="h-3 w-3" aria-hidden="true" />
          Oculto
        </span>
      )
    default:
      return (
        <span className={cn(BADGE_BASE, "bg-amber-500/15 text-amber-700 dark:text-amber-300")}>
          {polling && status === "PENDING" ? (
            <Loader2 className="h-3 w-3 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <Clock className="h-3 w-3" aria-hidden="true" />
          )}
          En revisión
        </span>
      )
  }
}

function MyCommentRow({ comment, pdfId, polling }: { comment: CommentDto; pdfId: number; polling: boolean }) {
  const toast = useToast()
  const pageRefs = useCommentPageRefs()
  const { data: me } = useMe()
  const { mutate: remove, isPending } = useDeleteComment()
  const [confirmOpen, setConfirmOpen] = useState(false)

  if (comment.id === undefined) return null
  const commentId = comment.id

  return (
    <li className="flex gap-2.5">
      <UserAvatar user={me ?? {}} className="h-7 w-7 text-xs" />
      <div className="min-w-0 flex-1">
        <CommentMeta date={comment.createdAt} name={<span className="font-semibold">Tú</span>}>
          <StatusBadge status={comment.status} polling={polling} />
          {comment.replyToUsername && (
            <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
              <CornerDownRight className="h-3 w-3" aria-hidden="true" />
              <span className="sr-only">en respuesta a</span>
              <span className="font-medium text-sky-700 dark:text-sky-300">@{comment.replyToUsername}</span>
            </span>
          )}
        </CommentMeta>

        {comment.body && (
          <RichText content={comment.body} variant="compact" pageRefs={pageRefs} className="mt-0.5 text-sm leading-relaxed text-muted-foreground" />
        )}

        {comment.status === "REJECTED" && (
          <p className="mt-1 text-xs text-destructive">
            No se ha publicado{comment.moderationCategory ? `: ${moderationCategoryLabel(comment.moderationCategory)}` : ""}.
          </p>
        )}
        {comment.status === "HIDDEN" && (
          <p className="mt-1 text-xs text-amber-700 dark:text-amber-400">Oculto temporalmente, pendiente de revisión.</p>
        )}

        <div className="-ml-1.5 mt-1">
          <button
            type="button"
            className="inline-flex h-7 cursor-pointer items-center rounded-md px-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-default"
            aria-label="Eliminar este comentario"
            disabled={isPending}
            onClick={() => setConfirmOpen(true)}
          >
            Eliminar
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="¿Eliminar este comentario?"
        description="Dejará de estar en revisión y no se podrá recuperar."
        onConfirm={() =>
          remove(
            { commentId, pdfId },
            {
              onSuccess: () => toast.success("Comentario eliminado."),
              onError: (error) => toast.error(commentActionErrorMessage(error, "No se pudo eliminar el comentario.")),
            },
          )
        }
      />
    </li>
  )
}

// Lo propio que todavía no está en el hilo público (en revisión, rechazado u oculto), arriba de la
// lista y con el mismo aspecto que un comentario. Al publicarse desaparece de aquí y sale en la lista.
export function MyComments({ pdfId }: { pdfId: number }) {
  const { unpublished, hasPending, pollingTimedOut } = useMyComments(pdfId)
  if (unpublished.length === 0) return null

  return (
    <div aria-label="Tus comentarios sin publicar" role="region" className="space-y-3 border-b pb-4">
      {hasPending && pollingTimedOut && (
        <p className="text-xs text-muted-foreground">
          La revisión está tardando más de lo normal; se publicará en cuanto termine.
        </p>
      )}
      <ul className="space-y-4">
        {unpublished.map((comment) => (
          <MyCommentRow key={comment.id} comment={comment} pdfId={pdfId} polling={hasPending && !pollingTimedOut} />
        ))}
      </ul>
    </div>
  )
}
