"use client"

import { useState } from "react"
import { coast, flakeArea, flakeLength, snowflake } from "@/lib/animations/pictures"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { format, pathOf, Plot, Slider } from "./plot"
import { Stats } from "./tec-diode"

const FINE = 5
const FINEST = coast(FINE)
const KM = 300
// La misma costa medida con reglas cada vez más cortas.
export function RulerCoast() {
  const [level, setLevel] = useState(0)
  const line = coast(level)
  const rule = KM / 3 ** level
  return (
    <AnimationFrame title="Mide la costa">
      <Plot x={[-0.03, 1.03]} y={[-0.05, 0.34]} ratio={0.38} min={120} axes={false} label={`Una costa medida con una regla de ${format(rule, 0)} kilómetros`}>
        {(scale) => (
          <>
            <path d={`${pathOf(FINEST, scale)}L${scale.px(1)} ${scale.height}L${scale.px(0)} ${scale.height}Z`} className="fill-emerald-500/20" />
            <path d={pathOf(FINEST, scale)} fill="none" strokeWidth={1} className="stroke-foreground/50" />
            <path d={pathOf(line, scale)} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-orange-500" />
            {level < 3 && line.map((one, i) => <circle key={i} cx={scale.px(one.x)} cy={scale.py(one.y)} r={level < 2 ? 4 : 2.5} className="fill-orange-600 dark:fill-orange-400" />)}
          </>
        )}
      </Plot>
      <Slider label={<>Regla de <strong>{format(rule, rule < 10 ? 1 : 0)} km</strong></>} value={level} range={[0, FINE]} step={1} onChange={setLevel} />
      <Stats items={[{ label: "Veces que cabe la regla", value: 4 ** level }, { label: "La costa mide", value: `${format(4 ** level * rule, 0)} km`, className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={level === 0 ? 0 : level < FINE ? 1 : 2}
        steps={[
          { title: "Con una regla muy larga, 300 km", note: "Pero se ha saltado la península del medio. Prueba con una más corta." },
          { title: "Con una más corta, más larga", note: "La regla entra ahora en bahías que antes se saltaba. Cada vez que mide la tercera parte, la costa sale un tercio más larga." },
          { title: "Y seguiría creciendo", note: "En este dibujo, cada trozo tiene dentro la forma entera, así que siempre quedan recovecos. No hay una medida buena a la que acercarse." },
        ]}
      />
    </AnimationFrame>
  )
}

const LEVELS = 6
// El copo: un borde que crece sin fin alrededor de una superficie que no.
export function Snowflake() {
  const [level, setLevel] = useState(0)
  const flake = snowflake(level)
  return (
    <AnimationFrame title="Un borde infinito en una hoja de papel">
      <div className="mx-auto max-w-sm">
        <Plot x={[-0.64, 0.64]} y={[-0.64, 0.64]} ratio={1} min={0} max={380} axes={false} label={`Copo de Koch tras ${level} vueltas`}>
          {(scale) => (
            <>
              <circle cx={scale.px(0)} cy={scale.py(0)} r={scale.px(0.6) - scale.px(0)} fill="none" strokeDasharray="5 5" strokeWidth={1.5} className="stroke-foreground/40" />
              <path d={`${pathOf(flake, scale)}Z`} strokeWidth={1.5} strokeLinejoin="round" className="fill-blue-500/25 stroke-orange-500" />
            </>
          )}
        </Plot>
      </div>
      <Slider label={<>Vueltas: <strong>{level}</strong></>} value={level} range={[0, LEVELS]} step={1} onChange={setLevel} />
      <Stats items={[{ label: "Borde", value: format(flakeLength(level)), className: "text-orange-700 dark:text-orange-400" }, { label: "Superficie", value: format(flakeArea(level), 3), className: "text-blue-700 dark:text-blue-400" }]} />
      <StepNotes
        index={level < 3 ? 0 : 1}
        steps={[
          { title: "A cada lado, un pico en el medio", note: "Cada lado se cambia por cuatro de un tercio: el borde crece un tercio en cada vuelta. La superficie se compara con la del triángulo del principio." },
          { title: "El borde no para, y la superficie sí", note: "Los picos nuevos son cada vez más pequeños y apenas añaden sitio: nunca pasará de 1,6. Pero son tantos que el borde crece sin límite, siempre dentro del círculo." },
        ]}
      />
    </AnimationFrame>
  )
}
