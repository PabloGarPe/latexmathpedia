"use client"

import { LevelMeter } from "@/components/badges/level-meter"
import { Badge } from "@/components/ui/badge"
import { UserAvatar } from "@/components/user-avatar"
import { useAuth } from "@/contexts/auth-context"
import { useMe } from "@/hooks/api/use-profile"
import { studyLabel } from "@/lib/profile"

// Ficha pequeña encima del menú del perfil: foto, nombre de usuario y grado y curso abreviados.
// Sustituye a la cabecera grande que se repetía en todas las secciones.
export function ProfileCard() {
  const { isAuthenticated, email, givenName, familyName } = useAuth()
  const { data: me } = useMe(isAuthenticated)

  // El nombre es el username; sin él (perfil por completar) se usa el nombre (el del perfil o, si
  // aún no hay, el de Keycloak), nunca el email.
  const fullName = [me?.firstName, me?.lastName].filter(Boolean).join(" ")
  const keycloakName = [givenName, familyName].filter(Boolean).join(" ")
  const name = me?.username || fullName || keycloakName || "Tu perfil"
  const missingUsername = me != null && !me.username
  const study = studyLabel(me?.degree, me?.currentYear)

  return (
    <div className="flex flex-col gap-2.5 p-1">
      <div className="flex items-center gap-3">
        <UserAvatar user={me ?? {}} fallbackLabel={email} initialsLength={2} className="size-11 shrink-0 text-base" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{name}</p>
          {study && <p className="truncate text-[13px] text-muted-foreground">{study}</p>}
          {missingUsername && (
            <Badge variant="outline" className="mt-1 border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-400">
              Falta el nombre de usuario
            </Badge>
          )}
        </div>
      </div>
      <LevelMeter />
    </div>
  )
}
