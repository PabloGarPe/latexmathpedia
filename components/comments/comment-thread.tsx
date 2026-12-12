"use client"

import { useMemo, useState } from "react"
import { ChevronDown, ChevronUp, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { CommentDto } from "@/lib/api/comments"
import { useCommentLikes, useCommentReplies } from "@/hooks/api/use-comments"
import { flattenPages } from "@/lib/comments"
import { cn } from "@/lib/utils"
import { CommentItem } from "./comment-item"

// Raíz + respuestas: una línea baja desde el avatar de la raíz y las respuestas van sangradas a la
// altura del texto. Se reutiliza para el comentario enlazado cuando es una respuesta.
export function ThreadLayout({ root, children }: { root: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="relative">
      {children && <span aria-hidden="true" className="absolute bottom-3 left-[13px] top-9 w-0.5 rounded-full bg-border" />}
      {root}
      {children && <div className="ml-[38px] mt-2.5 space-y-3">{children}</div>}
    </div>
  )
}

// Raíz + sus respuestas, plegadas hasta que se piden. `liked` de la raíz llega del padre (que
// pide los me gusta de todas las raíces de una vez); los de las respuestas se piden aquí.
export function CommentThread({
  root,
  pdfId,
  rootLiked,
}: {
  root: CommentDto
  pdfId: number
  rootLiked: boolean
}) {
  const [expanded, setExpanded] = useState(false)
  const rootId = root.id
  const replyCount = root.replyCount ?? 0

  const { data, isPending, isError, hasNextPage, isFetchingNextPage, fetchNextPage, refetch } = useCommentReplies(
    pdfId,
    rootId ?? -1,
    expanded && rootId !== undefined,
  )
  const replies = useMemo(() => {
    // Una página nueva puede repetir una respuesta si se publicó otra entre dos peticiones.
    const seen = new Set<number>()
    return flattenPages<CommentDto>(data).filter((c) => c.id !== undefined && !seen.has(c.id) && seen.add(c.id))
  }, [data])
  const { data: likedIds } = useCommentLikes(
    replies.map((c) => c.id as number),
    expanded,
  )

  if (rootId === undefined) return null
  const repliesId = `replies-${rootId}`

  const toggle = (
    <button
      type="button"
      aria-expanded={expanded}
      aria-controls={repliesId}
      className={cn(
        "-ml-1.5 inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-1.5 text-xs font-semibold hover:bg-muted",
        expanded ? "text-muted-foreground" : "text-foreground",
      )}
      onClick={() => setExpanded((open) => !open)}
    >
      {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      {expanded ? "Ocultar respuestas" : `Ver ${replyCount} ${replyCount === 1 ? "respuesta" : "respuestas"}`}
    </button>
  )

  return (
    <ThreadLayout root={<CommentItem comment={root} pdfId={pdfId} liked={rootLiked} />}>
      {replyCount > 0 && (
        <>
          <div id={repliesId} hidden={!expanded}>
            {expanded && (
              <div className="space-y-3 pb-1">
                {isPending && (
                  <div className="space-y-3" aria-hidden="true">
                    <ReplySkeleton />
                  </div>
                )}
                {isError && (
                  <p className="text-sm text-muted-foreground">
                    No se pudieron cargar las respuestas.{" "}
                    <button type="button" className="cursor-pointer font-medium text-primary underline underline-offset-2" onClick={() => void refetch()}>
                      Reintentar
                    </button>
                  </p>
                )}
                {replies.map((reply) => (
                  <CommentItem
                    key={reply.id}
                    comment={reply}
                    pdfId={pdfId}
                    liked={likedIds?.has(reply.id as number) ?? false}
                    isReply
                  />
                ))}
                {hasNextPage && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="-ml-1.5 h-7 cursor-pointer px-1.5 text-xs font-semibold"
                    disabled={isFetchingNextPage}
                    onClick={() => void fetchNextPage()}
                  >
                    {isFetchingNextPage && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    Ver más respuestas
                  </Button>
                )}
              </div>
            )}
          </div>
          {toggle}
        </>
      )}
    </ThreadLayout>
  )
}

function ReplySkeleton() {
  return (
    <div className="flex gap-2.5">
      <Skeleton className="h-6 w-6 shrink-0 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-3.5 w-1/3" />
        <Skeleton className="h-3 w-full" />
      </div>
    </div>
  )
}
