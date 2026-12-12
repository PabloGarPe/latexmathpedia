"use client"

import { useState } from "react"
import { Check, ChevronDown, MoreHorizontal, Trash2, Undo2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useDeleteNotification, useMarkRead, useMarkUnread } from "@/hooks/api/use-notifications"
import { useToast } from "@/hooks/use-toast"
import { ApiError } from "@/lib/api/errors"
import type { NotificationDto } from "@/lib/api/notifications"
import { groupNoun, type NotificationGroupEntry } from "@/lib/notifications/feed"
import { notificationHref, notificationVisual } from "@/lib/notifications/registry"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

// Lo que se ve de una notificación (icono por tipo o categoría, texto, asignatura y hora, y punto
// de no leída). Lo comparte la lista (página y campanita) y la vista previa del formulario de
// avisos de admin, para que se vean idénticas.
export function NotificationBody({
  type,
  category,
  title,
  message,
  when,
  subject,
  read,
}: {
  // Si el tipo tiene icono propio (p. ej. los comentarios), pisa al de la categoría.
  type?: string | null
  category?: string | null
  title?: string
  message?: string
  // "10:42", "miércoles"… ya formateado (depende del día en que cae).
  when?: string
  // Asignatura relacionada: el punto lleva su color. Sin nombre (catálogo sin cargar) no se pinta.
  subject?: { id: number; name: string } | null
  read: boolean
}) {
  const { icon: Icon, toneClass } = notificationVisual(type, category)
  return (
    <>
      <span
        aria-hidden="true"
        className={cn("mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", toneClass)}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1 space-y-0.5">
        <span className={cn("block text-sm leading-snug", read ? "font-medium" : "font-semibold")}>{title}</span>
        {message && <span className="line-clamp-2 block text-[13px] leading-snug text-muted-foreground">{message}</span>}
        {(subject || when) && (
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground/80">
            {subject && (
              <>
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: getSubjectTheme(subject.id).hex }}
                />
                <span className="truncate">{subject.name}</span>
                {when && <span aria-hidden="true">·</span>}
              </>
            )}
            {when && <span className="shrink-0">{when}</span>}
          </span>
        )}
      </span>
      {!read && (
        <span role="img" aria-label="Sin leer" className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
      )}
    </>
  )
}

// Un 404 es "ya no existe": la refetch posterior la quita de la lista, no es un error.
function useFail() {
  const toast = useToast()
  return (action: string) => (error: unknown) => {
    if (!(error instanceof ApiError && error.status === 404)) toast.error(`No se pudo ${action}.`)
  }
}

