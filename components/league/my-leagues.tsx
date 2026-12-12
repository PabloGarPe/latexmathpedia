"use client"

import Link from "next/link"
import { ParticipateButton } from "@/components/leaderboard/opt-in-card"
import { Skeleton } from "@/components/ui/skeleton"
import { useMyLeagues } from "@/hooks/api/use-leagues"
import { monthName, ordinalRank } from "@/lib/league"
import { getSubjectTheme } from "@/lib/subject-theme"
import { cn } from "@/lib/utils"

// «Tus ligas de diciembre» en Actividad (#425): una fila por asignatura suscrita con tu puesto («1.º de
// 5», en dorado el primero; «Sin puntuar» con borde discontinuo), que enlaza a su liga. Si no participas,
// la misma lista con «Participar en las ligas». Sin suscripciones no sale.
export function MyLeagues() {
  const { month, rows, ready, participating, loadingStandings } = useMyLeagues()
  if (!ready || rows.length === 0) return null

  return (
    <section aria-labelledby="activity-leagues" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="space-y-0.5">
          <h2 id="activity-leagues" className="text-lg font-semibold">
            Tus ligas de {monthName(month)}
          </h2>
          <p className="text-[13px] text-muted-foreground">
            {participating ? "Tu puesto este mes en cada asignatura que sigues" : "Solo aparecen quienes participan en las clasificaciones"}
          </p>
        </div>
        {!participating && <ParticipateButton label="Participar en las ligas" />}
      </div>

      {loadingStandings ? (
        <div className="grid gap-2 sm:grid-cols-2" aria-busy="true">
          {rows.slice(0, 4).map((row) => (
            <Skeleton key={row.id} className="h-14 rounded-xl" />
          ))}
        </div>
      ) : (
        <ul className="grid list-none gap-2 sm:grid-cols-2">
          {rows.map((row) => (
            <li key={row.id}>
              <Link
                href={`/asignaturas/${row.id}/liga`}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3 hover:bg-muted/50",
                  participating && row.rank == null && "border-dashed",
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span aria-hidden="true" className={cn("size-2.5 shrink-0 rounded-full", getSubjectTheme(row.id).accent)} />
                  <span className="truncate text-sm font-medium">{row.name}</span>
                </span>
                {participating && (
                  <span
                    className={cn(
                      "shrink-0 text-sm tabular-nums",
                      row.rank === 1 ? "font-bold text-amber-600 dark:text-amber-400" : row.rank != null ? "font-semibold" : "text-muted-foreground",
                    )}
                  >
                    {row.rank != null ? `${ordinalRank(row.rank)} de ${row.total}` : "Sin puntuar"}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
