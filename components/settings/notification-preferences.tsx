"use client"

import { useMemo } from "react"
import Link from "next/link"
import { RefreshCw, RotateCcw } from "lucide-react"
import { SettingsSection } from "@/components/settings/settings-section"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { useNotificationPreferences, useUpdateNotificationPreferences } from "@/hooks/api/use-notifications"
import { useMySubscriptions } from "@/hooks/api/use-subscriptions"
import { useToast } from "@/hooks/use-toast"
import type { NotificationPreferenceDto, UpdateNotificationPreferenceItem } from "@/lib/api/notifications"
import { cn } from "@/lib/utils"
import { categoryMeta, channelMeta, compareCategories, scopeShortLabel } from "@/lib/notifications/registry"

// La pantalla se construye a partir de los datos del backend, sin asumir su forma actual:
//  - una sección por `category` y una fila por `type`;
//  - una columna por canal presente (hoy solo IN_APP; si llega EMAIL aparece sola);
//  - el conmutador de alcance solo sale si el tipo admite más de uno (`availableScopes.length > 1`).
// Cada cambio se guarda al momento (optimista, con vuelta atrás si falla).

type Row = NotificationPreferenceDto & { type: string; channel: string; category: string }

type TypeGroup = {
  type: string
  label: string
  description: string
  // Una celda por canal.
  cells: Row[]
}

const isComplete = (row: NotificationPreferenceDto): row is Row =>
  !!row.type && !!row.channel && !!row.category

// Conmutador de alcance: una opción pulsada entre las que admite el tipo (hoy «Todas» o «Mis
// asignaturas»). Se atenúa si el aviso está apagado, pero sigue siendo editable.
function ScopeToggle({
  label,
  scopes,
  value,
  dimmed,
  onChange,
}: {
  label: string
  scopes: string[]
  value: string
  dimmed: boolean
  onChange: (scope: string) => void
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("flex gap-0.5 rounded-lg border p-0.5 transition-opacity", dimmed && "opacity-45")}
    >
      {scopes.map((scope) => {
        const pressed = scope === value
        return (
          <button
            key={scope}
            type="button"
            aria-pressed={pressed}
            onClick={() => !pressed && onChange(scope)}
            className={cn(
              "min-h-8 cursor-pointer whitespace-nowrap rounded-md px-2.5 text-[13px] outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50",
              pressed ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent",
            )}
          >
            {scopeShortLabel(scope)}
          </button>
        )
      })}
    </div>
  )
}

