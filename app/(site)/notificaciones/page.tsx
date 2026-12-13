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
import { useInfiniteNotifications, useMarkAllRead, useUnreadSummary } from "@/hooks/api/use-notifications"
import { useProtectedRoute } from "@/hooks/use-protected-route"
import {
  CATEGORY_FILTERS,
  categoryUnread,
  filterHref,
  filterQuery,
  parseFilter,
  type NotificationFilter,
} from "@/lib/notifications/filters"
import { sortNotifications } from "@/lib/notifications/order"
import { categoryFilterLabel } from "@/lib/notifications/registry"
import { cn } from "@/lib/utils"

// El filtro va en la URL (`?filtro=UNREAD`, `?filtro=PERSONAL`…; lógica en lib/notifications/
// filters.ts). Las categorías necesitan `GET /notifications?category=` y `byCategory` en
// `unread-count` (backend#168): si el backend no los trae, solo salen «Todas» y «No leídas».
const BASE_FILTERS: { value: NotificationFilter; label: string }[] = [
  { value: "ALL", label: "Todas" },
  { value: "UNREAD", label: "No leídas" },
]

function NotificationsView() {
  const { isAuthenticated, loading: authLoading } = useProtectedRoute()
  const { data: summary, isLoading: summaryLoading } = useUnreadSummary(isAuthenticated)
  const unreadCount = summary?.count ?? 0
  const byCategory = summary?.byCategory
  // Sin respuesta del contador no se sabe si hay categorías: se da por hecho y se espera a ella.
  const categoriesAvailable = !summary || summary.byCategory != null
  const filter = parseFilter(useSearchParams().get("filtro"), categoriesAvailable)
  const { unreadOnly, category } = filterQuery(filter)
  const filters = [
    ...BASE_FILTERS,
    ...(summary?.byCategory
      ? CATEGORY_FILTERS.map((value) => ({ value: value as NotificationFilter, label: categoryFilterLabel(value) }))
      : []),
  ]

  const { data, isLoading, isError, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useInfiniteNotifications({ unreadOnly, category }, isAuthenticated && !summaryLoading)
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
          {filters.map((option) => {
            const current = option.value === filter
            // «Todas» no lleva número (el total no es el de sin leer); las demás, los sin leer.
            const count =
              option.value === "UNREAD"
                ? unreadCount
                : option.value === "ALL"
                  ? 0
                  : categoryUnread(byCategory, option.value)
            return (
              <Link
                key={option.value}
                href={filterHref(option.value)}
                scroll={false}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex min-h-10 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full border px-4 text-sm transition-colors md:rounded-lg md:border-0 md:px-2.5",
                  current ? "bg-accent font-semibold" : "hover:bg-accent/60",
                )}
              >
                <span className="flex-1">{option.label}</span>
                {count > 0 && (
                  <span className="text-xs text-muted-foreground">
                    {count}
                    <span className="sr-only"> sin leer</span>
                  </span>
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
              <NotificationsEmpty
                unreadOnly={unreadOnly}
                categoryLabel={category ? categoryFilterLabel(category) : undefined}
              />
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