function RowMenu({
  read,
  count = 1,
  onToggleRead,
  onDelete,
}: {
  read: boolean
  // Más de una cuando el menú es el de un grupo.
  count?: number
  onToggleRead: () => void
  onDelete: () => void
}) {
  const plural = count > 1
  const readLabel = plural ? `Marcar las ${count} como ${read ? "no leídas" : "leídas"}` : `Marcar como ${read ? "no leída" : "leída"}`
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={plural ? "Acciones del grupo de notificaciones" : "Acciones de la notificación"}
          className="mt-2 mr-1 h-7 w-7 shrink-0 cursor-pointer opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 sm:data-[state=open]:opacity-100"
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem className="cursor-pointer" onSelect={onToggleRead}>
          {read ? <Undo2 /> : <Check />}
          {readLabel}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" className="cursor-pointer" onSelect={onDelete}>
          <Trash2 />
          {plural ? `Eliminar las ${count}` : "Eliminar"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Acciones de una notificación suelta (también las de dentro de un grupo desplegado).
function useNotificationActions(notification: NotificationDto, onNavigate?: () => void) {
  const router = useRouter()
  const markRead = useMarkRead()
  const fail = useFail()
  const { id, read } = notification
  const href = notificationHref(notification)

  const open = () => {
    if (id == null) return
    // No se espera a la respuesta: la actualización optimista ya la marca como leída.
    if (!read) markRead.mutate(id, { onError: () => {} })
    if (href) {
      onNavigate?.()
      router.push(href)
    }
  }
  return { href, open, fail }
}

const ROW_CLASS = "group relative flex items-start gap-1 rounded-lg transition-colors hover:bg-accent/60"
const MAIN_CLASS =
  "flex min-w-0 flex-1 items-start gap-3 rounded-lg p-3 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"

// Una notificación. Clic: marca como leída y navega (si tiene destino). El título y el mensaje
// llegan redactados del backend y se pintan tal cual. El menú "⋯" va como hermano del botón
// principal (un botón dentro de otro no es HTML válido).
export function NotificationItem({
  notification,
  subjectName,
  when,
  className,
  onNavigate,
}: {
  notification: NotificationDto
  subjectName?: string
  when?: string
  className?: string
  // Se llama justo antes de navegar (p. ej. para cerrar el desplegable).
  onNavigate?: () => void
}) {
  const markRead = useMarkRead()
  const markUnread = useMarkUnread()
  const remove = useDeleteNotification()
  const { href, open, fail } = useNotificationActions(notification, onNavigate)
  const { id, read, title, message } = notification

  return (
    <div className={cn(ROW_CLASS, !read && "bg-primary/5", className)}>
      <button
        type="button"
        onClick={open}
        className={cn(MAIN_CLASS, "cursor-pointer", !href && read && "cursor-default")}
      >
        <NotificationBody
          type={notification.type}
          category={notification.category}
          title={title}
          message={message}
          when={when}
          subject={subjectName && notification.subjectId != null ? { id: notification.subjectId, name: subjectName } : null}
          read={!!read}
        />
      </button>
      <RowMenu
        read={!!read}
        onToggleRead={() => {
          if (id == null) return
          if (read) markUnread.mutate(id, { onError: fail("marcarla como no leída") })
          else markRead.mutate(id, { onError: fail("marcarla como leída") })
        }}
        onDelete={() => id != null && remove.mutate(id, { onError: fail("eliminarla") })}
      />
    </div>
  )
}

// Un hijo de un grupo desplegado: el texto de su aviso, enlazado a su destino.
function GroupChild({ notification, onNavigate }: { notification: NotificationDto; onNavigate?: () => void }) {
  const { href, open } = useNotificationActions(notification, onNavigate)
  const text = notification.message || notification.title
  return (
    <li>
      {href || !notification.read ? (
        <button
          type="button"
          onClick={open}
          className={cn(
            "block w-full cursor-pointer rounded-md px-3 py-1.5 text-left text-[13px] leading-snug outline-none hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/50",
            !notification.read && "font-medium",
          )}
        >
          {!notification.read && <span className="sr-only">Sin leer: </span>}
          {text}
        </button>
      ) : (
        <span className="block px-3 py-1.5 text-[13px] leading-snug">{text}</span>
      )}
    </li>
  )
}

// Varios avisos seguidos del mismo tipo y asignatura en un día ("3 apuntes nuevos en Álgebra").
// Abrirlo no marca nada como leído; marcarlo (menú) marca todos los del grupo. Cada hijo se abre
// y se marca por separado.
export function NotificationGroup({
  group,
  subjectName,
  when,
  className,
  onNavigate,
}: {
  group: NotificationGroupEntry
  subjectName?: string
  when?: string
  className?: string
  onNavigate?: () => void
}) {
  const [open, setOpen] = useState(false)
  const markRead = useMarkRead()
  const markUnread = useMarkUnread()
  const remove = useDeleteNotification()
  const fail = useFail()

  const { notifications } = group
  const count = notifications.length
  const unread = notifications.filter((n) => !n.read)
  const allRead = unread.length === 0
  const noun = groupNoun(group.type) ?? "avisos"
  const title = `${count} ${noun}${subjectName ? ` en ${subjectName}` : ""}`
  const listId = `notification-group-${group.key}`
  const ids = (list: NotificationDto[]) => list.flatMap((n) => (n.id != null ? [n.id] : []))

  return (
    <div className={cn(ROW_CLASS, "flex-wrap", unread.length > 0 && "bg-primary/5", className)}>
      <div className={cn(MAIN_CLASS, "cursor-pointer")} onClick={() => setOpen((value) => !value)}>
        <NotificationBody
          type={group.type}
          category={notifications[0].category}
          title={title}
          when={when}
          subject={subjectName ? { id: group.subjectId, name: subjectName } : null}
          read={allRead}
        />
      </div>
      <RowMenu
        read={allRead}
        count={count}
        onToggleRead={() => {
          if (allRead) {
            ids(notifications).forEach((id) => markUnread.mutate(id, { onError: fail("marcarlas como no leídas") }))
          } else {
            ids(unread).forEach((id) => markRead.mutate(id, { onError: fail("marcarlas como leídas") }))
          }
        }}
        onDelete={() => ids(notifications).forEach((id) => remove.mutate(id, { onError: fail("eliminarlas") }))}
      />
      <div className="basis-full pb-3 pl-15">
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={open}
          aria-controls={listId}
          className="h-8 cursor-pointer gap-1 rounded-full px-3 text-xs"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Ocultar" : `Ver los ${count}`}
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
        </Button>
        {open && (
          <ul id={listId} className="mt-2 mr-3 space-y-0.5 border-l-2 pl-1">
            {notifications.map((notification) => (
              <GroupChild key={notification.id} notification={notification} onNavigate={onNavigate} />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