export function NotificationPreferences() {
  const toast = useToast()
  const { data, isLoading, isError, refetch } = useNotificationPreferences()
  const update = useUpdateNotificationPreferences()
  // Con alcance "Solo mis asignaturas" y sin suscripciones no llega ningún aviso: se avisa en línea.
  const subscriptions = useMySubscriptions()
  const hasNoSubscriptions = subscriptions.isSuccess && subscriptions.data.length === 0

  const { channels, categories } = useMemo(() => {
    const rows = (data ?? []).filter(isComplete)
    const channels = [...new Set(rows.map((r) => r.channel))]
    const byCategory = new Map<string, Map<string, TypeGroup>>()
    for (const row of rows) {
      const types = byCategory.get(row.category) ?? new Map<string, TypeGroup>()
      const group = types.get(row.type) ?? {
        type: row.type,
        label: row.label ?? row.type,
        description: row.description ?? "",
        cells: [],
      }
      group.cells.push(row)
      types.set(row.type, group)
      byCategory.set(row.category, types)
    }
    const categories = [...byCategory.entries()]
      .sort(([a], [b]) => compareCategories(a, b))
      .map(([category, types]) => ({ category, groups: [...types.values()] }))
    return { channels, categories }
  }, [data])

  const save = (changes: UpdateNotificationPreferenceItem[]) =>
    update.mutate(changes, {
      onError: () => toast.error("No se pudo guardar la preferencia. Inténtalo de nuevo."),
    })

  const toItem = (row: Row, patch: Partial<UpdateNotificationPreferenceItem>) =>
    ({ type: row.type, channel: row.channel, enabled: row.enabled ?? true, ...patch }) as UpdateNotificationPreferenceItem

  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true">
        {[0, 1].map((key) => (
          <Skeleton key={key} className="h-56 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl border p-10 text-center">
        <p className="text-sm text-muted-foreground">No se pudieron cargar tus preferencias.</p>
        <Button variant="outline" size="sm" className="cursor-pointer" onClick={() => void refetch()}>
          <RefreshCw className="h-4 w-4" />
          Reintentar
        </Button>
      </div>
    )
  }

  if (categories.length === 0) {
    return <p className="rounded-xl border p-10 text-center text-sm text-muted-foreground">No hay notificaciones configurables.</p>
  }

  const showChannelLabels = channels.length > 1

  return (
    <>
      {categories.map(({ category, groups }) => {
        const meta = categoryMeta(category)
        return (
          <SettingsSection
            key={category}
            title={meta.sectionTitle}
            description={meta.sectionDescription || undefined}
            icon={meta.icon}
          >
            {groups.map((group) => {
              const modified = group.cells.filter((c) => c.enabled !== c.defaultEnabled && c.defaultEnabled != null)
              return (
                <div
                  key={group.type}
                  className="flex flex-wrap items-center gap-x-6 gap-y-3 py-4 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1 basis-60 space-y-0.5">
                    <p className="text-sm font-medium leading-none">{group.label}</p>
                    <p className="text-sm text-muted-foreground">
                      {group.description}
                      {modified.length > 0 && (
                        <Button
                          variant="link"
                          size="sm"
                          className="ml-1 h-auto cursor-pointer gap-1 p-0 text-xs"
                          onClick={() => save(modified.map((c) => toItem(c, { enabled: c.defaultEnabled as boolean })))}
                        >
                          <RotateCcw className="h-3 w-3" />
                          Restablecer
                        </Button>
                      )}
                    </p>
                  </div>

                  {/* Una columna por canal, cada una con su alcance (si lo admite) y su interruptor. */}
                  <div className="flex items-end gap-6">
                    {group.cells.map((cell) => {
                      const channel = channelMeta(cell.channel)
                      const scopes = (cell.availableScopes ?? []) as string[]
                      const enabled = cell.enabled ?? true
                      return (
                        <div key={cell.channel} className="flex flex-col items-end gap-1.5">
                          {showChannelLabels && <span className="text-xs text-muted-foreground">{channel.label}</span>}
                          <div className="flex items-center gap-3">
                            {scopes.length > 1 && (
                              <ScopeToggle
                                label={`Alcance de ${group.label}`}
                                scopes={scopes}
                                value={cell.scope ?? scopes[0]}
                                dimmed={!enabled}
                                onChange={(scope) =>
                                  save([toItem(cell, { scope: scope as UpdateNotificationPreferenceItem["scope"] })])
                                }
                              />
                            )}
                            <Switch
                              checked={enabled}
                              onCheckedChange={(next) => save([toItem(cell, { enabled: next })])}
                              aria-label={`${group.label} · ${channel.label}`}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {hasNoSubscriptions && group.cells.some((c) => c.scope === "SUBSCRIBED" && c.enabled !== false) && (
                    <p className="basis-full text-xs text-amber-700 dark:text-amber-300">
                      No estás suscrito a ninguna asignatura, así que con «Mis asignaturas» no te llegará nada.{" "}
                      <Link href="/asignaturas" className="font-medium underline underline-offset-2">
                        Suscribirme
                      </Link>
                    </p>
                  )}
                </div>
              )
            })}
          </SettingsSection>
        )
      })}

      <p className="text-sm text-muted-foreground">
        Desactivar un aviso solo afecta a los nuevos: los que ya has recibido se conservan. La bienvenida, los avisos
        del equipo y lo que pasa con tus comentarios te llegan siempre.
      </p>
    </>
  )
}
