"use client"

import Link from "next/link"
import { Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/auth-context"
import { useMe, useUpdateLeaderboardVisibility } from "@/hooks/api/use-profile"
import { useToast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

// Botón que apunta a las clasificaciones con un clic; sin username lleva al perfil a elegirlo. Lo usan la
// invitación de abajo y «Tus ligas» de Actividad.
export function ParticipateButton({ label = "Participar", className, variant }: {
  label?: string
  className?: string
  variant?: "default" | "outline"
}) {
  const update = useUpdateLeaderboardVisibility()
  const { isAuthenticated } = useAuth()
  const { data: me } = useMe(isAuthenticated)
  const toast = useToast()

  if (!me || me.leaderboardVisible) return null

  if (!me.username?.trim()) {
    return (
      <Button asChild variant="outline" className={cn("shrink-0", className)}>
        <Link href="/perfil">Elegir nombre de usuario</Link>
      </Button>
    )
  }
  return (
    <Button
      type="button"
      variant={variant}
      className={cn("shrink-0 cursor-pointer", className)}
      disabled={update.isPending}
      onClick={() =>
        update.mutate(true, {
          onSuccess: () => toast.success("Ya apareces en las clasificaciones."),
          onError: () => toast.error("No se pudo guardar tu participación. Inténtalo de nuevo."),
        })
      }
    >
      {label}
    </Button>
  )
}

// Invitación a aparecer en las clasificaciones. Participar es voluntario y por defecto nadie sale, así que
// quien no se ha apuntado ve esto en lugar de su puesto (y no sale en las tablas ni en las ligas). Se apunta
// aquí con un clic o desde Perfil → Cuenta; hace falta tener username. No pinta nada si ya participa o si
// aún no se sabe (carga o sin sesión).
export function LeaderboardOptIn({ className }: { className?: string }) {
  const { isAuthenticated } = useAuth()
  const { data: me } = useMe(isAuthenticated)

  if (!me || me.leaderboardVisible) return null

  const hasUsername = !!me.username?.trim()

  return (
    <div className={cn("flex flex-col gap-3 rounded-lg border border-dashed p-4 sm:flex-row sm:items-center sm:justify-between", className)}>
      <div className="flex items-start gap-3">
        <Eye className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
        <div className="space-y-0.5">
          <p className="text-sm font-medium">No apareces en las clasificaciones</p>
          <p className="text-sm text-muted-foreground">
            {hasUsername
              ? "Si participas, se mostrará tu nombre de usuario en las ligas y en la tabla de cada cuestionario. Puedes salir cuando quieras desde tu perfil."
              : "Para participar necesitas un nombre de usuario, que es lo que verán los demás."}
          </p>
        </div>
      </div>
      <ParticipateButton />
    </div>
  )
}
