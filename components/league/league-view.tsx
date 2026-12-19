"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Podium, type PodiumEntry } from "@/components/leaderboard/podium"
import { BoostQuizzes, useBoostItems } from "@/components/league/boost-quizzes"
import { LeagueHeader } from "@/components/league/league-header"
import { LeagueRules } from "@/components/league/league-rules"
import { LeagueTable, type LeagueRow } from "@/components/league/league-table"
import { MyPosition } from "@/components/league/my-position"
import { PageNav } from "@/components/page-nav"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useLeague, useLeagueZone, useMyLeagueStanding } from "@/hooks/api/use-leagues"
import { useSubject } from "@/hooks/api/use-subjects"
import type { LeagueEntryDto } from "@/lib/api/leagues"
import {
  currentMonth,
  daysUntil,
  formatLeaguePoints,
  monthFromParam,
  monthName,
  standingAdvice,
} from "@/lib/league"

const PAGE_SIZE = 10

// Liga mensual de una asignatura (#425). El mes va en la URL (`?mes=2026-11`); sin él, el mes en curso.
// Con sesión (la página ya está protegida): cabecera, tu posición y cómo sumar puntos, podio,
// clasificación (los 10 primeros y, si estás más abajo, tu zona; «Ver los N» despliega la lista
// paginada) y las reglas.
export function LeagueView({ subjectId }: { subjectId: number }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const now = currentMonth()
  const month = monthFromParam(searchParams.get("mes"), now)
  const isCurrent = month === now

  const [expanded, setExpanded] = useState(false)
  const [page, setPage] = useState(0)

  const { data: subject } = useSubject(subjectId)
  const top = useLeague(subjectId, month, 0, PAGE_SIZE)
  // Con la lista desplegada, la página que se mira; la primera ya está en `top`.
  const listed = useLeague(subjectId, month, page, PAGE_SIZE, expanded && page > 0)
  const { data: standing, isLoading: standingLoading } = useMyLeagueStanding(subjectId, month)

  const topEntries = top.data?.content ?? []
  const total = standing?.totalParticipants ?? top.data?.totalElements ?? null
  const myRank = standing?.participating ? (standing.rank ?? null) : null
  const daysLeft = isCurrent ? daysUntil(standing?.endsAt) : null

  // Tu zona (el de delante, tú y el de detrás) solo si estás fuera de los 10 primeros.
  const farDown = myRank != null && myRank > PAGE_SIZE
  const { zone } = useLeagueZone(subjectId, month, myRank, total ?? undefined, PAGE_SIZE, farDown)
  const ahead = farDown ? zone.find((entry) => entry.rank === (myRank as number) - 1) : undefined

  const advice =
    isCurrent && standing?.participating && myRank != null && standing.score != null
      ? standingAdvice({ rank: myRank, score: standing.score, thirdScore: topEntries[2]?.score, ahead })
      : null

  const changeMonth = (next: string) => {
    setExpanded(false)
    setPage(0)
    router.replace(next === now ? pathname : `${pathname}?mes=${next}`, { scroll: false })
  }

  const toPodiumEntry = (entry: LeagueEntryDto): PodiumEntry => ({
    ...entry,
    valueLabel: `${formatLeaguePoints(entry.score)} pts`,
    isMe: myRank != null && entry.rank === myRank,
  })

  // Colapsada: los 10 primeros y, si estás más abajo, «···» y tu zona (sin repetir ni dejar hueco si
  // tu zona empieza justo después del 10.º).
  const collapsedRows: LeagueRow[] = topEntries.map((entry) => ({ kind: "entry", entry }))
  if (farDown) {
    const beyond = zone.filter((entry) => (entry.rank ?? 0) > PAGE_SIZE)
    if (beyond.length > 0) {
      if ((beyond[0].rank ?? 0) > PAGE_SIZE + 1) collapsedRows.push({ kind: "gap" })
      collapsedRows.push(...beyond.map((entry): LeagueRow => ({ kind: "entry", entry })))
    }
  }
  const expandedEntries = page === 0 ? topEntries : (listed.data?.content ?? [])
  const expandedRows: LeagueRow[] = expandedEntries.map((entry) => ({ kind: "entry", entry }))

  const hasMore = (total ?? 0) > PAGE_SIZE
  const empty = top.isSuccess && topEntries.length === 0
  const showBoost = isCurrent && standing != null && standing.participating === true
  const boost = useBoostItems(subjectId, month, showBoost)
  // La liga aparece de una vez cuando tiene todo lo que decide qué se pinta: tu posición, «para sumar puntos»
  // y la clasificación. Antes cada bloque entraba cuando le llegaban sus datos (y el esqueleto de «para sumar
  // puntos» desaparecía si no había nada que enseñar) y empujaba lo de debajo (#526).
  const loading = top.isLoading || standingLoading || boost.loading
  const header = (
    <LeagueHeader
      subjectId={subjectId}
      subjectName={subject?.name}
      month={month}
      isCurrent={isCurrent}
      daysLeft={daysLeft}
      participants={total}
      onMonthChange={changeMonth}
    />
  )

  return (
    <div className="space-y-6">
      {header}

      {!loading && standing && (
        <div className={showBoost && boost.items.length > 0 ? "grid grid-cols-1 items-start gap-4 md:grid-cols-2" : undefined}>
          <MyPosition standing={standing} month={month} isCurrent={isCurrent} daysLeft={daysLeft} advice={advice} />
          {showBoost && <BoostQuizzes items={boost.items} />}
        </div>
      )}

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      ) : top.isError ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No se pudo cargar la liga. Inténtalo de nuevo más tarde.</p>
      ) : empty ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-4 py-10 text-center">
          <p className="font-semibold">
            {isCurrent ? `Nadie ha puntuado todavía en ${monthName(month)}` : `Nadie puntuó en ${monthName(month)}`}
          </p>
          {isCurrent && (
            <>
              <p className="max-w-sm text-sm text-muted-foreground">
                Haz un cuestionario de la asignatura y serás el primero de la liga.
              </p>
              <Button asChild>
                <Link href={`/asignaturas/${subjectId}`}>Ver los cuestionarios{subject?.name ? ` de ${subject.name}` : ""}</Link>
              </Button>
            </>
          )}
        </div>
      ) : (
        <>
          {topEntries.length > 0 && <Podium entries={topEntries.slice(0, 3).map(toPodiumEntry)} />}

          <section aria-labelledby="league-table" className="space-y-3">
            <h2 id="league-table" className="sr-only">
              Clasificación
            </h2>
            <LeagueTable rows={expanded ? expandedRows : collapsedRows} myRank={myRank} subjectId={subjectId} />
            {expanded ? (
              <>
                <PageNav page={page} totalPages={top.data?.totalPages ?? 0} onPageChange={setPage} />
                <div className="text-center">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="cursor-pointer"
                    onClick={() => {
                      setExpanded(false)
                      setPage(0)
                    }}
                  >
                    Ver menos
                  </Button>
                </div>
              </>
            ) : (
              hasMore && (
                <div className="text-center">
                  <Button type="button" variant="outline" size="sm" className="cursor-pointer" onClick={() => setExpanded(true)}>
                    Ver los {total} →
                  </Button>
                </div>
              )
            )}
          </section>
        </>
      )}

      {!loading && <LeagueRules />}
    </div>
  )
}
