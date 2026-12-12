import Link from "next/link"
import { Medal } from "lucide-react"
import { LeaderboardOptIn } from "@/components/leaderboard/opt-in-card"
import type { LeagueStandingDto } from "@/lib/api/leagues"
import { BADGES_HREF } from "@/lib/badges"
import {
  adviceText,
  formatLeaguePoints,
  monthName,
  ordinalRank,
  podiumBadgeText,
  quizzesCountLabel,
  type StandingAdvice,
} from "@/lib/league"
import { cn } from "@/lib/utils"

// «Tu posición» (#425): dónde estás y qué te falta. No participas → la invitación; participas sin
// haber puntuado → «Aún no has puntuado este mes»; en un mes cerrado, cómo quedaste y la insignia.
export function MyPosition({
  standing,
  month,
  isCurrent,
  daysLeft,
  advice,
  className,
}: {
  standing: LeagueStandingDto
  month: string
  isCurrent: boolean
  daysLeft: number | null
  // Lo que te falta para subir; null mientras se calcula o si no aplica.
  advice: StandingAdvice | null
  className?: string
}) {
  if (!standing.participating) return <LeaderboardOptIn className={className} />

  const rank = standing.rank
  if (rank == null) {
    return (
      <section aria-label="Tu posición" className={cn("space-y-1 rounded-xl border p-4", className)}>
        <p className="font-semibold">{isCurrent ? "Aún no has puntuado este mes" : `No puntuaste en ${monthName(month)}`}</p>
        {isCurrent && (
          <p className="text-sm text-muted-foreground">Haz un cuestionario de la asignatura para entrar en la clasificación.</p>
        )}
      </section>
    )
  }

  const total = standing.totalParticipants ?? rank
  const badge = isCurrent ? null : podiumBadgeText(rank)
  return (
    <section aria-label="Tu posición" className={cn("space-y-2 rounded-xl border p-4", className)}>
      {isCurrent ? (
        <p className="text-3xl font-bold tabular-nums">
          {ordinalRank(rank)} <span className="text-base font-normal text-muted-foreground">de {total}</span>
        </p>
      ) : (
        <p className="text-2xl font-bold">
          Quedaste {ordinalRank(rank)} <span className="text-base font-normal text-muted-foreground">de {total}</span>
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        {formatLeaguePoints(standing.score)} puntos · {quizzesCountLabel(standing.quizzesCount ?? 0)}
      </p>
      {isCurrent && advice && <p className="text-sm font-medium">{adviceText(advice, daysLeft)}</p>}
      {badge && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <Medal className="h-4 w-4 text-amber-500" aria-hidden="true" />
          {badge}.
          <Link href={BADGES_HREF} className="underline underline-offset-4 hover:text-foreground">
            Ver mis insignias
          </Link>
        </p>
      )}
    </section>
  )
}
