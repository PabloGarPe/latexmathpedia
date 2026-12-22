"use client"

import { useMemo, useState } from "react"
import { Stepper } from "@/components/tools/stepper"
import { cobweb, correctDigits, cubic, CUBIC_ROOT, CYCLE, FIXED_POINTS, newtonPath, race, raceStep, wave, type RaceMethod } from "@/lib/animations/numeric"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, Handle, pathOf, Plot, Readout, sample, Slider, type Range } from "./plot"

const RACERS = [
  { id: "biseccion", text: "Bisección" },
  { id: "secante", text: "Secante" },
  { id: "newton", text: "Newton" },
] as const
type Racer = (typeof RACERS)[number]["id"]
const RACE_STEPS = 5
const ROOT_TEXT = format(CUBIC_ROOT, 10)
const matching = (text: string) => { let i = 0; while (i < text.length && text[i] === ROOT_TEXT[i]) i++; return i }
const RACE_NOTES: Record<Racer, { title: string; note: string }> = {
  biseccion: { title: "Partir por la mitad", note: "Solo mira el signo: se queda con la mitad donde la función cambia. No falla nunca, pero no aprovecha nada más." },
  secante: { title: "Una recta por los dos últimos puntos", note: "Cambia la curva por la recta que pasa por ellos y mira dónde corta el eje. Al hacer zoom, curva y recta se confunden." },
  newton: { title: "La recta tangente", note: "Cambia la curva por la tangente. Cuanto más cerca, más se parecen, y por eso acelera al final." },
}

