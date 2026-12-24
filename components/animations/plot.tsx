"use client"

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react"
import { Pause, Play } from "lucide-react"
import { MathBlock } from "@/components/tools/math-block"
import { Button } from "@/components/ui/button"
import { useElementWidth } from "@/hooks/use-element-width"
import { useReducedMotion } from "@/hooks/use-reduced-motion"

// Piezas comunes de las animaciones que se tocan. Colores: azul, lo exacto; naranja, lo que se calcula o se mueve;
// verde, se cumple; rojo, falla.

export type Range = [number, number]
export type Scale = { width: number; height: number; px: (x: number) => number; py: (y: number) => number }

export const format = (value: number, digits = 2) => (Math.abs(value) < 0.5 * 10 ** -digits ? 0 : value).toFixed(digits).replace(".", ",").replace("-", "−")

export const pathOf = (points: { x: number; y: number }[], { px, py }: Scale) => {
  let pen = "M"
  return points
    .map(({ x, y }) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        pen = "M"
        return ""
      }
      const command = `${pen}${px(x).toFixed(1)} ${py(y).toFixed(1)}`
      pen = "L"
      return command
    })
    .join("")
}

export const sample = (f: (x: number) => number, [from, to]: Range, count = 160) =>
  Array.from({ length: count + 1 }, (_, i) => {
    const x = from + ((to - from) * i) / count
    return { x, y: f(x) }
  })

