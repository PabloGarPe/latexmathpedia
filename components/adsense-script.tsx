"use client"

import Script from "next/script"
import { useAuth } from "@/contexts/auth-context"

// AdSense es código de terceros y el access token va en la sesión (`/api/auth/session`),
// así que un script externo podría leerlo (#292). A los administradores, que son las
// cuentas con más privilegios, no se les carga nunca.
//
// Consentimiento (#293): el mensaje de «Privacidad y mensajes» de AdSense (CMP certificada
// por Google, IAB TCF) lo despliega el propio tag, así que este se tiene que cargar para que
// el usuario pueda elegir. Mientras no haya consentimiento, Google sirve solo anuncios no
// personalizados y no escribe cookies publicitarias en el EEE, Reino Unido y Suiza. Nunca
// cargarlo con `strategy="beforeInteractive"` ni sacarlo de aquí: el botón «Configurar
// cookies» del pie (`CookieSettingsButton`) usa la API `googlefc` que define este script.
export function AdsenseScript() {
  const { loading, isAdmin } = useAuth()

  if (loading || isAdmin) return null

  return (
    <Script
      id="adsbygoogle-loader"
      async
      src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-6477110291995241"
      crossOrigin="anonymous"
      strategy="afterInteractive"
    />
  )
}
