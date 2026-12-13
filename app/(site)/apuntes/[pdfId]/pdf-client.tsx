"use client"

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useParams, useSearchParams } from "next/navigation"
import { ChevronLeft, Info, MessageSquare, ThumbsUp } from "lucide-react"
import PdfViewer, { type PdfViewerHandle } from "@/components/pdf-viewer"
import { Button } from "@/components/ui/button"
import { ContentUnavailable } from "@/components/content-unavailable"
import { UserAvatar } from "@/components/user-avatar"
import { PdfComments, parseCommentParam, useCommentTotal } from "@/components/comments/pdf-comments"
import { CommentPageRefsProvider, type CommentPageRefs } from "@/components/comments/page-refs-context"
import { PdfDetails, formatPdfDate } from "@/components/pdf-view/pdf-details"
import { EndOfDocumentCard, RatingNudge } from "@/components/pdf-view/pdf-rating"
import { PdfSidePanel, type PdfPanelTab } from "@/components/pdf-view/pdf-side-panel"
import { useAuth } from "@/contexts/auth-context"
import { ApiError } from "@/lib/api/errors"
import { useProtectedRoute } from "@/hooks/use-protected-route"
import { useInvalidatePdfViews, usePdfContent, usePdfs } from "@/hooks/api/use-pdfs"
import { useToast } from "@/hooks/use-toast"
import { authorLabel } from "@/lib/content/types"
import { rememberOpenedPdf } from "@/lib/pdf-feedback-storage"
import { positiveRatio } from "@/lib/pdf-rating"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

// Preferencia del panel en escritorio ancho, donde va en columna y se abre solo salvo que lo cerraras.
const PANEL_PREF_KEY = "mathtexpedia-pdf-panel"
const WIDE_QUERY = "(min-width: 1280px)"
const MOBILE_QUERY = "(max-width: 767px)"

const matches = (query: string) => typeof window !== "undefined" && window.matchMedia(query).matches

// `?comment=ID` (notificaciones, moderación) o `#comments` abren el panel en Comentarios. Va en su
// propio límite de Suspense porque useSearchParams lo exige.
function CommentArrival({ onArrive }: { onArrive: () => void }) {
  const commentId = parseCommentParam(useSearchParams().get("comment"))
  useEffect(() => {
    if (commentId !== null || window.location.hash === "#comments") onArrive()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commentId])
  return null
}