// Dibujo al ancho real de su hueco, con los ejes. `onTap` recibe el punto tocado, en las unidades del dibujo.
export function Plot({
  x,
  y,
  label,
  ratio = 0.55,
  min = 220,
  max = 380,
  xName,
  yName,
  axes = true,
  onTap,
  children,
}: {
  x: Range
  y: Range
  label: string
  ratio?: number
  min?: number
  max?: number
  xName?: string
  yName?: string
  axes?: boolean
  onTap?: (x: number, y: number) => void
  children: (scale: Scale) => ReactNode
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const height = Math.round(Math.min(Math.max(width * ratio, min), max))
  const px = (value: number) => ((value - x[0]) / (x[1] - x[0])) * width
  const py = (value: number) => height - ((value - y[0]) / (y[1] - y[0])) * height
  const axisY = Math.min(Math.max(py(0), 0), height)
  const axisX = Math.min(Math.max(px(0), 0), width)
  return (
    <div ref={ref} className="@container min-w-0 overflow-hidden rounded-lg border bg-background">
      <svg
        width={width}
        height={height}
        // El alto sale también por CSS para que el HTML del servidor ya lo tenga y no salte al medir el ancho.
        style={{ height: `clamp(${min}px, calc(${ratio} * (100cqi + 2px)), ${max}px)` }}
        role={onTap ? undefined : "img"}
        aria-label={label}
        className={`block touch-pan-y select-none ${onTap ? "cursor-crosshair" : ""}`}
        onClick={
          onTap &&
          ((event) => {
            const box = event.currentTarget.getBoundingClientRect()
            onTap(x[0] + ((event.clientX - box.left) / width) * (x[1] - x[0]), y[1] - ((event.clientY - box.top) / height) * (y[1] - y[0]))
          })
        }
      >
        {axes && <line x1={0} x2={width} y1={axisY} y2={axisY} className="stroke-border" />}
        {axes && <line x1={axisX} x2={axisX} y1={0} y2={height} className="stroke-border" />}
        {children({ width, height, px, py })}
        {xName && (
          <text x={width - 6} y={Math.min(axisY + 15, height - 5)} textAnchor="end" fontSize={13} className="fill-muted-foreground italic">
            {xName}
          </text>
        )}
        {yName && (
          <text x={Math.min(axisX + 6, width - 14)} y={14} fontSize={13} className="fill-muted-foreground italic">
            {yName}
          </text>
        )}
      </svg>
    </div>
  )
}

// Punto que se arrastra en horizontal, con el ratón, el dedo o las flechas del teclado.
export function Handle({
  scale,
  x,
  y,
  value,
  range,
  step = 0.05,
  label,
  className = "fill-orange-500",
  onMove,
}: {
  scale: Scale
  x: number
  y: number
  value: number
  range: Range
  step?: number
  label: string
  className?: string
  onMove: (value: number) => void
}) {
  const dragging = useRef(false)
  const move = (event: PointerEvent<SVGGElement>) => {
    const svg = event.currentTarget.ownerSVGElement
    if (!dragging.current || !svg) return
    const box = svg.getBoundingClientRect()
    const [left, right] = [scale.px(range[0]), scale.px(range[1])]
    onMove(Math.min(Math.max(range[0] + ((event.clientX - box.left - left) / (right - left)) * (range[1] - range[0]), range[0]), range[1]))
  }
  const release = () => {
    dragging.current = false
  }
  const onKeyDown = (event: KeyboardEvent) => {
    const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key]
    if (!direction) return
    event.preventDefault()
    onMove(Math.min(Math.max(value + direction * step, range[0]), range[1]))
  }
  return (
    <g
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={range[0]}
      aria-valuemax={range[1]}
      aria-valuenow={Math.round(value * 100) / 100}
      className="group cursor-grab touch-none outline-none active:cursor-grabbing"
      onPointerDown={(event) => {
        dragging.current = true
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
      onKeyDown={onKeyDown}
    >
      <circle cx={scale.px(x)} cy={scale.py(y)} r={20} fill="transparent" />
      <circle cx={scale.px(x)} cy={scale.py(y)} r={12} fill="none" strokeWidth={2} className="stroke-transparent group-focus-visible:stroke-ring" />
      <circle cx={scale.px(x)} cy={scale.py(y)} r={7.5} strokeWidth={2} className={`${className} stroke-background`} />
    </g>
  )
}

// Punto que se arrastra por el plano, o solo en vertical con `axis="y"`. Con el teclado, las flechas.
export function DragPoint({
  scale,
  at: [x, y],
  within,
  axis,
  step = 0.1,
  label,
  className = "fill-orange-500",
  onMove,
}: {
  scale: Scale
  at: [number, number]
  within: { x: Range; y: Range }
  axis?: "y"
  step?: number
  label: string
  className?: string
  onMove: (point: [number, number]) => void
}) {
  const dragging = useRef(false)
  const clamp = (value: number, [low, high]: Range) => Math.min(Math.max(value, low), high)
  const go = (nx: number, ny: number) => onMove([axis === "y" ? x : clamp(nx, within.x), clamp(ny, within.y)])
  const release = () => {
    dragging.current = false
  }
  const spanX = scale.px(1) - scale.px(0)
  const spanY = scale.py(1) - scale.py(0)
  return (
    <g
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={Math.round((axis === "y" ? y : x) * 100) / 100}
      aria-valuetext={axis === "y" ? format(y) : `(${format(x)}; ${format(y)})`}
      className="group cursor-grab touch-none outline-none active:cursor-grabbing"
      onClick={(event) => event.stopPropagation()}
      onPointerDown={(event) => {
        dragging.current = true
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={(event) => {
        const svg = event.currentTarget.ownerSVGElement
        if (!dragging.current || !svg) return
        const box = svg.getBoundingClientRect()
        go((event.clientX - box.left - scale.px(0)) / spanX, (event.clientY - box.top - scale.py(0)) / spanY)
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onKeyDown={(event) => {
        const move = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key]
        if (!move) return
        event.preventDefault()
        go(x + move[0] * step, y + move[1] * step)
      }}
    >
      <circle cx={scale.px(x)} cy={scale.py(y)} r={20} fill="transparent" />
      <circle cx={scale.px(x)} cy={scale.py(y)} r={12} fill="none" strokeWidth={2} className="stroke-transparent group-focus-visible:stroke-ring" />
      <circle cx={scale.px(x)} cy={scale.py(y)} r={7.5} strokeWidth={2} className={`${className} stroke-background`} />
    </g>
  )
}

// Flecha entre dos puntos, en las unidades del dibujo. El color, con `stroke-…`.
export function Arrow({ scale, from, to, className, width = 2.5 }: { scale: Scale; from: [number, number]; to: [number, number]; className: string; width?: number }) {
  const [x1, y1, x2, y2] = [scale.px(from[0]), scale.py(from[1]), scale.px(to[0]), scale.py(to[1])]
  const length = Math.hypot(x2 - x1, y2 - y1)
  if (!(length > 3)) return null
  const head = Math.min(9, length / 2)
  const [ux, uy] = [((x2 - x1) / length) * head, ((y2 - y1) / length) * head]
  const f = (value: number) => value.toFixed(1)
  return (
    <path
      d={`M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}M${f(x2 - ux - uy * 0.6)} ${f(y2 - uy + ux * 0.6)}L${f(x2)} ${f(y2)}L${f(x2 - ux + uy * 0.6)} ${f(y2 - uy - ux * 0.6)}`}
      fill="none"
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    />
  )
}

export function Choices<T extends string | number>({ label, options: given, value, onChange }: { label: string; options: ({ value: T; text?: string; tex?: string } | { id: T; text: string })[]; value: T; onChange: (value: T) => void }) {
  const options = given.map((option) => ("id" in option ? { value: option.id, text: option.text, tex: undefined } : option))
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-2">
      {options.map((option) => (
        <Button key={option.value} type="button" size="sm" variant={option.value === value ? "default" : "outline"} aria-pressed={option.value === value} className="cursor-pointer" onClick={() => onChange(option.value)}>
          {option.tex ? <MathBlock tex={option.tex} display={false} /> : option.text}
        </Button>
      ))}
    </div>
  )
}

export function Slider({ label, value, range, step, onChange }: { label: ReactNode; value: number; range: Range; step: number; onChange: (value: number) => void }) {
  return (
    <label className="grid gap-1 text-sm tabular-nums">
      <span>{label}</span>
      <input type="range" min={range[0]} max={range[1]} step={step} value={value} className="w-full cursor-pointer accent-orange-500" onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  )
}

const TONES = { neutral: "", exact: "text-blue-700 dark:text-blue-400", moving: "text-orange-700 dark:text-orange-400", ok: "text-emerald-700 dark:text-emerald-400", bad: "text-red-700 dark:text-red-400" }

export function Readout({ items }: { items: { label: string; value: ReactNode; tone?: keyof typeof TONES }[] }) {
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
      {items.map((item) => (
        <div key={item.label} className={`flex gap-1.5 ${TONES[item.tone ?? "neutral"]}`}>
          <dt>{item.label}</dt>
          <dd className="font-semibold tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

// Lleva un progreso de 0 a 1 en `duration` ms. Con «reducir movimiento» salta al final.
export function useAnimation() {
  const frame = useRef(0)
  const [running, setRunning] = useState(false)
  const reduced = useReducedMotion()
  const stop = useCallback(() => {
    cancelAnimationFrame(frame.current)
    setRunning(false)
  }, [])
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  const run = (duration: number, onProgress: (progress: number) => void) => {
    cancelAnimationFrame(frame.current)
    if (reduced) {
      setRunning(false)
      return onProgress(1)
    }
    setRunning(true)
    const begin = performance.now()
    const step = (now: number) => {
      const progress = Math.min(Math.max((now - begin) / duration, 0), 1)
      onProgress(progress)
      if (progress < 1) frame.current = requestAnimationFrame(step)
      else setRunning(false)
    }
    frame.current = requestAnimationFrame(step)
  }
  return { run, stop, running }
}

// Un instante `t` entre 0 y `end`, que se mueve con el deslizador o se reproduce en `seconds` segundos.
export function useClock(end: number, seconds: number, start = 0) {
  const [t, setT] = useState(start)
  const { run, stop, running } = useAnimation()
  return {
    t,
    end,
    running,
    set: (value: number) => {
      stop()
      setT(value)
    },
    toggle: () => {
      if (running) return stop()
      const from = t >= end * 0.999 ? 0 : t
      run(seconds * 1000 * (1 - from / end), (progress) => setT(from + (end - from) * progress))
    },
  }
}

export function TimeControl({ clock, label, play = "Reproducir" }: { clock: ReturnType<typeof useClock>; label: (t: string) => ReactNode; play?: string }) {
  return (
    <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
      <Button type="button" size="sm" className="cursor-pointer" onClick={clock.toggle}>
        {clock.running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        {/* Los dos textos ocupan el mismo hueco: si el botón cambiara de ancho, el deslizador saltaría de línea. */}
        <span className="grid justify-items-start">
          {[play, "Pausar"].map((text, i) => <span key={i} aria-hidden={clock.running !== (i === 1)} className={`col-start-1 row-start-1 ${clock.running === (i === 1) ? "" : "invisible"}`}>{text}</span>)}
        </span>
      </Button>
      <div className="min-w-48 flex-1">
        <Slider label={label(format(clock.t))} value={clock.t} range={[0, clock.end]} step={clock.end / 200} onChange={clock.set} />
      </div>
    </div>
  )
}

export const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
export const mix = (from: number[], to: number[], t: number) => to.map((value, i) => (from[i] ?? value) + (value - (from[i] ?? value)) * t)
