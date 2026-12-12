"use client"

import { useMemo } from "react"
import { NotificationGroup, NotificationItem } from "@/components/notifications/notification-item"
import { useSubjects } from "@/hooks/api/use-subjects"
import type { NotificationDto } from "@/lib/api/notifications"
import { buildFeed, formatNotificationWhen, type DayBucket } from "@/lib/notifications/feed"
import { cn } from "@/lib/utils"

// La lista de notificaciones: por días (Hoy, Ayer, Esta semana, Anteriores) y con los avisos
// seguidos de un mismo tipo y asignatura en una sola fila. La usan la página `/notificaciones`
// y la campanita, para que se vean igual. `items` ya viene ordenada (`sortNotifications`).
export function NotificationFeed({
  items,
  variant,
  onNavigate,
}: {
  items: NotificationDto[]
  // "page": cada día es una caja con borde; "popover": filas sueltas, más compactas.
  variant: "page" | "popover"
  onNavigate?: () => void
}) {
  // El aviso solo trae el id de la asignatura; el nombre sale del catálogo (que la web ya tiene).
  const subjects = useSubjects()
  const names = useMemo(() => new Map((subjects.data ?? []).map((s) => [s.id, s.name] as const)), [subjects.data])
  const sections = useMemo(() => buildFeed(items), [items])
  const page = variant === "page"

  const nameOf = (subjectId?: number | null) => (subjectId != null ? (names.get(subjectId) ?? undefined) : undefined)
  const whenOf = (createdAt: string | undefined, bucket: DayBucket) => formatNotificationWhen(createdAt, bucket)

  return (
    <div className={page ? "space-y-6" : "space-y-3"}>
      {sections.map((section) => (
        <section key={section.bucket} className="space-y-1.5" aria-labelledby={`notifications-${variant}-${section.bucket}`}>
          <h2
            id={`notifications-${variant}-${section.bucket}`}
            className={cn("font-semibold text-muted-foreground", page ? "text-[13px]" : "px-3 text-xs")}
          >
            {section.label}
          </h2>
          <ul className={cn(page && "divide-y overflow-hidden rounded-xl border bg-card")}>
            {section.entries.map((entry) => (
              <li key={entry.key}>
                {entry.kind === "group" ? (
                  <NotificationGroup
                    group={entry}
                    subjectName={nameOf(entry.subjectId)}
                    when={whenOf(entry.notifications[0].createdAt, section.bucket)}
                    className={page ? "rounded-none" : undefined}
                    onNavigate={onNavigate}
                  />
                ) : (
                  <NotificationItem
                    notification={entry.notification}
                    subjectName={nameOf(entry.notification.subjectId)}
                    when={whenOf(entry.notification.createdAt, section.bucket)}
                    className={page ? "rounded-none" : undefined}
                    onNavigate={onNavigate}
                  />
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
