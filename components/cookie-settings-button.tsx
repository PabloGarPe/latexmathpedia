"use client"

import { cn } from "@/lib/utils"

type GoogleFc = {
  callbackQueue?: Array<Record<string, () => void>>
  showRevocationMessage?: () => void
}

// Reabre el mensaje de consentimiento de Google («Privacidad y mensajes» de AdSense) para
// cambiar o retirar la elección (#293). La API documentada (`googlefc`) exige llamar a
// `showRevocationMessage()` desde `callbackQueue`, que Google vacía cuando su CMP está lista
// (si ya lo estaba, la ejecuta en el acto). React 19 bloquea `href="javascript:…"`, de ahí
// el botón. Si el script de AdSense no está cargado (administradores, bloqueadores de
// anuncios) no hay mensaje que abrir y el botón no hace nada.
export function CookieSettingsButton({
  className,
  children = "Configurar cookies",
}: {
  className?: string
  children?: React.ReactNode
}) {
  const open = () => {
    const w = window as unknown as { googlefc?: GoogleFc }
    w.googlefc = w.googlefc ?? {}
    w.googlefc.callbackQueue = w.googlefc.callbackQueue ?? []
    w.googlefc.callbackQueue.push({
      CONSENT_API_READY: () => w.googlefc?.showRevocationMessage?.(),
    })
  }

  return (
    <button type="button" onClick={open} className={cn("text-left", className)}>
      {children}
    </button>
  )
}
