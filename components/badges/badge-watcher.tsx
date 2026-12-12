"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import toast from "react-hot-toast"
import { BadgeIcon } from "@/components/badges/badge-icon"
import { useAuth } from "@/contexts/auth-context"
import { useMyBadges } from "@/hooks/api/use-badges"
import type { UserBadgesDto } from "@/lib/api/badges"
import { BADGES_HREF, buildNotice, newlyUnlocked, type BadgeNotice } from "@/lib/badges"

function BadgeToast({ notice, id }: { notice: BadgeNotice; id: string }) {
  return (
    <div
      role="status"
      className="flex max-w-sm items-center gap-3 rounded-xl border border-border bg-popover px-3.5 py-3 text-popover-foreground shadow-lg"
    >
      <BadgeIcon icon={notice.icon} tierIndex={notice.tierIndex ?? 1} />
      <div className="min-w-0 space-y-0.5 text-sm">
        {notice.levelUp != null && <p className="font-bold text-amber-600 dark:text-amber-400">¡Nivel {notice.levelUp}!</p>}
        <p className="font-semibold">{notice.title}</p>
        <p className="text-[13px] text-muted-foreground">{notice.text}</p>
      </div>
      <Link
        href={BADGES_HREF}
        onClick={() => toast.dismiss(id)}
        className="ml-1 shrink-0 text-[13px] underline underline-offset-2"
      >
        Ver
      </Link>
    </div>
  )
}

// Avisa de las insignias nuevas. El back las concede al consultar `GET /me/badges` y no manda ninguna
// notificación, así que se compara cada respuesta con la anterior (la caché) y, por lo conseguido en
// medio, sale un toast con icono, nombre y «Ver». La primera respuesta tras iniciar sesión solo fija
// la referencia (las que ya cumplía se conceden ahí, sin avisar). Entregar un cuestionario, abrir o
// votar un PDF y completar el perfil invalidan la query y la vuelven a pedir.
export function BadgeWatcher() {
  const { isAuthenticated, email } = useAuth()
  const { data } = useMyBadges(isAuthenticated)
  const previous = useRef<{ user: string; data: UserBadgesDto } | null>(null)

  useEffect(() => {
    if (!isAuthenticated) {
      previous.current = null
      return
    }
    if (!data) return
    const before = previous.current
    previous.current = { user: email, data }
    // Primera carga de esta sesión (o de otro usuario) o respuesta idéntica: nada que avisar.
    if (!before || before.user !== email || before.data === data) return

    const notice = buildNotice(newlyUnlocked(before.data.badges, data.badges), before.data, data)
    if (notice) toast.custom((t) => <BadgeToast notice={notice} id={t.id} />, {
        duration: 7000,
        // Abajo a la derecha lo taparía el botón del chat.
        position: "bottom-center",
      })
  }, [data, email, isAuthenticated])

  return null
}
