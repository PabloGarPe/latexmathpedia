"use client"

import type { CommentContextDto } from "@/lib/api/comments"
import { CommentItem } from "./comment-item"
import { ThreadLayout } from "./comment-thread"

// Comentario al que apunta `?comment=ID` (p. ej. desde una notificación), encima de la lista y
// resaltado. Si es una respuesta, se pinta su raíz con ella debajo. Es presentacional: el padre pide
// el contexto y los me gusta.
export function HighlightedComment({
  context,
  pdfId,
  likedIds,
}: {
  context: CommentContextDto
  pdfId: number
  likedIds: ReadonlySet<number> | undefined
}) {
  const { root, target } = context
  if (!root || !target) return null
  const isReply = target.id !== root.id
  const liked = (id?: number) => id !== undefined && (likedIds?.has(id) ?? false)

  return (
    <section aria-label="Comentario enlazado" className="space-y-2 border-b pb-4">
      <p className="text-xs font-semibold text-sky-700 dark:text-sky-300">Comentario enlazado</p>
      {isReply ? (
        <ThreadLayout root={<CommentItem comment={root} pdfId={pdfId} liked={liked(root.id)} />}>
          <CommentItem comment={target} pdfId={pdfId} liked={liked(target.id)} highlighted isReply />
        </ThreadLayout>
      ) : (
        <CommentItem comment={target} pdfId={pdfId} liked={liked(target.id)} highlighted />
      )}
    </section>
  )
}
