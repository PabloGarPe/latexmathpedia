"use client"

import { useState } from "react"
import { CornerDownRight, Heart } from "lucide-react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { RichText } from "@/components/rich-text"
import { UserAvatar } from "@/components/user-avatar"
import type { CommentDto } from "@/lib/api/comments"
import { useToggleCommentLike } from "@/hooks/api/use-comments"
import { useToast } from "@/hooks/use-toast"
import { commentActionErrorMessage } from "@/lib/comments"
import { cn, formatRelativeTime } from "@/lib/utils"
import { CommentActionsMenu } from "./comment-actions-menu"
import { CommentComposer } from "./comment-composer"
import { useCommentPageRefs } from "./page-refs-context"
import { useCommentViewer } from "./use-comment-viewer"

const ACTION_CLASS =
  "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-default disabled:hover:bg-transparent disabled:hover:text-muted-foreground"

interface CommentItemProps {
  comment: CommentDto
  pdfId: number
  /** Si le gusta al usuario actual (sale de GET /me/comment-likes, no del propio comentario). */
  liked: boolean
  /** Resalta el comentario (el que se abre desde una notificación). */
  highlighted?: boolean
  /** Las respuestas llevan avatar más pequeño. */
  isReply?: boolean
}

/** Cabecera común: avatar + nombre, etiqueta y fecha. También la usan los comentarios propios en revisión. */
export function CommentMeta({
  name,
  date,
  children,
}: {
  name: React.ReactNode
  date?: string | null
  children?: React.ReactNode
}) {
  return (
    <div className="flex min-h-6 flex-wrap items-center gap-x-1.5 gap-y-0.5 pr-7 text-[13px]">
      {name}
      {children}
      {date && (
        <time dateTime={date} title={new Date(date).toLocaleString("es-ES")} className="text-xs text-muted-foreground">
          {formatRelativeTime(date)}
        </time>
      )}
    </div>
  )
}

// Un comentario (raíz o respuesta) con su barra de acciones y el composer de respuesta inline.
// Una raíz con `available=false` se pinta atenuada y sin acciones; sus respuestas las pone el hilo.
export function CommentItem({ comment, pdfId, liked, highlighted = false, isReply = false }: CommentItemProps) {
  const toast = useToast()
  const pageRefs = useCommentPageRefs()
  const { isAuthenticated, isAdmin, isOwn } = useCommentViewer()
  const { mutate: toggleLike, isPending: likePending } = useToggleCommentLike()
  const [replying, setReplying] = useState(false)

  const id = comment.id
  const body = comment.body ?? ""

  if (id === undefined || comment.available === false || body === "") {
    return (
      <p
        id={id !== undefined ? `comment-${id}` : undefined}
        className="flex min-h-7 items-center text-sm italic text-muted-foreground"
      >
        Comentario no disponible
      </p>
    )
  }

  const own = isOwn(comment)
  const username = comment.author?.username
  const date = comment.publishedAt ?? comment.createdAt
  const likeCount = comment.likeCount ?? 0
  const byAuthor = comment.byPdfAuthor === true

  const handleLike = () => {
    toggleLike(
      { commentId: id, liked: !liked },
      { onError: (error) => toast.error(commentActionErrorMessage(error, "No se pudo guardar tu me gusta.")) },
    )
  }

  const likeButton = (
    <button
      type="button"
      aria-pressed={liked}
      aria-label={liked ? `Quitar me gusta (${likeCount})` : `Me gusta (${likeCount})`}
      disabled={own || likePending}
      onClick={handleLike}
      className={cn(ACTION_CLASS, liked && "text-rose-600 hover:text-rose-600 dark:text-rose-400")}
    >
      <Heart className={cn("h-3.5 w-3.5", liked && "fill-current")} />
      <span className="tabular-nums">{likeCount}</span>
    </button>
  )

  return (
    <article
      id={`comment-${id}`}
      aria-label={`Comentario de ${username ?? "un usuario"}`}
      className={cn(
        "group/comment relative flex gap-2.5",
        byAuthor && "-mx-2.5 rounded-xl bg-violet-500/[0.06] px-2.5 py-2",
        highlighted && "-mx-2.5 rounded-xl bg-sky-500/[0.07] px-2.5 py-2 ring-1 ring-sky-500/45",
      )}
    >
      <UserAvatar user={comment.author ?? {}} className={cn("relative z-10", isReply ? "h-6 w-6 text-[10px]" : "h-7 w-7 text-xs")} />
      <div className="min-w-0 flex-1">
        <CommentMeta
          date={date}
          name={
            <span className={cn("font-semibold", !username && "font-medium italic text-muted-foreground")}>
              {username ?? "Usuario"}
            </span>
          }
        >
          {byAuthor && (
            <span className="rounded-full bg-violet-500/15 px-1.5 py-px text-[11px] font-semibold text-violet-700 dark:text-violet-300">
              Autor
            </span>
          )}
          {comment.replyToUsername && (
            <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
              <CornerDownRight className="h-3 w-3" aria-hidden="true" />
              <span className="sr-only">en respuesta a</span>
              <span className="font-medium text-sky-700 dark:text-sky-300">@{comment.replyToUsername}</span>
            </span>
          )}
        </CommentMeta>

        <div className="absolute right-0 top-0 opacity-0 transition-opacity group-hover/comment:opacity-100 focus-within:opacity-100 has-[[data-state=open]]:opacity-100 [@media(hover:none)]:opacity-100">
          <CommentActionsMenu
            commentId={id}
            pdfId={pdfId}
            canReport={isAuthenticated && !own}
            canDelete={own || isAdmin}
            authorLabel={username ?? undefined}
          />
        </div>

        <RichText
          content={body}
          variant="compact"
          pageRefs={pageRefs}
          className="mt-0.5 text-sm leading-relaxed"
        />

        {/* Sin sesión solo se lee: queda el número de me gusta. */}
        {!isAuthenticated && likeCount > 0 && (
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Heart className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="tabular-nums">{likeCount}</span>
            <span className="sr-only">me gusta</span>
          </p>
        )}
        {isAuthenticated && (
          <div className="-ml-1.5 mt-1 flex items-center gap-1">
            {own ? (
              // Un botón disabled no dispara eventos de puntero: el trigger es un wrapper enfocable.
              <Tooltip>
                <TooltipTrigger asChild>
                  <span tabIndex={0} className="rounded-md">
                    {likeButton}
                  </span>
                </TooltipTrigger>
                <TooltipContent>No puedes dar me gusta a tus comentarios</TooltipContent>
              </Tooltip>
            ) : (
              likeButton
            )}
            <button
              type="button"
              aria-expanded={replying}
              className={ACTION_CLASS}
              onClick={() => setReplying((open) => !open)}
            >
              Responder
            </button>
          </div>
        )}

        {replying && (
          <CommentComposer
            pdfId={pdfId}
            replyTo={{ id, username }}
            autoFocus
            onSubmitted={() => setReplying(false)}
            onCancel={() => setReplying(false)}
            className="pt-2"
          />
        )}
      </div>
    </article>
  )
}
