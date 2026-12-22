"use client"

import { useState } from "react"
import { envelope, forced, oscillation, spring, springRoots } from "@/lib/animations/flows"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, pathOf, Plot, Readout, sample, Slider, TimeControl, useClock } from "./plot"

// Muelle dibujado desde la pared hasta la bola.
const coil = (from: number, to: number, y: number, turns = 11) => {
  const width = (to - from) / (turns + 1)
  return `M${from} ${y}${Array.from({ length: turns }, (_, i) => `L${(from + width * (i + 1)).toFixed(1)} ${y + (i % 2 ? 9 : -9)}`).join("")}L${to.toFixed(1)} ${y}`
}

const SPRING_END = 14
const SPRING_NOTES = [
  { title: "Sin rozamiento: oscila siempre", note: "Las dos raíces están sobre el eje vertical. La parte real es 0, así que nada frena." },
  { title: "Poco rozamiento: oscila cada vez menos", note: "Las raíces siguen fuera del eje horizontal: la altura marca lo deprisa que oscila, y lo que se han ido a la izquierda, lo deprisa que se apaga." },
  { title: "El rozamiento justo: las raíces chocan", note: "Es la frontera. Aquí se vuelve al reposo lo antes posible sin oscilar, y para pasar de un caso al otro hay que cruzar este punto." },
  { title: "Demasiado rozamiento: ni oscila", note: "Las raíces ya son reales, y una se acerca a 0. Esa es la lenta, y manda ella: con más rozamiento se tarda más en llegar al reposo." },
]
export function SpringRoots() {
  const [alpha, setAlpha] = useState(0.4)
  const clock = useClock(SPRING_END, 9, 5)
  const roots = springRoots(alpha, 1)
  const x = spring(alpha, 1)
  const index = alpha === 0 ? 0 : alpha < 2 ? 1 : alpha === 2 ? 2 : 3
  const text = roots[0].im ? `${format(roots[0].re)} ± ${format(roots[0].im)}i` : index === 2 ? "−1,00 (doble)" : `${format(roots[0].re)} y ${format(roots[1].re)}`
  return (
    <AnimationFrame title="Sube el rozamiento y mira las raíces">
      <Plot x={[-1.6, 1.6]} y={[-1, 1]} ratio={0.12} min={64} max={80} label={`Muelle: la bola está en ${format(x(clock.t))}`}>
        {({ width, height, px }) => (
          <>
            <path d={coil(0, px(x(clock.t)), height / 2)} fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-muted-foreground" />
            <line x1={2} x2={2} y1={0} y2={height} strokeWidth={4} className="stroke-foreground" />
            <circle cx={Math.min(px(x(clock.t)), width)} cy={height / 2} r={13} className="fill-orange-500" />
          </>
        )}
      </Plot>
      <div className="grid gap-3 sm:grid-cols-[2fr_3fr]">
        <Plot x={[-3, 1]} y={[-1.5, 1.5]} ratio={0.8} min={200} max={280} xName="Re" yName="Im" label={`Raíces: ${text}`}>
          {(scale) => (
            <>
              <rect x={0} y={0} width={scale.px(0)} height={scale.height} className="fill-emerald-500/10" />
              <circle cx={scale.px(0)} cy={scale.py(0)} r={scale.px(1) - scale.px(0)} fill="none" strokeWidth={1.2} strokeDasharray="4 4" className="stroke-muted-foreground/50" />
              {roots.map(({ re, im }, i) => (
                <circle key={i} cx={scale.px(re)} cy={scale.py(im)} r={7} strokeWidth={2} className="fill-blue-500 stroke-background" />
              ))}
            </>
          )}
        </Plot>
        <Plot x={[0, SPRING_END]} y={[-1.15, 1.15]} ratio={0.53} min={200} max={280} xName="t" yName="x" label="Posición de la bola con el tiempo">
          {(scale) => (
            <>
              <path d={pathOf(sample(x, [0, SPRING_END], 300), scale)} fill="none" strokeWidth={1.5} strokeDasharray="4 4" className="stroke-orange-500/60" />
              <path d={pathOf(sample(x, [0, clock.t], 300), scale)} fill="none" strokeWidth={3} className="stroke-orange-500" />
              <circle cx={scale.px(clock.t)} cy={scale.py(x(clock.t))} r={6} className="fill-orange-500" />
            </>
          )}
        </Plot>
      </div>
      <Slider label={`Rozamiento: α = ${format(alpha)}`} value={alpha} range={[0, 3]} step={0.05} onChange={setAlpha} />
      <TimeControl clock={clock} label={(t) => `t = ${t}`} play="Soltar el muelle" />
      <Readout items={[{ label: "Raíces:", value: text, tone: "exact" }]} />
      <StepNotes index={index} steps={SPRING_NOTES} />
    </AnimationFrame>
  )
}

