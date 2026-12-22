"use client"

import { useState } from "react"
import { METRICS, type MetricId, type Vec } from "@/lib/animations/topology"
import { unitBall } from "@/lib/tools/numeric/vector-norms"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, ease, format, mix, pathOf, Plot, Readout, Slider, useAnimation, type Range } from "./plot"

const BALLS: Partial<Record<MetricId, { x: number; y: number }[]>> = { euclidea: unitBall(2), taxi: unitBall(1), maximo: unitBall(Infinity) }
const VIEW: Range = [-2.2, 2.2]
const NOTES: Record<MetricId, string> = {
  euclidea: "Se mide en línea recta. Los puntos a menos de r del centro forman un círculo.",
  taxi: "Solo se puede ir en horizontal y en vertical, y se suma todo. La bola es un rombo.",
  maximo: "Solo cuenta el mayor de los dos desplazamientos. La bola es un cuadrado.",
  discreta: "Todos los demás puntos están a distancia 1. Hasta r = 1 la bola es solo el centro; en cuanto se pasa, entra el plano entero.",
}

// La bola abierta B(0, r) con cuatro métricas y la distancia del centro a un punto.
export function UnitBalls() {
  const [id, setId] = useState<MetricId>("euclidea")
  const [from, setFrom] = useState(BALLS.euclidea!)
  const [progress, setProgress] = useState(1)
  const [r, setR] = useState(1)
  const [p, setP] = useState<Vec>([0.8, 0.5])
  const { run } = useAnimation()
  const index = METRICS.findIndex((metric) => metric.id === id)
  const target = BALLS[id]
  const ball = target?.map((point, i) => {
    const [x, y] = mix([from[i].x, from[i].y], [point.x, point.y], ease(progress))
    return { x: r * x, y: r * y }
  })
  const distance = METRICS[index].distance(p[0], p[1])
  const inside = distance < r
  const change = (value: MetricId) => {
    setFrom(target ?? BALLS.euclidea!)
    setId(value)
    setProgress(0)
    run(600, setProgress)
  }
  return (
    <AnimationFrame title="Cambia la distancia y cambia la bola">
      <Choices label="Métrica" options={METRICS} value={id} onChange={change} />
      <div className="mx-auto max-w-md">
        <Plot x={VIEW} y={VIEW} ratio={1} max={999} label={`Bola de radio ${format(r)}; el punto está a distancia ${format(distance)}, ${inside ? "dentro" : "fuera"}`}>
          {(scale) => {
            const { px, py } = scale
            const [corner, goal] = [{ x: p[0], y: 0 }, { x: p[0], y: p[1] }]
            const route = { euclidea: [{ x: 0, y: 0 }, goal], taxi: [{ x: 0, y: 0 }, corner, goal], maximo: Math.abs(p[0]) >= Math.abs(p[1]) ? [{ x: 0, y: 0 }, corner] : [corner, goal], discreta: [] }[id]
            return (
              <>
                {ball ? <path d={`${pathOf(ball, scale)}Z`} strokeDasharray="6 4" strokeWidth={2.5} className="fill-blue-500/20 stroke-blue-600 dark:stroke-blue-400" /> : r > 1 && <rect width={scale.width} height={scale.height} className="fill-blue-500/20" />}
                <path d={pathOf(route, scale)} fill="none" strokeWidth={3} strokeLinecap="round" className="stroke-orange-500" />
                <circle cx={px(0)} cy={py(0)} r={5.5} className="fill-blue-600 dark:fill-blue-400" />
                <DragPoint scale={scale} at={p} within={{ x: [-2, 2], y: [-2, 2] }} label="Punto y" className={inside ? "fill-emerald-600 dark:fill-emerald-400" : "fill-red-600 dark:fill-red-400"} onMove={setP} />
              </>
            )
          }}
        </Plot>
      </div>
      <Slider label={`Radio: r = ${format(r)}`} value={r} range={[0.25, 2]} step={0.05} onChange={setR} />
      <Readout items={[{ label: "Distancia al centro:", value: format(distance), tone: "moving" }, { label: "¿En la bola?", value: inside ? "sí" : "no", tone: inside ? "ok" : "bad" }]} />
      <StepNotes index={index} steps={METRICS.map((metric) => ({ title: metric.text, note: NOTES[metric.id] }))} />
    </AnimationFrame>
  )
}
