"use client"

import { useEffect, useState } from "react"
import { ChevronLeft, ChevronRight, Pause, Play, SkipBack, SkipForward } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useReducedMotion } from "@/hooks/use-reduced-motion"

// Controles de una ejecución paso a paso: primero, anterior, reproducir, siguiente, último y una barra para
// saltar. Con «reducir movimiento» en el sistema no hay reproducción automática: solo los botones.
export function Stepper({
  count,
  index,
  onChange,
  intervalMs = 900,
  label = "Paso",
  firstNumber = 0,
}: {
  count: number
  index: number
  onChange: (index: number) => void
  intervalMs?: number
  label?: string
  // Número con el que se nombra el primer paso: 0 si es el estado inicial, 1 si ya es un paso.
  firstNumber?: number
}) {
  const reduced = useReducedMotion()
  const [playing, setPlaying] = useState(false)
  const last = count - 1

  useEffect(() => {
    if (!playing) return
    if (index >= last) {
      setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => onChange(index + 1), intervalMs)
    return () => window.clearTimeout(timer)
  }, [playing, index, last, intervalMs, onChange])

  const go = (target: number) => {
    setPlaying(false)
    onChange(Math.min(Math.max(target, 0), last))
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-2.5" role="group" aria-label="Controles paso a paso">
      <Button type="button" variant="outline" size="icon" onClick={() => go(0)} disabled={index <= 0} aria-label="Primer paso" className="cursor-pointer">
        <SkipBack aria-hidden="true" />
      </Button>
      <Button type="button" variant="outline" size="icon" onClick={() => go(index - 1)} disabled={index <= 0} aria-label="Paso anterior" className="cursor-pointer">
        <ChevronLeft aria-hidden="true" />
      </Button>
      {!reduced && (
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => {
            if (playing) setPlaying(false)
            else {
              if (index >= last) onChange(0)
              setPlaying(true)
            }
          }}
          disabled={count <= 1}
          aria-label={playing ? "Pausar" : "Reproducir"}
          className="cursor-pointer"
        >
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </Button>
      )}
      <Button type="button" variant="outline" size="icon" onClick={() => go(index + 1)} disabled={index >= last} aria-label="Paso siguiente" className="cursor-pointer">
        <ChevronRight aria-hidden="true" />
      </Button>
      <Button type="button" variant="outline" size="icon" onClick={() => go(last)} disabled={index >= last} aria-label="Último paso" className="cursor-pointer">
        <SkipForward aria-hidden="true" />
      </Button>
      <input
        type="range"
        min={0}
        max={Math.max(last, 0)}
        value={index}
        onChange={(event) => go(Number(event.target.value))}
        aria-valuetext={`${label} ${index + firstNumber}`}
        aria-label={`${label} (de ${firstNumber} a ${last + firstNumber})`}
        className="min-w-24 flex-1 accent-primary"
        disabled={count <= 1}
      />
      {/* Reserva el ancho del último paso: al llegar a dos cifras, la barra no salta de línea. */}
      <span className="grid text-right text-sm tabular-nums text-muted-foreground">
        <span aria-hidden="true" className="invisible col-start-1 row-start-1">{label} {last + firstNumber} de {last + firstNumber}</span>
        <span aria-live="polite" className="col-start-1 row-start-1">{label} {index + firstNumber} de {last + firstNumber}</span>
      </span>
      {reduced && <span className="basis-full text-xs text-muted-foreground">Tu sistema pide reducir el movimiento: no hay reproducción automática, avanza con los botones.</span>}
    </div>
  )
}
