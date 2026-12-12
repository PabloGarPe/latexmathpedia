"use client"

import { Crown } from "lucide-react"
import { UserAvatar } from "@/components/user-avatar"
import { cn } from "@/lib/utils"

// Lo que necesita el podio de cada puesto. Lo comparten la tabla de líderes de un cuestionario y las
// ligas por asignatura: cada una convierte sus entradas a esto con el valor ya formateado.
export type PodiumEntry = {
  userId?: number
  username?: string | null
  hasAvatar?: boolean
  avatarUpdatedAt?: string | null
  // Puntuación ya formateada ("8.5 / 10", "23.5 pts").
  valueLabel: string
}

// Estilo por puesto del podio: altura del escalón y colores de medalla.
const PODIUM_STYLE: Record<
  1 | 2 | 3,
  { height: string; step: string; medal: string; ring: string }
> = {
  1: {
    height: "h-28",
    step: "from-amber-300 to-amber-500 dark:from-amber-400 dark:to-amber-600",
    medal: "bg-amber-400 text-amber-950",
    ring: "ring-amber-400",
  },
  2: {
    height: "h-20",
    step: "from-zinc-200 to-zinc-400 dark:from-zinc-400 dark:to-zinc-600",
    medal: "bg-zinc-300 text-zinc-800",
    ring: "ring-zinc-300",
  },
  3: {
    height: "h-14",
    step: "from-orange-300 to-orange-500 dark:from-orange-400 dark:to-orange-700",
    medal: "bg-orange-400 text-orange-950",
    ring: "ring-orange-400",
  },
}

export const entryName = (entry: { username?: string | null }) => entry.username?.trim() || "Usuario sin perfil"

export const avatarOf = (entry: PodiumEntry) => ({
  id: entry.userId,
  username: entry.username,
  hasAvatar: entry.hasAvatar,
  avatarUpdatedAt: entry.avatarUpdatedAt,
})

function PodiumPlace({ entry, place }: { entry: PodiumEntry; place: 1 | 2 | 3 }) {
  const style = PODIUM_STYLE[place]
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      {place === 1 && (
        <Crown
          className="mb-1 h-7 w-7 animate-bounce fill-amber-400 text-amber-500 [animation-duration:2.5s]"
          aria-label="Primer puesto"
        />
      )}
      <UserAvatar
        user={avatarOf(entry)}
        className={cn(
          "h-12 w-12 text-lg font-bold ring-4",
          style.medal,
          style.ring,
          place === 1 && "h-14 w-14 text-xl",
        )}
      />
      <p className="mt-2 w-full truncate text-center text-sm font-semibold" title={entryName(entry)}>
        {entryName(entry)}
      </p>
      <p className="text-xs text-muted-foreground">{entry.valueLabel}</p>
      <div
        className={cn(
          "mt-2 flex w-full items-start justify-center rounded-t-lg bg-linear-to-b pt-2 text-2xl font-extrabold text-black/60 shadow-inner",
          style.height,
          style.step,
        )}
      >
        {place}
      </div>
    </div>
  )
}

// Orden visual clásico: 2º · 1º · 3º. Si hay menos de 3, los huecos no se pintan.
export function Podium({ entries }: { entries: PodiumEntry[] }) {
  const [first, second, third] = entries
  return (
    <div className="mx-auto flex max-w-md items-end gap-2 sm:gap-4">
      {second ? <PodiumPlace entry={second} place={2} /> : <div className="flex-1" />}
      {first && <PodiumPlace entry={first} place={1} />}
      {third ? <PodiumPlace entry={third} place={3} /> : <div className="flex-1" />}
    </div>
  )
}
