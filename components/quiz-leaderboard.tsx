"use client"

import { useState } from "react"
import { CircleHelp, Trophy } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PageNav } from "@/components/page-nav"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { LeaderboardOptIn } from "@/components/leaderboard/opt-in-card"
import { Podium, avatarOf, entryName, type PodiumEntry } from "@/components/leaderboard/podium"
import { UserAvatar } from "@/components/user-avatar"
import { useQuizLeaderboard } from "@/hooks/api/use-quizzes"
import type { LeaderboardEntryDto } from "@/lib/api/quizzes"
import { formatScore } from "@/lib/quiz-score"

const PAGE_SIZE = 10

const toPodiumEntry = (entry: LeaderboardEntryDto): PodiumEntry => ({
  ...entry,
  valueLabel: `${formatScore(entry.bestAdjustedScore)} / 10`,
})

export function QuizLeaderboard({ quizId }: { quizId: number }) {
  const [page, setPage] = useState(0)
  const { data, isLoading } = useQuizLeaderboard(quizId, page, PAGE_SIZE)

  const entries = data?.content ?? []
  const totalPages = data?.totalPages ?? 0
  // El podio solo en la primera página; en las demás, lista simple.
  const podium = page === 0 ? entries.slice(0, 3) : []
  const rest = page === 0 ? entries.slice(3) : entries

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5 text-amber-500" />
          Tabla de líderes
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Cómo se calcula la puntuación"
                className="cursor-help rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <CircleHelp className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" className="max-w-xs text-balance">
              Cuenta tu mejor puntuación ponderada por el número de intento: cuantos más intentos
              necesites, menos puntúa el resultado. Por eso un 10 en un reintento puede aparecer
              aquí con menos de 10.
            </TooltipContent>
          </Tooltip>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Cargando tabla de líderes...</p>
        ) : entries.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Todavía no hay nadie en la tabla. ¡Sé el primero!
          </p>
        ) : (
          <>
            {podium.length > 0 && <Podium entries={podium.map(toPodiumEntry)} />}

            {rest.length > 0 && (
              <ol className="divide-y overflow-hidden rounded-lg border">
                {rest.map((entry) => (
                  <li
                    key={entry.userId}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm"
                  >
                    <span className="w-7 text-center font-semibold tabular-nums text-muted-foreground">
                      {entry.rank}
                    </span>
                    <UserAvatar user={avatarOf(toPodiumEntry(entry))} className="h-7 w-7 text-xs" />
                    <span className="min-w-0 flex-1 truncate font-medium">{entryName(entry)}</span>
                    <span className="font-semibold tabular-nums">{formatScore(entry.bestAdjustedScore)}</span>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}

        <PageNav page={page} totalPages={totalPages} onPageChange={setPage} />

        {/* Solo aparecen quienes han elegido participar: el resto ve cómo apuntarse. */}
        <LeaderboardOptIn />
      </CardContent>
    </Card>
  )
}
