import type { NotificationDto } from "@/lib/api/notifications"

// De más reciente a más antigua. Varias notificaciones pueden compartir `createdAt` (un aviso a
// muchos, un lote de altas) y el back no desempata, así que sin esto el orden entre ellas cambia
// en cada recarga. Se desempata por id y se descartan duplicados (la paginación por offset puede
// repetir una al borrar otra entre páginas).
export function sortNotifications(items: NotificationDto[]): NotificationDto[] {
  const seen = new Set<number>();
  return items
    .filter((n) => {
      if (n.id == null) return true;
      if (seen.has(n.id)) return false;
      seen.add(n.id);
      return true;
    })
    .sort(
      (a, b) =>
        (b.createdAt ?? "").localeCompare(a.createdAt ?? "") || (b.id ?? 0) - (a.id ?? 0),
    );
}
