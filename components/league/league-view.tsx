"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight, CircleHelp, Trophy } from "lucide-react"
import { LeaderboardOptIn } from "@/components/leaderboard/opt-in-card"
import { Podium, avatarOf, entryName, type PodiumEntry } from "@/components/leaderboard/podium"
import { PageNav } from "@/components/page-nav"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { UserAvatar } from "@/components/user-avatar"
import { useAuth } from "@/contexts/auth-context"
import { useLeague, useMyLeagueStanding } from "@/hooks/api/use-leagues"
import type { LeagueEntryDto, LeagueStandingDto } from "@/lib/api/leagues"
import { currentMonth, daysUntil, formatLeaguePoints, monthLabel, shiftMonth } from "@/lib/league"
import { formatDate } from "@/lib/utils"

const PAGE_SIZE = 10

const toPodiumEntry = (entry: LeagueEntryDto): PodiumEntry => ({
  ...entry,
  valueLabel: `${formatLeaguePoints(entry.score)} pts`,
})

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border px-4 py-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-bold tabular-nums">{value}</p>
    </div>
  )
}

// Mi puesto en la liga del mes. Quien no participa ve la invitación a apuntarse en su lugar.
function MyStanding({ standing, isCurrent }: { standing: LeagueStandingDto; isCurrent: boolean }) {
  if (!standing.participating) return <LeaderboardOptIn />

  const days = isCurrent ? daysUntil(standing.endsAt) : null
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <Stat label="Tu puesto" value={standing.rank != null ? `#${standing.rank}` : "-"} />
        <Stat label="Tus puntos" value={formatLeaguePoints(standing.score)} />
        <Stat label="Cuestionarios" value={String(standing.quizzesCount ?? 0)} />
      </div>
      <p className="text-sm text-muted-foreground">
        {standing.rank == null
          ? isCurrent
            ? "Aún no has puntuado este mes: haz un cuestionario de la asignatura para entrar en la liga."
            : "No puntuaste en este mes."
          : null}{" "}
        {isCurrent
          ? days != null && `La liga se reinicia el ${formatDate(standing.endsAt)} (${days === 1 ? "queda 1 día" : `quedan ${days} días`}).`
          : "Liga cerrada."}
      </p>
    </div>
  )
}

export function LeagueView({ subjectId }: { subjectId: number }) {
  const { isAuthenticated } = useAuth()
  const now = currentMonth()
  const [month, setMonth] = useState(now)
  const [page, setPage] = useState(0)
  const isCurrent = month === now

  const { data, isLoading, isError } = useLeague(subjectId, month, page, PAGE_SIZE, isAuthenticated)
  const { data: standing } = useMyLeagueStanding(subjectId, month, isAuthenticated)

  const entries = data?.content ?? []
  const totalPages = data?.totalPages ?? 0
  // El podio solo en la primera página; en las demás, lista simple.
  const podium = page === 0 ? entries.slice(0, 3) : []
  const rest = page === 0 ? entries.slice(3) : entries

  const goToMonth = (next: string) => {
    setMonth(next)
    setPage(0)
  }

  return (
    <Card>
      <CardHeader className="space-y-4">
        <CardTitle className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-500" />
            Liga de {monthLabel(month)}
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="Cómo funciona la liga"
                  className="cursor-help rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <CircleHelp className="h-4 w-4" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right" className="max-w-xs text-balance">
                Cada mes puntúa, de cada cuestionario de la asignatura, tu mejor nota ponderada, y se suman.
                Repetir el mismo cuestionario no suma más. Al cerrar el mes, los tres primeros reciben una insignia.
              </TooltipContent>
            </Tooltip>
          </span>
          <span className="flex items-center gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="cursor-pointer"
              aria-label="Mes anterior"
              onClick={() => goToMonth(shiftMonth(month, -1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="cursor-pointer"
              aria-label="Mes siguiente"
              disabled={isCurrent}
              onClick={() => goToMonth(shiftMonth(month, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </span>
        </CardTitle>

        {standing && <MyStanding standing={standing} isCurrent={isCurrent} />}
      </CardHeader>

      <CardContent className="space-y-6">
        {isLoading ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Cargando la liga...</p>
        ) : isError ? (
          <p className="py-6 text-center text-sm text-muted-foreground">No se pudo cargar la liga. Inténtalo de nuevo más tarde.</p>
        ) : entries.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            {isCurrent ? "Todavía nadie ha puntuado este mes. ¡Sé el primero!" : "Nadie puntuó en este mes."}
          </p>
        ) : (
          <>
            {podium.length > 0 && <Podium entries={podium.map(toPodiumEntry)} />}

            {rest.length > 0 && (
              <ol className="divide-y overflow-hidden rounded-lg border">
                {rest.map((entry) => (
                  <li key={entry.userId} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    <span className="w-7 text-center font-semibold tabular-nums text-muted-foreground">{entry.rank}</span>
                    <UserAvatar user={avatarOf(toPodiumEntry(entry))} className="h-7 w-7 text-xs" />
                    <span className="min-w-0 flex-1 truncate font-medium">{entryName(entry)}</span>
                    <span className="text-xs text-muted-foreground">
                      {entry.quizzesCount} {entry.quizzesCount === 1 ? "cuestionario" : "cuestionarios"}
                    </span>
                    <span className="font-semibold tabular-nums">{formatLeaguePoints(entry.score)}</span>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}

        <PageNav page={page} totalPages={totalPages} onPageChange={setPage} />
      </CardContent>
    </Card>
  )
}
