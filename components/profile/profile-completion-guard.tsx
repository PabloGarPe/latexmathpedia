"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { useMe } from "@/hooks/api/use-profile"
import { isInternalPath } from "@/lib/utils"

export const PROFILE_PATH = "/dashboard/profile"

// Solo una vez por sesión de pestaña, y en memoria (nada en localStorage: la fuente de verdad es
// `profileCompletedAt` del servidor). Un flag de módulo sobrevive a las navegaciones internas
// pero se reinicia al recargar la pestaña.
let completionPromptShown = false

// La portada es donde se aterriza tras el login. Un enlace directo (PDF, cuestionario,
// comentario) se respeta: ahí basta con el banner.
const REDIRECT_FROM = "/dashboard"

export function isProfilePath(pathname: string) {
  return pathname === PROFILE_PATH || pathname.startsWith(`${PROFILE_PATH}/`)
}

// Formulario de perfil que, al guardar, vuelve a `next`.
export function profileCompletionHref(next: string) {
  return `${PROFILE_PATH}?next=${encodeURIComponent(next)}`
}

// Destino al que volver tras completar el perfil (solo rutas internas).
export function readProfileNext(search: string): string | null {
  const next = new URLSearchParams(search).get("next")
  return isInternalPath(next) && !isProfilePath(next.split(/[?#]/)[0]) ? next : null
}

// Lleva al formulario de perfil a quien aún no lo ha completado, una sola vez y solo si entra por
// la portada, justo tras cargar /me. No bloquea nada: si luego sale del formulario, queda el
// banner. Si /me falla (p. ej. 401 en modo mock) no hace nada. No renderiza nada.
export function ProfileCompletionGuard() {
  const { isAuthenticated } = useAuth()
  const { data: me } = useMe(isAuthenticated)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!me || me.profileCompletedAt != null || completionPromptShown) return
    completionPromptShown = true
    if (pathname === REDIRECT_FROM) router.replace(profileCompletionHref(pathname))
  }, [me, pathname, router])

  return null
}