export default function PdfViewerPage() {
  const params = useParams<{ pdfId: string }>()
  const pdfId = Number(params.pdfId)
  const toast = useToast()
  const { email } = useAuth()

  // La página pide sesión siempre (sin ella, el hook redirige al login con ?redirect), aunque el
  // back ya sirve sin cuenta los PDFs PUBLIC.
  const { isAuthenticated, loading: authLoading } = useProtectedRoute()

  // No hay endpoint de metadatos de un solo PDF: se sacan del catálogo (normalmente ya en
  // caché si se llega desde el feed o la ficha de asignatura).
  const { data: pdfs } = usePdfs()
  const pdf = pdfs?.find((p) => p.id === pdfId)
  const authors = pdf?.authors ?? []

  const { data: content, isLoading, isError, error: contentError } = usePdfContent(pdfId, isAuthenticated)
  const notFound = contentError instanceof ApiError && contentError.status === 404
  const planRequired = contentError instanceof ApiError && contentError.code === "PLAN_REQUIRED"
  const hasContent = content != null

  // Abrir el PDF suma una vista: al llegar el binario se marcan como obsoletos el viewCount
  // y las hileras del feed, para que al volver se refresquen (si no, lo hace el staleTime).
  // También se apunta en el navegador para la tarjeta "¿Te sirvieron?" de Inicio.
  const invalidatePdfViews = useInvalidatePdfViews()
  useEffect(() => {
    if (!hasContent) return
    invalidatePdfViews()
    rememberOpenedPdf(email, pdfId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasContent, pdfId])

  useEffect(() => {
    if (isError && !notFound && !planRequired) toast.error("Error al cargar el PDF.")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isError])

  const viewerRef = useRef<PdfViewerHandle>(null)
  const [page, setPage] = useState(1)
  const [numPages, setNumPages] = useState(0)
  const [panelOpen, setPanelOpen] = useState(false)
  const [tab, setTab] = useState<PdfPanelTab>("comments")
  const [composerSignal, setComposerSignal] = useState(0)
  const commentTotal = useCommentTotal(pdfId)

  // Tras montar (no en SSR): en escritorio ancho el panel empieza abierto salvo que lo cerraras.
  useEffect(() => {
    if (matches(WIDE_QUERY) && window.localStorage.getItem(PANEL_PREF_KEY) !== "closed") setPanelOpen(true)
  }, [])

  const setOpen = useCallback((open: boolean) => {
    setPanelOpen(open)
    if (matches(WIDE_QUERY)) window.localStorage.setItem(PANEL_PREF_KEY, open ? "open" : "closed")
  }, [])

  const openTab = useCallback(
    (next: PdfPanelTab) => {
      setTab(next)
      setOpen(true)
    },
    [setOpen],
  )

  const writeComment = useCallback(() => {
    openTab("comments")
    setComposerSignal((n) => n + 1)
  }, [openTab])

  const onPageChange = useCallback((current: number, total: number) => {
    setPage(current)
    setNumPages(total)
  }, [])

  const pageRefs = useMemo<CommentPageRefs | undefined>(
    () =>
      numPages > 0
        ? {
            maxPage: numPages,
            onSelect: (target) => {
              viewerRef.current?.goToPage(target)
              // En móvil la hoja tapa media página: se baja para ver a dónde se ha ido.
              if (matches(MOBILE_QUERY)) setPanelOpen(false)
            },
          }
        : undefined,
    [numPages],
  )

  if (authLoading || !isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-gray-900"></div>
      </div>
    )
  }

  if (notFound) {
    return <ContentUnavailable backHref="/asignaturas" backLabel="Ver asignaturas" />
  }

  if (planRequired) {
    return (
      <ContentUnavailable
        title="Este documento requiere un plan"
        description="Forma parte del contenido de pago de Mathtexpedia. Los planes todavía no están disponibles."
        backHref="/asignaturas"
        backLabel="Ver asignaturas"
      />
    )
  }

  const subjectId = pdf?.subject?.id
  const ratio = positiveRatio(pdf?.rating)
  const updated = formatPdfDate(pdf?.lastTimeEdited, { day: "numeric", month: "short", year: "numeric" })
  const commentsLabel = commentTotal !== undefined ? `Comentarios (${commentTotal})` : "Comentarios"
  const commentsOpen = panelOpen && tab === "comments"

  const panel = panelOpen && (
    <PdfSidePanel
      tab={tab}
      onTabChange={setTab}
      onClose={() => setOpen(false)}
      commentCount={commentTotal}
      comments={
        // useSearchParams (?comment=ID) exige el límite de Suspense.
        <Suspense fallback={null}>
          <PdfComments pdfId={pdfId} composerSignal={composerSignal} />
        </Suspense>
      }
      details={<PdfDetails pdfId={pdfId} pdf={pdf} ratingEnabled={hasContent} onWantComment={writeComment} />}
    />
  )

  return (
    <CommentPageRefsProvider value={pageRefs}>
      <Suspense fallback={null}>
        <CommentArrival onArrive={() => openTab("comments")} />
      </Suspense>

      <div className="flex h-[calc(100dvh-var(--header-height))] min-h-[32rem] flex-col">
        <header className="shrink-0 px-4 py-2.5 sm:px-6 sm:py-3">
          {pdf?.subject?.name && subjectId != null && (
            <Link
              href={`/asignaturas/${subjectId}`}
              className={cn(
                "inline-flex max-w-full items-center gap-0.5 text-xs font-medium hover:underline sm:text-[13px]",
                getSubjectTheme(subjectId).text,
              )}
            >
              <ChevronLeft className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">
                {pdf.subject.name}
                {pdf.subjectUnit?.name && ` · ${pdf.subjectUnit.name}`}
              </span>
            </Link>
          )}
          <h1 className="truncate text-lg font-bold tracking-tight sm:text-xl">{pdf?.name ?? "Documento"}</h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground max-sm:hidden sm:text-[13px] [&>*+*]:before:content-['·']">
            {authors.length > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <UserAvatar user={authors[0]} className="h-5 w-5 text-[10px]" />
                <span className={authors[0].username ? "font-medium text-foreground" : "italic"}>{authorLabel(authors[0])}</span>
                {authors.length > 1 && <span>y {authors.length - 1} más</span>}
              </span>
            )}
            {updated && <MetaItem>Actualizado el {updated}</MetaItem>}
            {pdf?.viewCount != null && <MetaItem>{pdf.viewCount.toLocaleString("es-ES")} vistas</MetaItem>}
            {ratio !== null && (
              <MetaItem>
                <span className="inline-flex items-center gap-1 font-medium text-green-700 dark:text-green-400">
                  <ThumbsUp className="h-3.5 w-3.5" />
                  {ratio} % útil
                </span>
              </MetaItem>
            )}
          </div>
        </header>

        {isError ? (
          <p className="border-t py-8 text-center text-destructive">No se pudo cargar el PDF. Puede que ya no exista.</p>
        ) : isLoading || !content ? (
          <div className="flex-1 animate-pulse border-t bg-muted" />
        ) : (
          <PdfViewer
            ref={viewerRef}
            data={content}
            // `pdf-viewer`: selector de la parte restringida en los datos estructurados (apuntes/[pdfId]/page.tsx).
            className="pdf-viewer h-auto min-h-0 flex-1 rounded-none border-x-0 border-b-0"
            onPageChange={onPageChange}
            toolbarEnd={
              <Button
                type="button"
                variant={commentsOpen ? "default" : "outline"}
                size="sm"
                aria-pressed={commentsOpen}
                aria-label={commentsOpen ? "Cerrar los comentarios" : commentsLabel}
                className="ml-1 h-8 cursor-pointer max-md:hidden"
                onClick={() => (commentsOpen ? setOpen(false) : openTab("comments"))}
              >
                <MessageSquare className="h-4 w-4" />
                Comentarios
                {commentTotal !== undefined && <span className="tabular-nums opacity-80">{commentTotal}</span>}
              </Button>
            }
            mobileBar={
              <>
                {/* En móvil esta barra va donde estaría el botón del chat. */}
                <span data-hide-chat-fab-mobile="" hidden />
                <MobileBarButton
                  active={commentsOpen}
                  icon={MessageSquare}
                  label={commentTotal !== undefined ? `Comentarios · ${commentTotal}` : "Comentarios"}
                  onClick={() => (commentsOpen ? setOpen(false) : openTab("comments"))}
                />
                <MobileBarButton
                  active={panelOpen && tab === "details"}
                  icon={Info}
                  label="Detalles"
                  onClick={() => (panelOpen && tab === "details" ? setOpen(false) : openTab("details"))}
                />
              </>
            }
            sidePanel={panel}
            overlay={<RatingNudge pdfId={pdfId} enabled={hasContent} page={page} user={email} onWantComment={writeComment} />}
            endOfDocument={<EndOfDocumentCard pdfId={pdfId} enabled={hasContent} onWantComment={writeComment} />}
          />
        )}
      </div>
    </CommentPageRefsProvider>
  )
}

function MobileBarButton({
  active,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean
  icon: typeof Info
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        "flex h-11 min-w-20 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md px-2 text-[11px] font-medium",
        active ? "bg-muted text-foreground" : "text-muted-foreground",
      )}
      onClick={onClick}
    >
      <Icon className="h-4.5 w-4.5" />
      {label}
    </button>
  )
}

function MetaItem({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {children}
    </span>
  )
}
