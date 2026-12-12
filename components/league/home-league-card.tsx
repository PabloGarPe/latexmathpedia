"use client"

import Link from "next/link"
import { Trophy } from "lucide-react"
import { useLeague, useMyLeagues } from "@/hooks/api/use-leagues"
import { formatLeaguePoints, ordinalRank, pointsGap } from "@/lib/league"
import { cn } from "@/lib/utils"

const ROW = "flex flex-col gap-0.5 px-4 py-3 hover:bg-muted/50"

// Tarjeta de Inicio (#425), junto a la racha: «Tu mejor liga este mes · 1.º en {asignatura}» y una línea
// con otra liga y lo que le falta para el podio. Solo sale si participas y has puntuado en alguna liga
// este mes; si no, nada (sin caja vacía).
export function HomeLeagueCard({ className }: { className?: string }) {
  const { month, rows, participating } = useMyLeagues()
  const ranked = rows.filter((row) => row.rank != null)
  const best = ranked[0]
  // La otra liga que se enseña: la más cercana al podio fuera de él; si todas están en él, la siguiente.
  const other = ranked.slice(1).find((row) => (row.rank as number) > 3) ?? ranked[1]
  // La liga de la que se cuentan los puntos que faltan (la «otra» o, si solo hay una, la mejor).
  const target = other ?? (best && (best.rank as number) > 3 ? best : undefined)
  const needsPodium = target != null && (target.rank as number) > 3
  const { data: targetLeague } = useLeague(target?.id, month, 0, 10, needsPodium)

  if (!participating || !best) return null

  const thirdScore = targetLeague?.content?.[2]?.score
  const gap = target && needsPodium && thirdScore != null ? pointsGap(thirdScore - target.score) : null
  const targetText = target
    ? needsPodium
      ? `${ordinalRank(target.rank as number)} en ${target.name}${gap != null ? ` · te faltan ${formatLeaguePoints(gap)} puntos para el podio` : ""}`
      : `${ordinalRank(target.rank as number)} en ${target.name} · estás en el podio`
    : null

  return (
    <section aria-label="Tu liga este mes" className={cn("divide-y overflow-hidden rounded-xl border", className)}>
      <Link href={`/asignaturas/${best.id}/liga`} className={ROW}>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Trophy className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
          Tu mejor liga este mes
        </span>
        <span className="font-semibold">
          {ordinalRank(best.rank as number)} en {best.name}
        </span>
      </Link>
      {target && targetText && (
        <Link href={`/asignaturas/${target.id}/liga`} className={cn(ROW, "text-[13px] text-muted-foreground")}>
          {targetText}
        </Link>
      )}
    </section>
  )
}
