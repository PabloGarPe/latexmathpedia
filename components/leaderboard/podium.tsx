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
  // Puntuación ya formateada ("8.5 / 10", "23,5 pts").
  valueLabel: string
  // Es el usuario con sesión: se marca con «Tú».
  isMe?: boolean
}

// Estilo por puesto del podio: altura del escalón y colores de medalla.
const PODIUM_STYLE: Record<
  1 | 2 | 3,
  { height: string; step: string; medal: string; ring: string; order: string }
> = {
  1: {
    order: "sm:order-2",
    height: "h-20",
    step: "from-amber-300 to-amber-500 dark:from-amber-400 dark:to-amber-600",
    medal: "bg-amber-400 text-amber-950",
    ring: "ring-amber-400",
  },
  2: {
    order: "sm:order-1",
    height: "h-14",
    step: "from-zinc-200 to-zinc-400 dark:from-zinc-400 dark:to-zinc-600",
    medal: "bg-zinc-300 text-zinc-800",
    ring: "ring-zinc-300",
  },
  3: {
    order: "sm:order-3",
    height: "h-10",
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
    <li
      className={cn(
        "flex min-w-0 flex-1 flex-col items-center max-sm:gap-1.5 max-sm:rounded-xl max-sm:border max-sm:px-1.5 max-sm:py-3",
        style.order,
        entry.isMe && "max-sm:border-primary max-sm:bg-primary/5",
      )}
    >
      {/* Escritorio: corona (quieta) y avatar sobre el escalón. Móvil: tarjeta compacta con la medalla. */}
      {place === 1 && (
        <Crown className="mb-1 hidden h-7 w-7 fill-amber-400 text-amber-500 sm:block" aria-label="Primer puesto" />
      )}
      <span
        aria-label={`Puesto ${place}`}
        className={cn("flex size-8 items-center justify-center rounded-full text-sm font-bold sm:hidden", style.medal)}
      >
        {place}
      </span>
      <UserAvatar
        user={avatarOf(entry)}
        className={cn(
          "hidden h-12 w-12 text-lg font-bold ring-4 sm:flex",
          style.medal,
          style.ring,
          place === 1 && "sm:h-14 sm:w-14 sm:text-xl",
        )}
      />
      <p className="w-full truncate text-center text-sm font-semibold sm:mt-2" title={entryName(entry)}>
        {entryName(entry)}
      </p>
      {entry.isMe && (
        <span className="rounded-full bg-primary px-1.5 py-px text-[10px] font-semibold text-primary-foreground sm:mt-0.5">Tú</span>
      )}
      <p className="text-xs text-muted-foreground">{entry.valueLabel}</p>
      <div
        aria-hidden="true"
        className={cn(
          "mt-2 hidden w-full items-start justify-center rounded-t-lg bg-linear-to-b pt-1.5 text-xl font-extrabold text-black/60 shadow-inner sm:flex",
          style.height,
          style.step,
        )}
      >
        {place}
      </div>
    </li>
  )
}

// En el DOM va en orden 1-2-3 (lo que lee un lector de pantalla); en escritorio el orden visual clásico
// es 2º · 1º · 3º con `order` de CSS, y en móvil son tres tarjetas en fila. Si hay menos de 3, los
// huecos no se pintan (en escritorio se reserva el sitio para que el escalón no se descentre).
export function Podium({ entries }: { entries: PodiumEntry[] }) {
  const [first, second, third] = entries
  const slots = [first, second, third] as (PodiumEntry | undefined)[]
  return (
    <ol className="mx-auto flex max-w-md list-none items-stretch gap-2 sm:items-end sm:gap-4" aria-label="Podio">
      {slots.map((entry, index) =>
        entry ? (
          <PodiumPlace key={index} entry={entry} place={(index + 1) as 1 | 2 | 3} />
        ) : (
          <li key={index} aria-hidden="true" className={cn("hidden flex-1 sm:block", PODIUM_STYLE[(index + 1) as 1 | 2 | 3].order)} />
        ),
      )}
    </ol>
  )
}
