"use client"

import { useMemo, useState } from "react"
import { BEST_LINE, CURVE, descend, DOTS, fateOf, FIRST_LINE, height, HILL, learn, miss, slope, STEPS } from "@/lib/animations/learning"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { format, Handle, pathOf, Plot, sample, Slider, TimeControl, useClock } from "./plot"
import { Stats } from "./tec-diode"

const FATES = { bien: 1, corto: 2, salta: 3, valle: 4 } as const
// Bajar sin ver: solo se nota hacia dónde cae el suelo que se pisa.
export function BlindHill() {
  const [start, setStart] = useState(9.4)
  const [rate, setRate] = useState(0.1)
  const path = useMemo(() => descend(start, rate), [start, rate])
  const clock = useClock(STEPS, 8)
  const step = Math.floor(clock.t)
  const x = path[step]
  const over = step === STEPS
  const lean = slope(x)
  return (
    <AnimationFrame title="Baja sin ver el paisaje">
      <Plot x={HILL} y={[-0.4, 6.6]} ratio={0.5} label="Paisaje con dos valles y una bola que baja" axes={false}>
        {(scale) => (
          <>
            <path d={`${pathOf(sample(height, HILL), scale)}L${scale.width} ${scale.height}L0 ${scale.height}Z`} className="fill-blue-500/10" />
            <path d={pathOf(sample(height, HILL), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
            <path d={pathOf(path.slice(0, step + 1).map((at) => ({ x: at, y: height(at) })), scale)} fill="none" strokeWidth={1.5} strokeOpacity={0.7} className="stroke-orange-500" />
            {path.slice(0, step).map((at, i) => <circle key={i} cx={scale.px(at)} cy={scale.py(height(at))} r={3} className="fill-orange-500/60" />)}
            <line x1={scale.px(x - 0.7)} x2={scale.px(x + 0.7)} y1={scale.py(height(x) - 0.7 * lean)} y2={scale.py(height(x) + 0.7 * lean)} strokeWidth={2} className="stroke-foreground/60" />
            {step === 0 ? <Handle scale={scale} x={start} y={height(start)} value={start} range={[0.2, 9.8]} step={0.2} label="Punto de salida" onMove={setStart} /> : <circle cx={scale.px(x)} cy={scale.py(height(x))} r={7.5} strokeWidth={2} className="fill-orange-500 stroke-background" />}
          </>
        )}
      </Plot>
      <Slider label={<>Tamaño del paso: <strong>{format(rate)}</strong></>} value={rate} range={[0.01, 0.6]} step={0.01} onChange={(next) => { setRate(next); clock.set(0) }} />
      <TimeControl clock={clock} play="Bajar" label={() => <>Pasos: <strong>{step}</strong> de {STEPS}</>} />
      <Stats items={[{ label: "Altura, el error", value: format(height(x)), className: "text-orange-700 dark:text-orange-400" }, { label: "Inclinación del suelo", value: format(lean) }]} />
      <StepNotes
        index={over ? FATES[fateOf(path)] : 0}
        steps={[
          { title: "Solo notas la inclinación bajo los pies", note: "Es la raya gris. Cada paso va hacia donde baja, y es más largo cuanto más inclinado está. Arrastra la bola para salir de otro sitio." },
          { title: "✓ Ha llegado al fondo", note: "Al acercarse, el suelo se aplana y los pasos se encogen solos." },
          { title: "Se ha quedado a medias", note: "Con pasos tan cortos no se pasa, pero tampoco llega. Haría falta mucho más tiempo." },
          { title: "✗ Salta de un lado a otro", note: "Los pasos son tan largos que cruza el valle y acaba enfrente. Por muchos que dé, no baja." },
          { title: "Ha llegado a un fondo, pero no al mejor", note: "Aquí el suelo es plano, así que se para. No sabe que hay otro valle más hondo. Sal de otro sitio." },
        ]}
      />
    </AnimationFrame>
  )
}

const LEARN_STEPS = 60
const [FROM, TILT]: [[number, number], [number, number]] = [[-0.5, 6.1], [-1.6, 3.2]]
const inside = (value: number, [low, high]: [number, number]) => Math.min(Math.max(value, low - 5), high + 5)
// Una recta que aprende: a la izquierda, los puntos; a la derecha, el paisaje del error visto desde arriba.
export function LineLearns() {
  const [rate, setRate] = useState(0.04)
  const path = useMemo(() => learn(rate, LEARN_STEPS), [rate])
  const clock = useClock(LEARN_STEPS, 8)
  const step = Math.floor(clock.t)
  const [from, tilt] = path[step]
  const error = miss(path[step])
  const lowest = miss(BEST_LINE)
  const good = error < lowest + 0.02
  const wild = error > miss(FIRST_LINE)
  const dots = path.slice(0, step + 1).map(([a, b]) => ({ x: inside(a, FROM), y: inside(b, TILT) }))
  return (
    <AnimationFrame title="Una recta que aprende">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="min-w-0 space-y-1">
          <Plot x={[-3.4, 3.4]} y={[-1.5, 7]} ratio={0.9} min={200} max={320} axes={false} label="Puntos y la recta que se ajusta a ellos">
            {(scale) => (
              <>
                {DOTS.map(({ x, y }) => <line key={x} x1={scale.px(x)} x2={scale.px(x)} y1={scale.py(y)} y2={scale.py(inside(from + tilt * x, [-1.5, 7]))} strokeWidth={1.5} className="stroke-red-500/60" />)}
                <path d={pathOf(sample((x) => from + tilt * x, [-3.4, 3.4], 40), scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
                {DOTS.map(({ x, y }) => <circle key={x} cx={scale.px(x)} cy={scale.py(y)} r={4.5} strokeWidth={1.5} className="fill-blue-600 stroke-background dark:fill-blue-400" />)}
              </>
            )}
          </Plot>
          <p className="text-center text-xs text-muted-foreground">Los datos y la recta</p>
        </div>
        <div className="min-w-0 space-y-1">
          <Plot x={FROM} y={TILT} ratio={0.9} min={200} max={320} axes={false} label="El error de cada recta posible, visto desde arriba">
            {(scale) => (
              <>
                {[0.25, 1, 2.5, 5, 9, 14].map((level) => (
                  <ellipse key={level} cx={scale.px(BEST_LINE[0])} cy={scale.py(BEST_LINE[1])} rx={scale.px(Math.sqrt(level)) - scale.px(0)} ry={scale.py(0) - scale.py(Math.sqrt(level / CURVE))} strokeWidth={1.2} className="fill-blue-500/5 stroke-blue-500/50" />
                ))}
                <path d={pathOf(dots, scale)} fill="none" strokeWidth={2} strokeOpacity={0.8} className="stroke-orange-500" />
                {dots.map(({ x, y }, i) => <circle key={i} cx={scale.px(x)} cy={scale.py(y)} r={i === step ? 6 : 2.5} className="fill-orange-500" />)}
              </>
            )}
          </Plot>
          <p className="text-center text-xs text-muted-foreground">Todas las rectas: a la derecha, más altas; arriba, más inclinadas</p>
        </div>
      </div>
      <Slider label={<>Tamaño del paso: <strong>{format(rate, 3)}</strong></>} value={rate} range={[0.005, 0.3]} step={0.005} onChange={(next) => { setRate(next); clock.set(0) }} />
      <TimeControl clock={clock} play="Aprender" label={() => <>Pasos: <strong>{step}</strong> de {LEARN_STEPS}</>} />
      <Stats items={[{ label: "Error de esta recta", value: error > 999 ? "enorme" : format(error), className: "text-orange-700 dark:text-orange-400" }, { label: "El menor posible", value: format(lowest), className: "text-blue-700 dark:text-blue-400" }]} />
      <StepNotes
        index={good ? 1 : wild ? 2 : 0}
        steps={[
          { title: "Cada recta es un punto del otro dibujo", note: "Las curvas unen las rectas que se equivocan lo mismo, como en un mapa de montaña. Bajar por él es acercarse a los datos." },
          { title: "✓ Ya no puede mejorar", note: "Nadie le ha dicho cuál era la recta. Solo ha ido dando pasos hacia donde fallaba menos." },
          { title: "✗ Cada vez peor", note: "El paso es tan largo que sale despedida del valle. Bájalo un poco." },
        ]}
      />
    </AnimationFrame>
  )
}
