"use client"

import { useEffect, useRef, useState } from "react"
import { Pause, Play } from "lucide-react"
import { MathBlock } from "@/components/tools/math-block"
import { Button } from "@/components/ui/button"
import { useElementWidth } from "@/hooks/use-element-width"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { clipLine, H_MIN, SECANT_FUNCTIONS, secantSlope } from "@/lib/animations/secant"
import { AnimationFrame } from "./animation-frame"

const START = { a: 1, h: 2 }
const SAMPLES = 160
const PLAY_MS = 3500

const format = (value: number, digits = 2) => (Math.abs(value) < 0.5 * 10 ** -digits ? 0 : value).toFixed(digits).replace(".", ",").replace("-", "−")

// De la recta secante a la tangente (#632): se arrastran los puntos P y Q, o se pulsa el botón y Q se acerca solo.
export default function SecantTangent() {
  const [id, setId] = useState(SECANT_FUNCTIONS[0].id)
  const [a, setA] = useState(START.a)
  const [h, setH] = useState(START.h)
  const [playing, setPlaying] = useState(false)
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<"p" | "q" | null>(null)
  const reduced = useReducedMotion()

  const { tex, f, derivative, x: xRange, y: yRange } = SECANT_FUNCTIONS.find((option) => option.id === id) ?? SECANT_FUNCTIONS[0]
  const height = Math.round(Math.min(Math.max(width * 0.55, 240), 400))
  const maxH = Math.max(xRange[1] - a, H_MIN)
  const px = (x: number) => ((x - xRange[0]) / (xRange[1] - xRange[0])) * width
  const py = (y: number) => height - ((y - yRange[0]) / (yRange[1] - yRange[0])) * height

  useEffect(() => {
    if (!playing) return
    const from = h
    const begin = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      const t = Math.min((now - begin) / PLAY_MS, 1)
      const eased = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2
      setH(from + (H_MIN - from) * eased)
      if (t < 1) frame = requestAnimationFrame(step)
      else setPlaying(false)
    })
    return () => cancelAnimationFrame(frame)
    // Solo al pulsar: `h` cambia en cada fotograma y reiniciaría la animación.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing])

  const moveP = (x: number) => {
    const next = Math.round(Math.min(Math.max(x, xRange[0]), xRange[1] - 0.5) * 100) / 100
    setA(next)
    setH((current) => Math.min(current, xRange[1] - next))
  }
  const moveQ = (x: number) => setH(Math.min(Math.max(x - a, H_MIN), maxH))

  const onMove = (event: React.PointerEvent) => {
    if (!drag.current || !svg.current) return
    const x = xRange[0] + ((event.clientX - svg.current.getBoundingClientRect().left) / width) * (xRange[1] - xRange[0])
    if (drag.current === "p") moveP(x)
    else moveQ(x)
  }
  const grab = (point: "p" | "q") => (event: React.PointerEvent) => {
    setPlaying(false)
    drag.current = point
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const release = () => {
    drag.current = null
  }

  const play = () => {
    if (reduced) setH(H_MIN)
    else {
      if (h < 0.1) setH(Math.min(START.h, maxH))
      setPlaying(true)
    }
  }

  const slope = secantSlope(f, a, h)
  const exact = derivative(a)
  const curve = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const x = xRange[0] + ((xRange[1] - xRange[0]) * i) / SAMPLES
    return `${i ? "L" : "M"}${px(x).toFixed(1)} ${py(f(x)).toFixed(1)}`
  }).join("")
  const line = (m: number) => {
    const [from, to] = clipLine(a, f(a), m, xRange, yRange)
    return { x1: px(from[0]), y1: py(from[1]), x2: px(to[0]), y2: py(to[1]) }
  }
  const q = a + h

  return (
    <AnimationFrame title="De la recta secante a la tangente">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Función">
        {SECANT_FUNCTIONS.map((option) => (
          <Button
            key={option.id}
            type="button"
            size="sm"
            variant={option.id === id ? "default" : "outline"}
            aria-pressed={option.id === id}
            className="cursor-pointer"
            onClick={() => {
              setPlaying(false)
              setId(option.id)
              setA(START.a)
              setH(START.h)
            }}
          >
            <MathBlock tex={option.tex} display={false} />
          </Button>
        ))}
      </div>

      <div ref={ref} className="min-w-0 overflow-hidden rounded-lg border">
        <svg ref={svg} width={width} height={height} className="block touch-pan-y select-none" onPointerMove={onMove} role="img" aria-label={`Recta secante por los puntos de abscisa ${format(a)} y ${format(q)}: pendiente ${format(slope)}`}>
          <line x1={0} x2={width} y1={py(0)} y2={py(0)} className="stroke-border" />
          <line x1={px(0)} x2={px(0)} y1={0} y2={height} className="stroke-border" />
          <path d={curve} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
          <line {...line(exact)} strokeWidth={1.5} strokeDasharray="5 5" className="stroke-emerald-600 dark:stroke-emerald-400" />
          <line {...line(slope)} strokeWidth={2.5} className="stroke-orange-500" />
          <path d={`M${px(a)} ${py(f(a))} H${px(q)} V${py(f(q))}`} fill="none" strokeDasharray="3 3" className="stroke-muted-foreground" />
          {([["q", q, "Q", "fill-orange-500"], ["p", a, "P", "fill-amber-500"]] as const).map(([point, x, name, fill]) => (
            <g key={point} onPointerDown={grab(point)} onPointerUp={release} onPointerCancel={release} className="cursor-grab touch-none active:cursor-grabbing">
              <circle cx={px(x)} cy={py(f(x))} r={20} fill="transparent" />
              <circle cx={px(x)} cy={py(f(x))} r={7} strokeWidth={2} className={`${fill} stroke-card`} />
              <text x={px(x) + (point === "p" ? -12 : 12)} y={py(f(x)) - 10} textAnchor={point === "p" ? "end" : "start"} fontSize={13} className="fill-foreground font-semibold">
                {name}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <label className="grid gap-1">
          <span>
            Punto P: <span className="tabular-nums">a = {format(a)}</span>
          </span>
          <input type="range" min={xRange[0]} max={xRange[1] - 0.5} step={0.01} value={a} className="accent-amber-500" onChange={(event) => { setPlaying(false); moveP(Number(event.target.value)) }} />
        </label>
        <label className="grid gap-1">
          <span>
            Distancia a Q: <span className="tabular-nums">h = {format(h)}</span>
          </span>
          <input type="range" min={H_MIN} max={maxH} step={0.01} value={h} className="accent-orange-500" onChange={(event) => { setPlaying(false); setH(Number(event.target.value)) }} />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button type="button" className="min-w-44 cursor-pointer" onClick={() => (playing ? setPlaying(false) : play())}>
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          {playing ? "Pausar" : "Acercar Q a P"}
        </Button>
        <dl className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <div className="flex gap-1.5">
            <dt className="text-orange-700 dark:text-orange-400">Pendiente de la secante</dt>
            <dd className="font-semibold tabular-nums">{format(slope, 3)}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="text-emerald-700 dark:text-emerald-400">Derivada en P</dt>
            <dd className="font-semibold tabular-nums">{format(exact, 3)}</dd>
          </div>
        </dl>
      </div>
      <MathBlock tex="f'(a)=\lim_{h\to 0}\frac{f(a+h)-f(a)}{h}" className="text-sm" />
    </AnimationFrame>
  )
}
