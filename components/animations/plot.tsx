"use client"

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react"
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
    <div ref={ref} className="min-w-0 overflow-hidden rounded-lg border bg-background">
      <svg
        width={width}
        height={height}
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
        <line x1={0} x2={width} y1={axisY} y2={axisY} className="stroke-border" />
        <line x1={axisX} x2={axisX} y1={0} y2={height} className="stroke-border" />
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

export function Choices<T extends string | number>({ label, options, value, onChange }: { label: string; options: { value: T; text?: string; tex?: string }[]; value: T; onChange: (value: T) => void }) {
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

export const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
export const mix = (from: number[], to: number[], t: number) => to.map((value, i) => (from[i] ?? value) + (value - (from[i] ?? value)) * t)
