"use client"

import { useAuth } from "@/contexts/auth-context"
import { CF_ANALYTICS_TOKEN } from "@/lib/env"

// Cloudflare Web Analytics: mide visitas sin cookies ni almacenamiento en el navegador, así que no
// necesita consentimiento (ver política de cookies). Solo se carga si hay token
// (`NEXT_PUBLIC_CF_ANALYTICS_TOKEN`). Igual que AdSense, es código de terceros y el access token va
// en la sesión (#292): a los administradores no se les carga. React 19 sube el <script async src> al
// <head> y lo deduplica.
export function AnalyticsScript() {
  const { loading, isAdmin } = useAuth()

  if (!CF_ANALYTICS_TOKEN || loading || isAdmin) return null

  return (
    <script
      async
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon={JSON.stringify({ token: CF_ANALYTICS_TOKEN })}
    />
  )
}
