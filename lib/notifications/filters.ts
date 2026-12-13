// Filtros de /notificaciones (#414). Lógica pura (sin imports de React ni del registro, para poder
// probarla con `node --test`). El filtro va en la URL: `?filtro=UNREAD` o `?filtro=PERSONAL`.

// Categorías por las que acepta filtrar `GET /notifications?category=` (backend#168). El catálogo
// del backend puede crecer, pero un filtro nuevo hay que añadirlo aquí a propósito.
export const CATEGORY_FILTERS = ["CONTENT", "PERSONAL", "SYSTEM"] as const
export type CategoryFilter = (typeof CATEGORY_FILTERS)[number]

export type NotificationFilter = "ALL" | "UNREAD" | CategoryFilter

// Valor de `?filtro=`. Las categorías solo valen si el backend las soporta (`categoriesAvailable`:
// sale de que `GET /notifications/unread-count` traiga `byCategory`); un backend antiguo
// ignoraría `category` y devolvería todo con el filtro puesto. Lo desconocido es «Todas».
export function parseFilter(param: string | null | undefined, categoriesAvailable: boolean): NotificationFilter {
  if (param === "UNREAD") return "UNREAD"
  if (categoriesAvailable && (CATEGORY_FILTERS as readonly string[]).includes(param ?? "")) {
    return param as CategoryFilter
  }
  return "ALL"
}

export function filterHref(filter: NotificationFilter): string {
  return filter === "ALL" ? "/notificaciones" : `/notificaciones?filtro=${filter}`
}

// Parámetros de la petición. Un filtro por categoría trae leídas y no leídas de esa categoría.
export function filterQuery(filter: NotificationFilter): { unreadOnly: boolean; category?: CategoryFilter } {
  if (filter === "ALL") return { unreadOnly: false }
  if (filter === "UNREAD") return { unreadOnly: true }
  return { unreadOnly: false, category: filter }
}

// Sin leer de una categoría; 0 si el backend no la manda.
export function categoryUnread(byCategory: Record<string, number> | undefined, category: string): number {
  return byCategory?.[category] ?? 0
}

// Resumen vacío (tras «marcar todas como leídas»): conserva las categorías que ya había.
export function emptyUnreadSummary(previous: { byCategory?: Record<string, number> } | undefined) {
  return {
    count: 0,
    byCategory: previous?.byCategory
      ? Object.fromEntries(Object.keys(previous.byCategory).map((key) => [key, 0]))
      : undefined,
  }
}
