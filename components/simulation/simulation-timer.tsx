"use client"

import { useEffect, useRef, useState } from "react"
import { Timer } from "lucide-react"
import { clockTone, formatClock, remainingMs, type ClockTone } from "@/lib/simulation"
import { cn } from "@/lib/utils"

const TONE_CLASS: Record<ClockTone, string> = {
  ok: "border-border text-foreground",
  warn: "border-amber-500/60 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  danger: "border-red-500/60 bg-red-500/10 text-red-700 dark:text-red-300",
}

// Cuenta atrás del simulacro. `deadline` es un instante del reloj del navegador (ver `deadlineFrom`).
// Al llegar a cero llama a `onExpire` una sola vez; si ya ha pasado al montar (se recargó la página
// con el tiempo agotado), la llamada es inmediata. El lector de pantalla no oye cada segundo: el
// `role="timer"` no anuncia solo.
export function SimulationTimer({ deadline, onExpire }: { deadline: number; onExpire: () => void }) {
  const [now, setNow] = useState(() => Date.now())
  const expired = useRef(false)
  const onExpireRef = useRef(onExpire)
  useEffect(() => {
    onExpireRef.current = onExpire
  })

  useEffect(() => {
    const tick = () => {
      setNow(Date.now())
      if (!expired.current && Date.now() >= deadline) {
        expired.current = true
        onExpireRef.current()
      }
    }
    tick()
    const id = window.setInterval(tick, 500)
    // Una pestaña en segundo plano frena los temporizadores: al volver se corrige al momento.
    document.addEventListener("visibilitychange", tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener("visibilitychange", tick)
    }
  }, [deadline])

  const remaining = remainingMs(deadline, now) ?? 0
  return (
    <div
      role="timer"
      aria-live="off"
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm font-semibold tabular-nums transition-colors",
        TONE_CLASS[clockTone(remaining)],
      )}
    >
      <Timer className="h-4 w-4" aria-hidden />
      <span className="sr-only">Tiempo restante: </span>
      {formatClock(remaining)}
    </div>
  )
}
