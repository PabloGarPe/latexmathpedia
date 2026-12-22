"use client"

import { useState } from "react"
import { fourierStep, overshoot, radius, step } from "@/lib/animations/measure"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, pathOf, Plot, Readout, sample, Slider, TimeControl, useClock, type Range } from "./plot"

const TURN = 2 * Math.PI
const percent = (value: number) => `${format(value * 100, 1)} %`

// Círculos encadenados: el radio k gira k veces más deprisa y la altura de la punta es la suma parcial.
export function FourierCircles() {
  const [circles, setCircles] = useState(3)
  const clock = useClock(TURN, 8, 4.4)
  const n = 2 * circles - 1
  const { t } = clock
  return (
    <AnimationFrame title="La punta de los círculos dibuja el escalón">
      <Plot x={[0, 1]} y={[0, 1]} ratio={0.42} min={190} max={300} label={`${circles} círculos encadenados que dibujan la suma parcial ${n} del escalón`}>
        {({ width, height }) => {
          const unit = Math.min(height / 1.9, width / 5.4)
          const y = (value: number) => height / 2 - (value - 0.5) * unit
          const left = 2.7 * unit + 14
          const x = (at: number) => left + (at / TURN) * (width - left - 12)
          const joints = [{ x: 1.35 * unit + 4, y: y(0.5) }]
          for (let k = 1; k <= n; k += 2) {
            const last = joints[joints.length - 1]
            joints.push({ x: last.x + radius(k) * unit * Math.cos(k * t), y: last.y + radius(k) * unit * Math.sin(k * t) })
          }
          const tip = joints[joints.length - 1]
          const trace = Array.from({ length: 401 }, (_, i) => (t * i) / 400).map((at, i) => `${i ? "L" : "M"}${x(at).toFixed(1)} ${y(fourierStep(n, at)).toFixed(1)}`)
          return (
            <>
              <rect width={width} height={height} className="fill-background" />
              {joints.slice(0, -1).map((joint, i) => <circle key={i} cx={joint.x} cy={joint.y} r={radius(2 * i + 1) * unit} fill="none" strokeWidth={1.5} className="stroke-foreground/25" />)}
              <path d={`M${joints.map((joint) => `${joint.x.toFixed(1)} ${joint.y.toFixed(1)}`).join("L")}`} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-foreground/70" />
              <line x1={tip.x} x2={x(t)} y1={tip.y} y2={tip.y} strokeDasharray="4 4" className="stroke-orange-500" />
              <path d={`M${x(0)} ${y(0)}H${x(Math.PI)}M${x(Math.PI)} ${y(1)}H${x(TURN)}`} strokeWidth={2.5} className="stroke-blue-500" />
              <line x1={x(Math.PI)} x2={x(Math.PI)} y1={y(0)} y2={y(1)} strokeDasharray="3 4" className="stroke-blue-500/60" />
              <path d={trace.join("")} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-orange-500" />
              <circle cx={tip.x} cy={tip.y} r={4.5} className="fill-orange-500" />
              <circle cx={x(t)} cy={tip.y} r={4.5} className="fill-orange-500" />
              {[["0", 0], ["π", Math.PI], ["2π", TURN]].map(([text, at]) => <text key={text} x={x(Number(at))} y={y(0) + 34} textAnchor={text === "2π" ? "end" : "middle"} fontSize={12} className="fill-muted-foreground">{text}</text>)}
            </>
          )
        }}
      </Plot>
      <TimeControl clock={clock} label={(at) => `x = ${at}`} />
      <Slider label={`Círculos: ${circles}`} value={circles} range={[1, 8]} step={1} onChange={setCircles} />
      <Readout items={[{ label: "Último círculo:", value: `${n} ${n === 1 ? "vuelta" : "vueltas"}, radio ${format(radius(n))}` }, { label: "Altura de la punta:", value: format(fourierStep(n, t)), tone: "moving" }, { label: "Escalón:", value: String(step(t)), tone: "exact" }]} />
    </AnimationFrame>
  )
}

