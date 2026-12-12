"use client"

import { Suspense, useEffect, useRef } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { CheckCheck, Loader2, Settings } from "lucide-react"
import { PageContainer, PageHeader } from "@/components/page-shell"
import { NotificationFeed } from "@/components/notifications/notification-feed"
import {
  NotificationsEmpty,
  NotificationsError,
  NotificationsSkeleton,
} from "@/components/notifications/notification-states"
import { Button } from "@/components/ui/button"
import { useInfiniteNotifications, useMarkAllRead, useUnreadCount } from "@/hooks/api/use-notifications"
import { useProtectedRoute } from "@/hooks/use-protected-route"
import { sortNotifications } from "@/lib/notifications/order"
import { cn } from "@/lib/utils"

// El filtro va en la URL (`?filtro=UNREAD`). Hoy solo hay «Todas» y «No leídas»: filtrar por
// categoría (`?filtro=PERSONAL`…) necesita que `GET /notifications` acepte `category`
// (mathtexpedia-backend#168), porque con la lista paginada no se puede hacer en el cliente. Cuando
// exista, cada categoría de `CATEGORIES` (lib/notifications/registry.ts) es un filtro más aquí.
type Filter = "ALL" | "UNREAD"

const FILTERS: { value: Filter; label: string; href: string }[] = [
  { value: "ALL", label: "Todas", href: "/notificaciones" },
  { value: "UNREAD", label: "No leídas", href: "/notificaciones?filtro=UNREAD" },
]

function NotificationsView() {
  const { isAuthenticated, loading: authLoading } = useProtectedRoute()
  const filter: Filter = useSearchParams().get("filtro") === "UNREAD" ? "UNREAD" : "ALL"
  const unreadOnly = filter === "UNREAD"

  const { data: unreadCount = 0 } = useUnreadCount(isAuthenticated)
  const { data, isLoading, isError, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useInfiniteNotifications(unreadOnly, isAuthenticated)
  const markAllRead = useMarkAllRead()
  const items = sortNotifications(data?.pages.flatMap((page) => page.content ?? []) ?? [])

  // Scroll infinito: al acercarse el final de la lista se pide la página siguiente. El botón
  // "Cargar más" sigue ahí para teclado y por si el observador no dispara.
  const sentinel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const node = sentinel.current
    if (!node || !hasNextPage) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingNextPage) void fetchNextPage()
      },
      { rootMargin: "200px" },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  if (authLoading || !isAuthenticated) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="h-32 w-32 animate-spin rounded-full border-b-2 border-gray-900"></div>
      </div>
    )
  }

  return (
    <PageContainer className="max-w-5xl">
      <PageHeader
        title={unreadCount > 0 ? `Tienes ${unreadCount} sin leer` : "Estás al día"}
        description="Novedades de contenido, respuestas a tus comentarios y avisos del equipo."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              className="cursor-pointer"
              disabled={unreadCount === 0 || markAllRead.isPending}
              onClick={() => markAllRead.mutate()}
            >
              <CheckCheck className="h-4 w-4" />
              Marcar todas como leídas
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/perfil/notificaciones">
                <Settings className="h-4 w-4" />
                Preferencias
              </Link>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-10 gap-y-4 md:grid-cols-[13rem_minmax(0,1fr)] md:items-start">
        {/* Escritorio: columna con los filtros. Móvil: fila de píldoras con desplazamiento. */}
        <nav
          aria-label="Filtrar notificaciones"
          className="relative -mx-1 flex gap-2 overflow-x-auto px-1 pb-1 md:mx-0 md:flex-col md:gap-0.5 md:overflow-visible md:px-0 md:pb-0"
        >
          {FILTERS.map((option) => {
            const current = option.value === filter
            return (
              <Link
                key={option.value}
                href={option.href}
                scroll={false}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex min-h-10 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full border px-4 text-sm transition-colors md:rounded-lg md:border-0 md:px-2.5",
                  current ? "bg-accent font-semibold" : "hover:bg-accent/60",
                )}
              >
                <span className="flex-1">{option.label}</span>
                {option.value === "UNREAD" && unreadCount > 0 && (
                  <span className="text-xs text-muted-foreground">{unreadCount}</span>
                )}
              </Link>
            )
          })}
        </nav>

        <div className="min-w-0">
          {isLoading ? (
            <div className="rounded-xl border bg-card p-1">
              <NotificationsSkeleton rows={6} />
            </div>
          ) : isError ? (
            <div className="rounded-xl border bg-card p-1">
              <NotificationsError onRetry={() => void refetch()} />
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-xl border bg-card p-1">
              <NotificationsEmpty unreadOnly={unreadOnly} />
            </div>
          ) : (
            <>
              <NotificationFeed items={items} variant="page" />
              {hasNextPage && (
                <div ref={sentinel} className="flex justify-center p-4">
                  <Button
                    variant="outline"
                    size="sm"
                    className="cursor-pointer"
                    disabled={isFetchingNextPage}
                    onClick={() => void fetchNextPage()}
                  >
                    {isFetchingNextPage && <Loader2 className="h-4 w-4 animate-spin" />}
                    Cargar más
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </PageContainer>
  )
}

// `useSearchParams` en una página prerenderizada exige un límite de Suspense (si no, falla el build).
export default function NotificationsPage() {
  return (
    <Suspense fallback={null}>
      <NotificationsView />
    </Suspense>
  )
}
