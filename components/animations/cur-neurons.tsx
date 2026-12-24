"use client"

import { useState } from "react"
import { allSay, fence, GROUPS, mistakes, ramp, ramps, region, says, SIZE, SPAN, sumOf, target, worstGap, type Dot, type GroupId, type Line } from "@/lib/animations/neurons"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, pathOf, Plot, sample, Slider, type Scale } from "./plot"
import { Stats } from "./tec-diode"

const WIDE = SIZE + 1
const PLOT = { x: [-SIZE, SIZE], y: [-SIZE, SIZE], ratio: 1, min: 0, max: 400, axes: false } as { x: [number, number]; y: [number, number]; ratio: number; min: number; max: number; axes: boolean }
function Dots({ scale, dots, answer }: { scale: Scale; dots: Dot[]; answer: (dot: Dot) => boolean }) {
  return dots.map((dot, i) => {
    const [x, y, wrong] = [scale.px(dot.x), scale.py(dot.y), answer(dot) !== dot.warm]
    return (
      <g key={i}>
        {wrong && <circle cx={x} cy={y} r={10} fill="none" strokeWidth={2} className="stroke-red-600 dark:stroke-red-400" />}
        {dot.warm ? <circle cx={x} cy={y} r={5} className="fill-orange-600 dark:fill-orange-400" /> : <rect x={x - 4.5} y={y - 4.5} width={9} height={9} className="fill-blue-600 dark:fill-blue-400" />}
      </g>
    )
  })
}
const stroke = (line: Line) => {
  const [cos, sin] = [Math.cos(line.angle), Math.sin(line.angle)]
  return [-9, 9].map((t) => ({ x: line.shift * cos - t * sin, y: line.shift * sin + t * cos }))
}
const START = { degrees: 100, shift: 0.5 }
// Una neurona: un lado de la raya es naranja y el otro, azul.
export function OneNeuron() {
  const [id, setId] = useState<GroupId>("dos")
  const [{ degrees, shift }, setLine] = useState(START)
  const line = { angle: (degrees * Math.PI) / 180, shift }
  const answer = (dot: Dot) => says(line, dot)
  const wrong = mistakes(GROUPS[id], answer)
  return (
    <AnimationFrame title="Una neurona es una raya">
      <Choices label="Puntos" options={[{ id: "dos", text: "Dos grupos" }, { id: "cruz", text: "En cruz" }, { id: "mancha", text: "Una mancha" }]} value={id} onChange={setId} />
      <div className="mx-auto max-w-md">
        <Plot {...PLOT} label={`Puntos de dos colores y una raya. Se equivoca en ${wrong}.`}>
          {(scale) => (
            <>
              <path d={`${pathOf(region([line], WIDE), scale)}Z`} className="fill-orange-500/15" />
              <path d={pathOf(stroke(line), scale)} fill="none" strokeWidth={3} className="stroke-foreground" />
              <Dots scale={scale} dots={GROUPS[id]} answer={answer} />
            </>
          )}
        </Plot>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label={<>Girar: <strong>{degrees}°</strong></>} value={degrees} range={[0, 360]} step={5} onChange={(degrees) => setLine({ degrees, shift })} />
        <Slider label={<>Desplazar: <strong>{format(shift, 1)}</strong></>} value={shift} range={[-3, 3]} step={0.1} onChange={(shift) => setLine({ degrees, shift })} />
      </div>
      <Stats items={[{ label: "Se equivoca en", value: `${wrong} de ${GROUPS[id].length}`, className: wrong ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400" }]} />
      <StepNotes
        index={wrong === 0 ? 1 : id === "dos" ? 0 : 2}
        steps={[
          { title: "Mueve la raya hasta que no falle ninguno", note: "La neurona contesta «naranja» en el lado sombreado y «azul» en el otro. Los fallos van rodeados en rojo." },
          { title: "✓ Separados", note: "Girar y desplazar son los números que se ajustan. Aprender es encontrarlos." },
          { title: "Aquí no hay raya que valga", note: "Prueba lo que quieras: con una sola siempre quedan bastantes en el lado malo. Hace falta más de una." },
        ]}
      />
    </AnimationFrame>
  )
}

// Varias rayas alrededor de una mancha: naranja solo donde lo dicen todas.
export function ManyNeurons() {
  const [count, setCount] = useState(1)
  const lines = fence(count)
  const answer = (dot: Dot) => allSay(lines, dot)
  const wrong = mistakes(GROUPS.mancha, answer)
  return (
    <AnimationFrame title="Varias rayas hacen una forma">
      <div className="mx-auto max-w-md">
        <Plot {...PLOT} label={`Una mancha rodeada por ${count} rayas. Se equivoca en ${wrong}.`}>
          {(scale) => (
            <>
              <path d={`${pathOf(region(lines, WIDE), scale)}Z`} className="fill-orange-500/20" />
              {lines.map((line, i) => <path key={i} d={pathOf(stroke(line), scale)} fill="none" strokeWidth={1.5} className="stroke-foreground/45" />)}
              <Dots scale={scale} dots={GROUPS.mancha} answer={answer} />
            </>
          )}
        </Plot>
      </div>
      <Slider label={<>Neuronas: <strong>{count}</strong></>} value={count} range={[1, 10]} step={1} onChange={setCount} />
      <Stats items={[{ label: "Se equivocan en", value: `${wrong} de ${GROUPS.mancha.length}`, className: wrong ? "text-red-700 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400" }]} />
      <StepNotes
        index={wrong ? 0 : 1}
        steps={[
          { title: "Cada una vota y otra cuenta los votos", note: "La última neurona solo dice «naranja» si lo dicen todas. Añade más." },
          { title: "✓ Rodeada", note: "Cuantas más rayas, más redondo queda. Aquí las he puesto yo a mano; en una red se colocan solas, bajando el error poco a poco." },
        ]}
      />
    </AnimationFrame>
  )
}

const WINDOW: [number, number] = [0, SPAN]
// Una curva cualquiera hecha sumando rampas.
export function CurveFromRamps() {
  const [count, setCount] = useState(3)
  const [parts, setParts] = useState(false)
  const list = ramps(count)
  const corners = [0, ...list.slice(1).map(({ from }) => from), SPAN].map((x) => ({ x, y: sumOf(list, x) }))
  return (
    <AnimationFrame title="Una curva hecha de rampas">
      <Choices label="Qué se ve" options={[{ value: 0, text: "La suma" }, { value: 1, text: "Cada neurona" }]} value={Number(parts)} onChange={(next) => setParts(next === 1)} />
      <Plot x={WINDOW} y={[-0.8, 6.4]} ratio={0.55} axes={false} label={`Una curva y su copia con ${count} rampas`}>
        {(scale) => (
          <>
            {parts && list.map((one, i) => <path key={i} d={pathOf([{ x: 0, y: target(0) }, { x: one.from, y: target(0) }, { x: SPAN, y: target(0) + ramp(one, SPAN) }], scale)} fill="none" strokeWidth={1.5} className="stroke-foreground/45" />)}
            <path d={pathOf(sample(target, WINDOW), scale)} fill="none" strokeWidth={5} strokeOpacity={0.45} className="stroke-blue-600 dark:stroke-blue-400" />
            <path d={pathOf(corners, scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
            {corners.map(({ x, y }, i) => <circle key={i} cx={scale.px(x)} cy={scale.py(y)} r={4} className="fill-orange-500" />)}
          </>
        )}
      </Plot>
      <Slider label={<>Neuronas: <strong>{count}</strong></>} value={count} range={[1, 20]} step={1} onChange={setCount} />
      <Stats items={[{ label: "Lo más que se separan", value: format(worstGap(list)), className: cn("text-orange-700 dark:text-orange-400") }]} />
      <StepNotes
        index={count < 9 ? 0 : 1}
        steps={[
          { title: "Cada neurona aporta un quiebro", note: "Hasta su punto no hace nada, y desde ahí sube o baja en línea recta. Al sumarlas, la línea se dobla en cada punto." },
          { title: "✓ Con bastantes quiebros, cualquier curva", note: "Está demostrado que vale para cualquier curva seguida, con tanta precisión como quieras. Lo que no dice es cuántas hacen falta ni cómo encontrarlas." },
        ]}
      />
    </AnimationFrame>
  )
}