// Los tres métodos sobre x³ − 2x − 5, con la ventana ajustada a cada paso.
export function RootRace() {
  const [method, setMethod] = useState<Racer>("newton")
  const [index, setIndex] = useState(0)
  const { from, to } = raceStep(method, index + 1)
  const inside = [...from, to, CUBIC_ROOT]
  const [low, high] = [Math.min(...inside), Math.max(...inside)]
  const pad = (high - low) * 0.15
  const x: Range = [low - pad, high + pad]
  const [bottom, top] = [Math.min(cubic(x[0]), 0), Math.max(cubic(x[1]), 0)]
  const y: Range = [bottom - (top - bottom) * 0.12, top + (top - bottom) * 0.05]
  const decimals = Math.min(Math.max(Math.ceil(1 - Math.log10(x[1] - x[0])), 1), 10)
  const slope = method === "newton" ? 3 * from[0] ** 2 - 2 : (cubic(from[1] ?? 0) - cubic(from[0])) / ((from[1] ?? 1) - from[0])
  const line = (value: number) => cubic(from[0]) + slope * (value - from[0])
  return (
    <AnimationFrame title="¿Dónde vale cero x³ − 2x − 5?">
      <Choices label="Método que se dibuja" options={[...RACERS]} value={method} onChange={setMethod} />
      <Plot x={x} y={y} ratio={0.42} min={200} max={300} label={`Paso ${index + 1}: el método da ${format(to, 6)}`}>
        {(scale) => (
          <>
            {method === "biseccion" && <rect x={scale.px(from[0])} width={scale.px(from[1]) - scale.px(from[0])} y={0} height={scale.height} className="fill-orange-500/15" />}
            <path d={pathOf(sample(cubic, x, 80), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
            {method !== "biseccion" && <path d={pathOf(sample(line, x, 1), scale)} fill="none" strokeWidth={2} className="stroke-orange-500" />}
            {from.map((value) => <circle key={value} cx={scale.px(value)} cy={scale.py(cubic(value))} r={5} className="fill-orange-500" />)}
            <path d={`M${scale.px(to)} ${scale.py(0) - 9}V${scale.py(0) + 9}`} strokeWidth={3.5} className="stroke-orange-600" />
            <circle cx={scale.px(CUBIC_ROOT)} cy={scale.py(0)} r={4} className="fill-blue-600" />
            <text x={6} y={scale.height - 6} fontSize={12} className="fill-muted-foreground tabular-nums">{format(x[0], decimals)}</text>
            <text x={scale.width - 6} y={scale.height - 6} textAnchor="end" fontSize={12} className="fill-muted-foreground tabular-nums">{format(x[1], decimals)}</text>
          </>
        )}
      </Plot>
      <div className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-sm">
        {RACERS.map(({ id, text }) => {
          const value = format(race(id, RACE_STEPS)[index], 10)
          const good = matching(value)
          return (
            <div key={id} className={`col-span-2 grid grid-cols-subgrid ${id === method ? "font-semibold" : ""}`}>
              <span>{text}</span>
              <span className="font-mono tabular-nums">
                <span className="text-emerald-700 dark:text-emerald-400">{value.slice(0, good)}</span>
                <span className="text-muted-foreground">{value.slice(good)}</span>
              </span>
            </div>
          )
        })}
      </div>
      <Stepper count={RACE_STEPS} index={index} onChange={setIndex} intervalMs={1500} firstNumber={1} />
      <StepNotes index={RACERS.findIndex(({ id }) => id === method)} steps={RACERS.map(({ id }) => RACE_NOTES[id])} />
    </AnimationFrame>
  )
}

const STARTS = [
  { value: 1.4, text: "Va directo" },
  { value: CYCLE, text: "Da vueltas" },
  { value: 0.58, text: "Sale disparado" },
  { value: 0.5, text: "Se va a otro" },
]
const BASIN: Record<string, { fill: string; dot: string }> = {
  "-1": { fill: "fill-violet-500", dot: "bg-violet-500" },
  "0": { fill: "fill-emerald-500", dot: "bg-emerald-500" },
  "1": { fill: "fill-sky-500", dot: "bg-sky-500" },
}
const VIEW: Range = [-1.7, 1.7]
const CELLS = 340
// A qué cero llega cada punto de salida, en tramos seguidos del mismo color.
function basins() {
  const pieces: { from: number; to: number; root: number }[] = []
  for (let i = 0; i < CELLS; i++) {
    const at = (k: number) => VIEW[0] + ((VIEW[1] - VIEW[0]) * k) / CELLS
    const { end } = newtonPath(at(i + 0.5))
    const root = end.kind === "raiz" ? end.root : 0
    const last = pieces.at(-1)
    if (last?.root === root) last.to = at(i + 1)
    else pieces.push({ from: at(i), to: at(i + 1), root })
  }
  return pieces
}

// Newton con el punto de salida en la mano.
export function NewtonDrag() {
  const [start, setStart] = useState(1.4)
  const strips = useMemo(basins, [])
  const { points, end } = useMemo(() => newtonPath(start), [start])
  const closest = nearestRoot(start)
  const state = end.kind === "bucle" ? 3 : end.kind === "horizontal" || Math.max(...points.map(Math.abs)) > 3 ? 2 : end.root !== closest ? 1 : 0
  return (
    <AnimationFrame title="Newton, según desde dónde salgas">
      <Choices label="Puntos de salida" options={STARTS} value={start} onChange={setStart} />
      <Plot x={VIEW} y={[-1.5, 1.5]} ratio={0.5} min={240} max={360} label={`Newton para x³ − x saliendo de ${format(start)}`}>
        {(scale) => (
          <>
            {strips.map(({ from, to, root }) => <rect key={from} x={scale.px(from)} width={scale.px(to) - scale.px(from) + 0.3} y={scale.height - 14} height={14} className={BASIN[root].fill} />)}
            <path d={pathOf(sample(wave, VIEW, 120), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
            {points.slice(0, -1).slice(0, 8).map((value, i) => (
              <g key={i} opacity={Math.max(1 - i * 0.12, 0.2)}>
                <path d={pathOf([{ x: value, y: 0 }, { x: value, y: wave(value) }], scale)} fill="none" strokeDasharray="3 3" className="stroke-muted-foreground" />
                <path d={pathOf([{ x: value, y: wave(value) }, { x: points[i + 1], y: 0 }], scale)} fill="none" strokeWidth={2} className="stroke-orange-500" />
              </g>
            ))}
            {[-1, 0, 1].map((root) => <circle key={root} cx={scale.px(root)} cy={scale.py(0)} r={5} className={BASIN[root].fill} />)}
            <Handle scale={scale} x={start} y={0} value={start} range={[-1.6, 1.6]} step={0.01} label="Punto de salida" onMove={(value) => setStart(Math.round(value * 100) / 100)} />
          </>
        )}
      </Plot>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        Franja: a qué cero se llega
        {[-1, 0, 1].map((root) => (
          <span key={root} className="flex items-center gap-1.5"><span className={`size-3 rounded-sm ${BASIN[root].dot}`} />{format(root, 0)}</span>
        ))}
      </div>
      <Readout
        items={[
          { label: "Sale de", value: format(start, 2), tone: "moving" },
          { label: "Primer salto a", value: format(points[1] ?? NaN, 2).replace("NaN", "—") },
          { label: "Llega a", value: end.kind === "raiz" ? `${format(end.root, 0)}, en ${end.steps} ${end.steps === 1 ? "paso" : "pasos"}` : "ninguno", tone: end.kind === "raiz" ? "ok" : "bad" },
        ]}
      />
      <StepNotes
        index={state}
        steps={[
          { title: "La tangente apunta bien", note: "Cada tangente corta el eje más cerca del cero. Arrastra el punto naranja y busca dónde deja de pasar." },
          { title: "Acaba en un cero que no era", note: "La tangente salta por encima del más cercano. Newton encuentra un cero, no el que tú tenías al lado." },
          { title: "Tangente casi horizontal", note: "Corta el eje muy lejos, fuera del dibujo. Aquí acaba volviendo, pero pierde muchos pasos; con otra función podría no volver." },
          { title: "De un lado al otro, sin fin", note: "Las dos tangentes se mandan una a otra. Sales de 1/√5, caes en −1/√5, y vuelta a empezar." },
        ]}
      />
    </AnimationFrame>
  )
}
const nearestRoot = (x: number) => Math.min(Math.max(Math.round(x), -1), 1)

const MOST_TURNS = 12
// Punto fijo: se va de la curva a la bisectriz, y la pendiente decide si se entra o se sale.
export function Cobweb() {
  const [id, setId] = useState("coseno")
  const { g, slope, root, start: first, x: view } = FIXED_POINTS.find((option) => option.id === id)!
  const [start, setStart] = useState(first)
  const [steps, setSteps] = useState(5)
  const { points, x } = cobweb(g, start, steps)
  // Un margen a la izquierda y abajo, para que el punto de salida no quede cortado en el eje.
  const window: Range = [view[0] - view[1] * 0.07, view[1]]
  const goesIn = Math.abs(slope(root)) < 1
  const pick = (next: string) => {
    setId(next)
    setStart(FIXED_POINTS.find((option) => option.id === next)!.start)
  }
  return (
    <AnimationFrame title="La telaraña del punto fijo">
      <Choices label="Función Φ" options={FIXED_POINTS.map(({ id: value, tex }) => ({ value, tex }))} value={id} onChange={pick} />
      <div className="mx-auto w-full max-w-md">
        <Plot x={window} y={window} ratio={0.85} min={240} max={380} label={`Iteración de punto fijo desde ${format(start)}, ${steps} pasos`}>
          {(scale) => (
            <>
              <path d={pathOf(sample((value) => value, window, 1), scale)} fill="none" strokeWidth={1.5} strokeDasharray="5 4" className="stroke-muted-foreground" />
              <path d={pathOf(sample(g, view), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
              <path d={pathOf(points, scale)} fill="none" strokeWidth={2} className={goesIn ? "stroke-orange-500" : "stroke-red-500"} />
              <circle cx={scale.px(root)} cy={scale.py(root)} r={5} className="fill-blue-600" />
              <Handle scale={scale} x={start} y={0} value={start} range={view} step={0.05} label="Punto de salida" onMove={setStart} />
            </>
          )}
        </Plot>
      </div>
      <Slider label={`Pasos: ${steps}`} value={steps} range={[0, MOST_TURNS]} step={1} onChange={setSteps} />
      <Readout
        items={[
          { label: "Punto fijo", value: format(root, 4), tone: "exact" },
          { label: "Vas por", value: Math.abs(x) < 50 ? format(x, 4) : "muy lejos", tone: "moving" },
          { label: "Pendiente allí", value: format(slope(root)), tone: goesIn ? "ok" : "bad" },
        ]}
      />
      <StepNotes
        index={FIXED_POINTS.findIndex((option) => option.id === id)}
        steps={[
          { title: "Entra dando vueltas", note: "Pendiente −0,67: en cada paso la distancia se queda en unos dos tercios, y cambia de lado por el signo." },
          { title: "Entra en escalera, y rápido", note: "Pendiente 0,15: cada paso deja la distancia en menos de la sexta parte." },
          { title: "Sale despedido", note: "Pendiente 6,58: aunque salgas pegado al punto fijo, cada paso te aleja más de seis veces." },
        ]}
      />
    </AnimationFrame>
  )
}

const LANES: { id: RaceMethod; name: string; stroke: string; bg: string }[] = [
  { id: "biseccion", name: "Bisección", stroke: "stroke-zinc-500", bg: "bg-zinc-500" },
  { id: "fijo", name: "Punto fijo", stroke: "stroke-violet-500", bg: "bg-violet-500" },
  { id: "secante", name: "Secante", stroke: "stroke-orange-500", bg: "bg-orange-500" },
  { id: "newton", name: "Newton", stroke: "stroke-sky-500", bg: "bg-sky-500" },
]
const LONG = 10
const COUNTS = LANES.map((lane) => ({ ...lane, digits: race(lane.id, LONG).map((value) => correctDigits(value)) }))
// Cifras correctas en cada paso: una recta es orden 1 y una curva que se dispara, orden 2.
export function CorrectDigits() {
  const [step, setStep] = useState(4)
  return (
    <AnimationFrame title="Cuántas cifras llevas bien">
      <Plot x={[0.4, LONG + 0.4]} y={[0, 16.5]} ratio={0.45} min={220} max={320} label="Cifras correctas en cada paso con los cuatro métodos">
        {(scale) => (
          <>
            {[5, 10, 15].map((value) => (
              <g key={value}>
                <line x1={0} x2={scale.width} y1={scale.py(value)} y2={scale.py(value)} className="stroke-border" />
                <text x={6} y={scale.py(value) - 4} fontSize={12} className="fill-muted-foreground">{value} cifras</text>
              </g>
            ))}
            <line x1={scale.px(step)} x2={scale.px(step)} y1={0} y2={scale.height} strokeDasharray="4 3" className="stroke-foreground/50" />
            {COUNTS.map(({ id, stroke, digits }) => (
              <g key={id}>
                <path d={pathOf(digits.map((y, i) => ({ x: i + 1, y })), scale)} fill="none" strokeWidth={2.5} className={stroke} />
                <circle cx={scale.px(step)} cy={scale.py(digits[step - 1])} r={5} strokeWidth={2.5} className={`${stroke} fill-background`} />
              </g>
            ))}
          </>
        )}
      </Plot>
      <Slider label={`Paso ${step}`} value={step} range={[1, LONG]} step={1} onChange={setStep} />
      <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
        {COUNTS.map(({ id, name, bg, digits }) => (
          <span key={id} className="flex items-center gap-1.5">
            <span className={`size-3 rounded-sm ${bg}`} />
            {name} <strong className="tabular-nums">{format(digits[step - 1], 1)}</strong>
          </span>
        ))}
      </div>
      <StepNotes
        index={step <= 2 ? 0 : step <= 5 ? 1 : 2}
        steps={[
          { title: "Al principio, casi iguales", note: "Lejos del cero la recta tangente aún no se parece a la curva, y Newton no tiene ventaja." },
          { title: "Newton dobla", note: "De 1,5 cifras a 3, a casi 7, a casi 14. La secante también acelera, un poco menos." },
          { title: "Los otros siguen a su paso", note: "Punto fijo gana algo menos de una cifra por paso. La bisección va a trompicones: de media, una cada tres pasos y pico." },
        ]}
      />
    </AnimationFrame>
  )
}
