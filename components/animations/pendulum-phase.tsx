"use client"

import { useEffect, useRef, useState } from "react"
import { Pause, Play, StepForward } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { pendulumStep, type Pendulum } from "@/lib/animations/initial-value"
import { AnimationFrame } from "./animation-frame"
import { format, pathOf, Plot, Readout, Slider } from "./plot"

const H = 0.01
const SPEED = 1.6
const MAX_TRAIL = 700
const degrees = (radians: number) => Math.round((radians * 180) / Math.PI)

const advance = (state: Pendulum, time: number) => {
  let next = state
  for (let i = 0; i < Math.round(time / H); i++) next = pendulumStep(next, H)
  return next
}

// El péndulo y, al lado, su estado (θ, θ′): una ecuación de orden 2 es un punto que se mueve en un plano.
export default function PendulumPhase() {
  const [start, setStart] = useState(2)
  const [state, setState] = useState<Pendulum>({ angle: 2, speed: 0 })
  const [trail, setTrail] = useState<{ x: number; y: number }[]>([{ x: 2, y: 0 }])
  const [playing, setPlaying] = useState(false)
  const current = useRef(state)
  const reduced = useReducedMotion()

  const show = (next: Pendulum, reset = false) => {
    current.current = next
    setState(next)
    setTrail((points) => (reset ? [] : points.slice(-MAX_TRAIL)).concat({ x: next.angle, y: next.speed }))
  }

  useEffect(() => {
    if (!playing) return
    let before = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      show(advance(current.current, Math.min((now - before) / 1000, 0.05) * SPEED))
      before = now
      frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing])

  const restart = (angle: number) => {
    setPlaying(false)
    setStart(angle)
    show({ angle, speed: 0 }, true)
  }

  return (
    <AnimationFrame title="El péndulo es un punto que se mueve en un plano">
      <div className="grid gap-3 sm:grid-cols-2">
        <Plot x={[-1.35, 1.35]} y={[-1.35, 1.35]} ratio={0.9} min={220} max={300} label={`Péndulo a ${degrees(state.angle)} grados de la vertical`}>
          {({ width, height }) => {
            const length = Math.min(width, height) * 0.38
            const [cx, cy] = [width / 2, height / 2]
            const [x, y] = [cx + length * Math.sin(state.angle), cy + length * Math.cos(state.angle)]
            return (
              <>
                <line x1={cx} x2={cx} y1={cy} y2={cy + length} strokeDasharray="4 4" className="stroke-muted-foreground" />
                <line x1={cx} y1={cy} x2={x} y2={y} strokeWidth={3} className="stroke-foreground" />
                <circle cx={cx} cy={cy} r={4} className="fill-foreground" />
                <circle cx={x} cy={y} r={13} className="fill-orange-500" />
                {/* La flecha es la velocidad: tangente a la circunferencia y proporcional a θ′. */}
                {Math.abs(state.speed) > 0.02 && <line x1={x} y1={y} x2={x + state.speed * 26 * Math.cos(state.angle)} y2={y - state.speed * 26 * Math.sin(state.angle)} strokeWidth={3} strokeLinecap="round" className="stroke-blue-500" />}
              </>
            )
          }}
        </Plot>
        <Plot x={[-3.3, 3.3]} y={[-2.4, 2.4]} ratio={0.9} min={220} max={300} xName="y₁ = θ" yName="y₂ = θ′" label={`Estado del péndulo: ángulo ${format(state.angle)}, velocidad ${format(state.speed)}`}>
          {(scale) => (
            <>
              <path d={pathOf(trail, scale)} fill="none" strokeWidth={2} className="stroke-blue-500" />
              <circle cx={scale.px(state.angle)} cy={scale.py(state.speed)} r={7} strokeWidth={2} className="fill-orange-500 stroke-background" />
            </>
          )}
        </Plot>
      </div>
      <Slider label={`Ángulo inicial: θ₀ = ${degrees(start)}°`} value={start} range={[0.2, 3]} step={0.05} onChange={restart} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {reduced ? (
          <Button type="button" size="sm" className="cursor-pointer" onClick={() => show(advance(current.current, 0.25))}>
            <StepForward aria-hidden="true" />
            Avanzar un poco
          </Button>
        ) : (
          <Button type="button" size="sm" className="cursor-pointer" onClick={() => setPlaying(!playing)}>
            {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            {playing ? "Pausar" : "Soltar el péndulo"}
          </Button>
        )}
        <Readout
          items={[
            { label: "y₁ = θ =", value: format(state.angle), tone: "moving" },
            { label: "y₂ = θ′ =", value: format(state.speed), tone: "exact" },
          ]}
        />
      </div>
    </AnimationFrame>
  )
}
