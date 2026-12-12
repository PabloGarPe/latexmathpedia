"use client"

import Link from "next/link"
import { useAuth } from "@/contexts/auth-context"
import { useMyBadges } from "@/hooks/api/use-badges"
import { BADGES_HREF, levelProgress } from "@/lib/badges"

// «Nivel 3 · 5 pts para el 4» con una barra fina, bajo el nombre en la ficha del menú del perfil.
// Enlaza a /perfil/insignias. Sin sesión o si el back no responde (modo mock: 401) no pinta nada.
export function LevelMeter() {
  const { isAuthenticated } = useAuth()
  const { data } = useMyBadges(isAuthenticated)
  if (!isAuthenticated || !data) return null

  const { level, toNext, into, perLevel, percent } = levelProgress(data)
  return (
    <Link
      href={BADGES_HREF}
      className="flex flex-col gap-1.25 rounded-md text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span className="flex justify-between gap-2">
        <span className="font-semibold text-foreground">Nivel {level}</span>
        <span>
          {toNext} {toNext === 1 ? "pt" : "pts"} para el {level + 1}
        </span>
      </span>
      <span
        role="img"
        aria-label={`${into} de ${perLevel} puntos del nivel ${level}`}
        className="block h-1.25 overflow-hidden rounded-full bg-muted"
      >
        <span className="block h-full rounded-full bg-amber-500" style={{ width: `${percent}%` }} />
      </span>
    </Link>
  )
}
