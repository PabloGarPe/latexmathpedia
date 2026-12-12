"use client"

import { useMemo, useState } from "react"
import { FamilyCard } from "@/components/badges/family-card"
import { LevelCard } from "@/components/badges/level-card"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/contexts/auth-context"
import { useMyBadges } from "@/hooks/api/use-badges"
import { BADGE_TIERS, groupBadges } from "@/lib/badges"
import { cn } from "@/lib/utils"

const FILTERS = [
  { id: "all", label: "Todas" },
  { id: "got", label: "Conseguidas" },
  { id: "todo", label: "Por conseguir" },
] as const
type FilterId = (typeof FILTERS)[number]["id"]

// /perfil/insignias: nivel y puntos arriba y una tarjeta por familia de insignias. Las no conseguidas
// se ven (en gris), no se ocultan: así se sabe qué hay que hacer.
export function BadgesView() {
  const { isAuthenticated } = useAuth()
  const { data, isLoading, isError } = useMyBadges(isAuthenticated)
  const [filter, setFilter] = useState<FilterId>("all")

  const families = useMemo(() => groupBadges(data?.badges), [data?.badges])
  const shown = families.filter(
    (family) => filter === "all" || (filter === "got" ? family.unlockedCount > 0 : !family.done),
  )

  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy>
        <Skeleton className="h-28 rounded-xl" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  if (isError || !data) {
    return (
      <p className="rounded-xl border px-5 py-8 text-center text-sm text-muted-foreground">
        No se han podido cargar tus insignias. Inténtalo de nuevo en un momento.
      </p>
    )
  }

  return (
    <div className="space-y-5">
      <LevelCard data={data} families={families} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filtrar insignias" className="inline-flex gap-0.5 rounded-lg bg-muted p-0.75 text-sm">
          {FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={cn(
                "min-h-8.5 cursor-pointer rounded-md px-3 transition-colors",
                filter === id ? "bg-background font-medium shadow-xs" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-[13px] text-muted-foreground">{BADGE_TIERS.map((tier) => tier.name).join(" → ")}</span>
      </div>

      {shown.length > 0 ? (
        <section aria-label="Insignias por familia" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((family) => (
            <FamilyCard key={family.metric} family={family} />
          ))}
        </section>
      ) : (
        <p className="rounded-xl border px-5 py-8 text-center text-sm text-muted-foreground">
          {filter === "got" ? "Todavía no has conseguido ninguna. ¡Empieza con un cuestionario!" : "Las has conseguido todas."}
        </p>
      )}
    </div>
  )
}
