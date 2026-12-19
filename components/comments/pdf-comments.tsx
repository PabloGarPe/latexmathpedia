"use client"

import { useMemo, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Loader2, MessageSquare, RefreshCw } from "lucide-react"
import { Segmented } from "@/components/quizzes/segmented"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import type { CommentDto } from "@/lib/api/comments"
import { useCommentContext, useCommentLikes, useRootComments } from "@/hooks/api/use-comments"
import { COMMENT_SORT_OPTIONS, defaultCommentSort, showCommentSort, type CommentSortChoice } from "@/lib/comment-sort"
import { cn } from "@/lib/utils"
import { flattenPages } from "@/lib/comments"
import { CommentComposer } from "./comment-composer"
import { CommentThread } from "./comment-thread"
import { HighlightedComment } from "./highlighted-comment"
import { MyComments } from "./my-comments"

// `?comment=ID` → id válido o null.
export function parseCommentParam(value: string | null): number | null {
  if (value === null || !/^\d+$/.test(value)) return null
  const id = Number(value)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

function CommentsSkeleton() {
  return (
    <div className="space-y-5" aria-hidden="true">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="flex gap-2.5">
          <Skeleton className="h-7 w-7 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/3" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  )
}

/** Nº de comentarios raíz publicados (las respuestas no cuentan). Es el mismo con cualquier orden: se lee de «Recientes». */
export function useCommentTotal(pdfId: number) {
  const { data } = useRootComments(pdfId, "recent")
  return data?.pages[0]?.total
}

// Comentarios del panel del visor: lista con scroll propio (tus comentarios sin publicar, el
// comentario enlazado y las raíces paginadas) y la caja de escribir fija abajo.
// `composerSignal`: al cambiar, la caja se despliega y recibe el foco.
export function PdfComments({ pdfId, composerSignal = 0 }: { pdfId: number; composerSignal?: number }) {
  const searchParams = useSearchParams()
  const commentId = parseCommentParam(searchParams.get("comment"))

  // Orden (#507): «Más útiles» por defecto con 5 comentarios o más; lo que elija el usuario manda. No va en la URL
  // y `?comment=ID` no lo toca (el comentario enlazado sale aparte, arriba).
  const total = useCommentTotal(pdfId)
  const [choice, setChoice] = useState<CommentSortChoice | null>(null)
  const sort = choice ?? defaultCommentSort(total)
  const roots = useRootComments(pdfId, sort)
  const { data: context } = useCommentContext(commentId)

  const rootComments = useMemo(() => {
    // Si se publica un comentario entre dos páginas, el desplazamiento puede repetir una raíz.
    const seen = new Set<number>()
    return flattenPages<CommentDto>(roots.data).filter((c) => c.id !== undefined && !seen.has(c.id) && seen.add(c.id))
  }, [roots.data])

  // Una sola consulta de me gusta para lo visible: raíces y comentario enlazado. Las respuestas
  // desplegadas piden las suyas dentro de su hilo.
  const likeIds = useMemo(() => {
    const ids = rootComments.map((c) => c.id as number)
    for (const c of [context?.root, context?.target]) if (c?.id !== undefined) ids.push(c.id)
    return ids
  }, [rootComments, context])
  const { data: likedIds } = useCommentLikes(likeIds)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4">
        <MyComments pdfId={pdfId} />

        {context && <HighlightedComment context={context} pdfId={pdfId} likedIds={likedIds} />}

        {roots.isPending ? (
          <CommentsSkeleton />
        ) : roots.isError ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <p className="text-sm text-muted-foreground">No se pudieron cargar los comentarios.</p>
            <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => void roots.refetch()}>
              <RefreshCw className="h-4 w-4" />
              Reintentar
            </Button>
          </div>
        ) : rootComments.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center">
            <span className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300">
              <MessageSquare className="h-5 w-5" />
            </span>
            <p className="font-semibold">¿Algo no se entiende?</p>
            <p className="text-sm text-muted-foreground">
              Pregunta aquí: te puede contestar el autor u otra persona que ya los haya estudiado. También sirve
              para avisar de erratas.
            </p>
          </div>
        ) : (
          <>
            {showCommentSort(total) && (
              <div className="flex items-center justify-end gap-2">
                <span className="text-xs text-muted-foreground">Ordenar por</span>
                <Segmented label="Ordenar comentarios" value={sort} onChange={setChoice} options={COMMENT_SORT_OPTIONS} />
              </div>
            )}
            {/* Al cambiar de orden se sigue viendo la lista anterior, atenuada, hasta que llega la nueva. */}
            <ul className={cn("space-y-5 transition-opacity", roots.isPlaceholderData && "opacity-60")} aria-busy={roots.isPlaceholderData}>
              {rootComments.map((comment) => (
                <li key={comment.id}>
                  <CommentThread root={comment} pdfId={pdfId} rootLiked={likedIds?.has(comment.id as number) ?? false} />
                </li>
              ))}
            </ul>
            {roots.hasNextPage && (
              <div className="flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="cursor-pointer"
                  disabled={roots.isFetchingNextPage || roots.isPlaceholderData}
                  onClick={() => void roots.fetchNextPage()}
                >
                  {roots.isFetchingNextPage && <Loader2 className="h-4 w-4 animate-spin" />}
                  Ver más comentarios
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      <div className="border-t bg-background px-4 py-3">
        <CommentComposer pdfId={pdfId} collapsible expandSignal={composerSignal} />
      </div>
    </div>
  )
}
