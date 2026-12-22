"use client"

import { useMemo, useState } from "react"
import { Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { FIELD_EXAMPLES, FIELD_RANGE } from "@/lib/animations/initial-value"
import { directionField, levelCurve, solutionThrough } from "@/lib/tools/numeric/isoclines"
import { AnimationFrame } from "./animation-frame"
import { Choices, format, pathOf, Plot, Readout, useAnimation } from "./plot"

const WINDOW = { t: FIELD_RANGE, y: FIELD_RANGE }
const STARTS = [{ t: -2, y: 1.2 }, { t: -1.9, y: 0.6 }, { t: -1.2, y: -0.6 }, { t: -2, y: 1.9 }, { t: -0.8, y: 0.9 }]
const MAX_TRAILS = 8
const ARROW = 0.45

type Point = { t: number; y: number }

// Se suelta un punto y sigue las flechas: la curva que deja es una solución.
export default function DirectionField() {
  const [id, setId] = useState(FIELD_EXAMPLES[0].id)
  const [levels, setLevels] = useState(false)
  const [starts, setStarts] = useState<Point[]>([STARTS[0]])
  const [progress, setProgress] = useState(0)
  const { run, stop, running } = useAnimation()
  const example = FIELD_EXAMPLES.find((option) => option.id === id) ?? FIELD_EXAMPLES[0]

  const field = useMemo(() => directionField(example.f, WINDOW, 17), [example])
  const curves = useMemo(() => example.levels.map((level) => levelCurve(example.f, level, WINDOW, 60)), [example])
  const trails = useMemo(() => starts.map(({ t, y }) => solutionThrough(example.f, t, y, WINDOW, 240).filter((point) => point.x >= t)), [starts, example])

  const last = trails[trails.length - 1]
  const visible = last.filter((point) => Math.abs(point.y) <= FIELD_RANGE[1])
  const at = visible[Math.round(progress * (visible.length - 1))] ?? last[0]
  const slope = example.f(at.x, at.y)
  const length = ARROW / Math.hypot(1, slope)

  const drop = (start: Point) => {
    const next = [...starts, start].slice(-MAX_TRAILS)
    setStarts(progress === 0 && starts.length === 1 ? [start] : next)
    setProgress(0)
    run(2600, setProgress)
  }

  return (
    <AnimationFrame title="Suelta un punto en el campo de direcciones">
      <Choices
        label="Ecuación"
        options={FIELD_EXAMPLES.map((option) => ({ value: option.id, tex: option.tex }))}
        value={id}
        onChange={(value) => {
          stop()
          setId(value)
          setStarts([STARTS[0]])
          setProgress(0)
        }}
      />
      <Plot x={FIELD_RANGE} y={FIELD_RANGE} ratio={0.7} min={280} max={440} xName="t" yName="y" label="Campo de direcciones. Toca un punto para soltar ahí una solución" onTap={(t, y) => drop({ t, y })}>
        {(scale) => (
          <>
            <path d={pathOf(field, scale)} fill="none" strokeWidth={1.3} className="stroke-muted-foreground/60" />
            {levels &&
              curves.map((curve, i) => <path key={i} d={pathOf(curve, scale)} fill="none" strokeWidth={2} className="stroke-emerald-500" />)}
            {trails.map((trail, i) => (
              <path
                key={i}
                d={pathOf(i === trails.length - 1 ? trail.slice(0, trail.indexOf(at) + 1) : trail, scale)}
                fill="none"
                strokeWidth={i === trails.length - 1 ? 3 : 2}
                className={i === trails.length - 1 ? "stroke-blue-500" : "stroke-blue-500/40"}
              />
            ))}
            <line x1={scale.px(at.x - length)} y1={scale.py(at.y - slope * length)} x2={scale.px(at.x + length)} y2={scale.py(at.y + slope * length)} strokeWidth={3} strokeLinecap="round" className="stroke-orange-500" />
            <circle cx={scale.px(at.x)} cy={scale.py(at.y)} r={6.5} strokeWidth={2} className="fill-orange-500 stroke-background" />
          </>
        )}
      </Plot>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" disabled={running} className="cursor-pointer" onClick={() => drop(progress === 0 ? starts[starts.length - 1] : STARTS[starts.length % STARTS.length])}>
          <Play aria-hidden="true" />
          Soltar un punto
        </Button>
        <Button type="button" size="sm" variant={levels ? "default" : "outline"} aria-pressed={levels} className="cursor-pointer" onClick={() => setLevels(!levels)}>
          Curvas de nivel
        </Button>
        <Readout items={[{ label: `En (${format(at.x)}; ${format(at.y)}) la pendiente es`, value: format(slope), tone: "moving" }]} />
      </div>
      <p className="text-xs text-muted-foreground">Toca cualquier sitio del dibujo para soltar el punto ahí. Sobre cada curva de nivel (verde) todas las flechas tienen la misma pendiente.</p>
    </AnimationFrame>
  )
}