const FORCE_END = 60
const BREAK = 5
export function ForcedSpring() {
  const [alpha, setAlpha] = useState(0.8)
  const [force, setForce] = useState(0.3)
  const x = forced(alpha, 1, force)
  const hull = envelope(alpha, 1, force)
  const broken = sample((t) => Math.abs(x(t)), [0, FORCE_END], 3000).find(({ y }) => y >= BREAK)?.x ?? null
  const largest = alpha === 1 ? "crece sin parar" : format((2 * force) / Math.abs(1 - alpha * alpha))
  const end = broken ?? FORCE_END
  return (
    <AnimationFrame title="¿Fuerza o frecuencia? Intenta romper el muelle">
      <Plot x={[0, FORCE_END]} y={[-6.5, 6.5]} xName="t" yName="x" label={broken === null ? "El muelle aguanta" : `El muelle se rompe en t = ${format(broken, 0)}`}>
        {(scale) => (
          <>
            {[BREAK, -BREAK].map((y) => (
              <line key={y} x1={0} x2={scale.width} y1={scale.py(y)} y2={scale.py(y)} strokeWidth={2} strokeDasharray="6 5" className="stroke-red-500" />
            ))}
            {[1, -1].map((sign) => (
              <path key={sign} d={pathOf(sample((t) => sign * hull(t), [0, FORCE_END], 400), scale)} fill="none" strokeWidth={1.5} className="stroke-blue-500/60" />
            ))}
            <path d={pathOf(sample(x, [0, end], 900), scale)} fill="none" strokeWidth={2.2} className="stroke-orange-500" />
            {broken !== null && <circle cx={scale.px(broken)} cy={scale.py(Math.sign(x(broken)) * BREAK)} r={8} className="fill-red-500" />}
          </>
        )}
      </Plot>
      <Slider label={`Frecuencia del empujón: α = ${format(alpha)} (la del muelle es ω = 1)`} value={alpha} range={[0.4, 1.6]} step={0.02} onChange={(value) => setAlpha(Math.abs(value - 1) < 0.015 ? 1 : value)} />
      <Slider label={`Fuerza del empujón: F₀ = ${format(force)}`} value={force} range={[0.2, 1]} step={0.05} onChange={setForce} />
      <Readout
        items={[
          { label: "Lo más lejos que llega:", value: largest, tone: "exact" },
          { label: "El muelle", value: broken === null ? "aguanta" : `se rompe en t = ${format(broken, 0)}`, tone: broken === null ? "ok" : "bad" },
        ]}
      />
    </AnimationFrame>
  )
}

const ZEROS_END = 12.5
const MODES = [
  { id: "separacion", text: "Misma ecuación", title: "Los ceros se turnan", note: "Dos soluciones independientes de u″ + (1 + sen² t)·u = 0. Mueve la naranja: entre dos ceros azules siempre hay uno naranja, y al revés. No pueden anularse a la vez ni adelantarse." },
  { id: "comparacion", text: "Más fuerza de vuelta", title: "Con más q, los ceros se juntan", note: "La azul resuelve ũ″ + ũ = 0, y la naranja, u″ + q·u = 0. Si q > 1, entre dos ceros azules hay al menos uno naranja. Una fuerza de vuelta mayor hace volver antes." },
]
const wavy = (t: number) => 1 + Math.sin(t) ** 2
export function SturmZeros() {
  const [id, setId] = useState("separacion")
  const [angle, setAngle] = useState(1.2)
  const [q, setQ] = useState(2.5)
  const index = MODES.findIndex((option) => option.id === id)
  const same = index === 0
  const blue = same ? oscillation(wavy, 1, 0, ZEROS_END) : oscillation(() => 1, 0, 1, ZEROS_END)
  const orange = same ? oscillation(wavy, Math.cos(angle), Math.sin(angle), ZEROS_END) : oscillation(() => q, 1, 0, ZEROS_END)
  const gaps = blue.zeros.slice(1).map((zero, i) => orange.zeros.filter((other) => other > blue.zeros[i] && other < zero).length)
  return (
    <AnimationFrame title="Dónde se anulan las soluciones">
      <Choices label="Qué se compara" options={MODES} value={id} onChange={setId} />
      <Plot x={[0, ZEROS_END]} y={[-1.4, 1.4]} ratio={0.45} xName="t" label={`Ceros naranjas entre cada dos azules: ${gaps.join(", ")}`}>
        {(scale) => (
          <>
            {blue.zeros.slice(1).map((zero, i) => (
              <rect key={zero} x={scale.px(blue.zeros[i])} y={0} width={scale.px(zero) - scale.px(blue.zeros[i])} height={scale.height} className={i % 2 ? "fill-blue-500/5" : "fill-blue-500/12"} />
            ))}
            <path d={pathOf(blue.points, scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
            <path d={pathOf(orange.points, scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
            {blue.zeros.map((zero) => <circle key={zero} cx={scale.px(zero)} cy={scale.py(0)} r={6} strokeWidth={2} className="fill-blue-500 stroke-background" />)}
            {orange.zeros.map((zero) => <circle key={zero} cx={scale.px(zero)} cy={scale.py(0)} r={6} strokeWidth={2} className="fill-orange-500 stroke-background" />)}
          </>
        )}
      </Plot>
      {same ? (
        <Slider label="Mueve la solución naranja" value={angle} range={[0.3, 2.8]} step={0.05} onChange={setAngle} />
      ) : (
        <Slider label={`Fuerza de vuelta de la naranja: q = ${format(q)}`} value={q} range={[1.1, 8]} step={0.1} onChange={setQ} />
      )}
      <Readout items={[{ label: "Ceros naranjas entre cada dos azules:", value: gaps.join(" · "), tone: "moving" }]} />
      <StepNotes index={index} steps={MODES} />
    </AnimationFrame>
  )
}
