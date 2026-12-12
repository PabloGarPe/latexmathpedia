import type { UserBadgesDto } from "@/lib/api/badges"
import { closestBadge, closestText, levelProgress, type BadgeFamily } from "@/lib/badges"

// Tarjeta de nivel: número, puntos, lo que falta para el siguiente, insignias conseguidas y la que
// está más cerca.
export function LevelCard({ data, families }: { data: UserBadgesDto; families: BadgeFamily[] }) {
  const { level, points, perLevel, toNext, into, percent } = levelProgress(data)
  const closest = closestBadge(families)
  const near = closest ? closestText(closest) : null

  return (
    <section
      aria-label="Tu nivel"
      className="flex flex-wrap items-center gap-5 rounded-xl border bg-card px-5 py-4.5"
    >
      <span className="flex size-16 shrink-0 flex-col items-center justify-center rounded-full bg-amber-100 leading-none text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
        <span className="text-[11px] font-medium">Nivel</span>
        <span className="text-[26px] font-bold tabular-nums">{level}</span>
      </span>
      <div className="flex min-w-60 flex-1 flex-col gap-2">
        <p className="flex flex-wrap justify-between gap-x-3 text-sm">
          <span>
            <b>{points} puntos</b> · te faltan {toNext} para el nivel {level + 1}
          </span>
          <span className="text-muted-foreground tabular-nums">
            {data.unlockedCount ?? 0} de {data.totalCount ?? families.reduce((sum, f) => sum + f.tiers.length, 0)} insignias
          </span>
        </p>
        <span
          role="img"
          aria-label={`${into} de ${perLevel} puntos del nivel ${level}`}
          className="block h-2 overflow-hidden rounded-full bg-muted"
        >
          <span className="block h-full rounded-full bg-amber-500" style={{ width: `${percent}%` }} />
        </span>
        {near && (
          <p className="text-[13px] text-muted-foreground">
            Lo más cerca: <b className="text-foreground">{near.name}</b>, {near.action} ({near.points}).
          </p>
        )}
      </div>
    </section>
  )
}