const VIEWS = [{ id: "fija", text: "Vista fija" }, { id: "lupa", text: "Lupa que sigue al pico" }]
const TERMS = [1, 3, 5, 9, 15, 25, 45, 75, 99]
// El pico de Gibbs: se acerca al salto y no baja.
export function GibbsPeak() {
  const [view, setView] = useState("fija")
  const [level, setLevel] = useState(3)
  const n = TERMS[level]
  const lens = view === "lupa"
  // Con la lupa el ancho es de cinco picos, y el dibujo sale siempre igual.
  const half = lens ? (5 * Math.PI) / (n + 1) : 1.6
  const span: Range = [Math.PI - half, Math.PI + half]
  const peak = Math.PI / (n + 1)
  return (
    <AnimationFrame title="El pico no baja, se arrima">
      <Choices label="Vista" options={VIEWS} value={view} onChange={setView} />
      <Plot x={span} y={[-0.25, 1.25]} ratio={0.42} min={210} max={290} label={`Suma parcial ${n} cerca del salto, que se pasa un ${percent(overshoot(n))}`}>
        {(scale) => (
          <>
            <rect x={0} y={scale.py(1.0895)} width={scale.width} height={scale.py(1) - scale.py(1.0895)} className="fill-red-500/20" />
            <path d={`M0 ${scale.py(0)}H${scale.px(Math.PI)}M${scale.px(Math.PI)} ${scale.py(1)}H${scale.width}`} strokeWidth={2.5} className="stroke-blue-500" />
            <line x1={scale.px(Math.PI)} x2={scale.px(Math.PI)} y1={scale.py(0)} y2={scale.py(1)} strokeDasharray="3 4" className="stroke-blue-500/60" />
            <path d={pathOf(sample((x) => fourierStep(n, x), span, 900), scale)} fill="none" strokeWidth={2} className="stroke-orange-500" />
            <circle cx={scale.px(Math.PI)} cy={scale.py(0.5)} r={5} className="fill-orange-500" />
            <text x={scale.px(Math.PI) + 12} y={scale.py(0.5) + 5} fontSize={13} className="fill-muted-foreground">pasa por ½</text>
          </>
        )}
      </Plot>
      <Slider label={`Términos: hasta k = ${n}`} value={level} range={[0, TERMS.length - 1]} step={1} onChange={setLevel} />
      <Readout items={[{ label: "Se pasa:", value: `${percent(overshoot(n))} del salto`, tone: "bad" }, { label: "Distancia del pico al salto:", value: format(peak, 3), tone: "moving" }]} />
    </AnimationFrame>
  )
}

const SUMS = [{ id: "media", text: "Media de todas" }, { id: "ultima", text: "Solo la última suma" }]
const WHOLE: Range = [0, TURN]
// Fejér: la media de S₀, S₁, …, Sₙ no se pasa nunca.
export function FejerAverage() {
  const [kind, setKind] = useState("media")
  const [m, setM] = useState(5)
  const n = 2 * m - 1
  const mean = kind === "media"
  const over = overshoot(n, mean)
  return (
    <AnimationFrame title="Haz la media de las sumas">
      <Choices label="Qué se dibuja" options={SUMS} value={kind} onChange={setKind} />
      <Plot x={WHOLE} y={[-0.22, 1.22]} ratio={0.42} min={210} max={290} label={`${mean ? "Media de las sumas" : "Suma parcial"} hasta ${n}; se pasa un ${percent(over)}`}>
        {(scale) => (
          <>
            {mean && Array.from({ length: m }, (_, i) => <path key={i} d={pathOf(sample((x) => fourierStep(2 * i + 1, x), WHOLE, 260), scale)} fill="none" className="stroke-foreground/15" />)}
            <path d={`M0 ${scale.py(0)}H${scale.px(Math.PI)}M${scale.px(Math.PI)} ${scale.py(1)}H${scale.width}`} strokeWidth={2.5} className="stroke-blue-500" />
            <path d={pathOf(sample((x) => fourierStep(n, x, mean), WHOLE, 700), scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
          </>
        )}
      </Plot>
      <Slider label={`Sumas hasta n = ${n}`} value={m} range={[1, 20]} step={1} onChange={setM} />
      <Readout items={[{ label: "Se pasa:", value: percent(over), tone: over > 0 ? "bad" : "ok" }]} />
      <StepNotes
        index={mean ? 0 : 1}
        steps={[
          { title: "La media se queda entre 0 y 1", note: "Las sumas (en gris) se pasan en sitios distintos, y al promediar los picos se compensan. A cambio, la subida es más lenta." },
          { title: "La última suma se pasa", note: "Sube más deprisa y se pega antes al escalón, pero siempre con el pico junto al salto." },
        ]}
      />
    </AnimationFrame>
  )
}
