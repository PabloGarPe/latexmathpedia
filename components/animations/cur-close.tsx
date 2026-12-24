"use client"

import { useState } from "react"
import { bend, CENTER, type CurveKey, CURVES, deform, field, jacobian, look, straightField } from "@/lib/animations/same-idea"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Arrow, Choices, pathOf, Plot, Slider, type Scale } from "./plot"
import { Stats } from "./tec-diode"

const times = (zoom: number) => `×${Math.round(10 ** zoom)}`
const Zoom = ({ value, onChange, most }: { value: number; onChange: (value: number) => void; most: number }) => <Slider label={<>Aumentos: <strong>{times(value)}</strong></>} value={value} range={[0, most]} step={0.05} onChange={onChange} />

// Tres curvas bajo la lupa.
export function ZoomCurve() {
  const [key, setKey] = useState<CurveKey>("suave")
  const [zoom, setZoom] = useState(0)
  const points = look(key, 1 / 10 ** zoom)
  const heights = points.map(({ y }) => y)
  const [low, high] = [Math.min(...heights), Math.max(...heights)]
  const crooked = bend(points)
  const straight = crooked < 0.03
  return (
    <AnimationFrame title="Acerca la lupa a la curva">
      <Choices label="Curva" options={Object.entries(CURVES).map(([id, { text }]) => ({ id, text }))} value={key} onChange={(next) => { setKey(next as CurveKey); setZoom(0) }} />
      <Plot x={[-1, 1]} y={[-0.08, 1.08]} ratio={0.5} min={200} max={300} axes={false} label={`${CURVES[key].text}, a ${Math.round(10 ** zoom)} aumentos`}>
        {(scale) => {
          const seen = points.map(({ x, y }) => ({ x, y: (y - low) / (high - low) }))
          return (
            <>
              <path d={pathOf([seen[0], seen[seen.length - 1]], scale)} strokeWidth={2} strokeDasharray="6 5" className="stroke-orange-500" />
              <path d={pathOf(seen, scale)} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-blue-600 dark:stroke-blue-400" />
              <circle cx={scale.px(0)} cy={scale.py(seen[(seen.length - 1) / 2].y)} r={5} className="fill-foreground" />
            </>
          )
        }}
      </Plot>
      <Zoom value={zoom} onChange={setZoom} most={3} />
      <Stats items={[{ label: "Se separa de la recta", value: `${(100 * crooked).toFixed(1).replace(".", ",")} %`, className: straight ? "text-emerald-700 dark:text-emerald-400" : "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={key === "suave" ? (straight ? 1 : 0) : key === "pico" ? 2 : 3}
        steps={[
          { title: "¿Qué pasa si te acercas al punto?", note: "En naranja, la recta que une los bordes de lo que se ve. El dibujo se estira de alto para que quepa siempre." },
          { title: "✓ Ya no se distinguen", note: "Desde aquí, trabajar con la curva o con la recta es casi lo mismo, y con la recta sabemos hacerlo todo." },
          { title: "✗ Un pico no se endereza nunca", note: "Por mucho que te acerques, ves la misma V. No hay una recta que se le parezca en el punto." },
          { title: "✗ Siempre aparecen arrugas nuevas", note: "Está hecha sumando ondas cada vez más finas. No tiene ni un salto, y aun así no se parece a una recta en ningún sitio." },
        ]}
      />
    </AnimationFrame>
  )
}

const LINES = [-4, -3, -2, -1, 0, 1, 2, 3, 4]
const FINE = Array.from({ length: 33 }, (_, i) => -4 + i / 4)
// Una cuadrícula deformada: de cerca, paralelogramos iguales.
export function ZoomGrid() {
  const [zoom, setZoom] = useState(0)
  const cell = 0.28 / 10 ** zoom
  const middle = deform(CENTER)
  const j = jacobian(CENTER)
  const bent = (a: number, b: number) => { const p = deform({ x: CENTER.x + a * cell, y: CENTER.y + b * cell }); return { x: (p.x - middle.x) / cell, y: (p.y - middle.y) / cell } }
  const flat = (a: number, b: number) => ({ x: j[0][0] * a + j[0][1] * b, y: j[1][0] * a + j[1][1] * b })
  const grid = (at: typeof bent, scale: Scale) => LINES.map((c) => pathOf(FINE.map((t) => at(c, t)), scale) + pathOf(FINE.map((t) => at(t, c)), scale)).join("")
  const off = Math.max(...[-3, 3].flatMap((a) => [-3, 3].map((b) => Math.hypot(bent(a, b).x - flat(a, b).x, bent(a, b).y - flat(a, b).y)))) / 3
  return (
    <AnimationFrame title="Una hoja cuadriculada que alguien ha estirado">
      <Plot x={[-3.6, 3.6]} y={[-2.4, 2.4]} ratio={0.66} min={220} max={360} axes={false} label={`Una cuadrícula deformada a ${Math.round(10 ** zoom)} aumentos y la recta que se le parece`}>
        {(scale) => (
          <>
            <path d={grid(flat, scale)} fill="none" strokeWidth={1.5} strokeDasharray="5 5" className="stroke-orange-500" />
            <path d={grid(bent, scale)} fill="none" strokeWidth={2} className="stroke-blue-600 dark:stroke-blue-400" />
            <circle cx={scale.px(0)} cy={scale.py(0)} r={5} className="fill-foreground" />
          </>
        )}
      </Plot>
      <Zoom value={zoom} onChange={setZoom} most={2} />
      <StepNotes
        index={off < 0.06 ? 1 : 0}
        steps={[
          { title: "Los cuadraditos se han torcido, cada uno a su manera", note: "En naranja, la cuadrícula torcida más simple que se le parece en el punto: todos sus cuadros son iguales." },
          { title: "✓ De cerca, todos se tuercen igual", note: "Cuatro números bastan para decir cómo: cuánto se estira y se inclina cada lado. Esa tablita es la jacobiana." },
        ]}
      />
    </AnimationFrame>
  )
}

const SPOTS = [-3, -2, -1, 0, 1, 2, 3].flatMap((a) => [-2, -1, 0, 1, 2].map((b) => ({ a, b })))
// El campo de un péndulo cerca de su reposo y el campo recto que lo imita.
export function ZoomArrows() {
  const [zoom, setZoom] = useState(0)
  const unit = 0.95 / 10 ** zoom
  const dart = (g: typeof field, a: number, b: number): [number, number] => { const v = g({ x: a * unit, y: b * unit }); return [a + (0.3 * v.x) / unit, b + (0.3 * v.y) / unit] }
  const off = Math.max(...SPOTS.map(({ a, b }) => { const [p, q] = [dart(field, a, b), dart(straightField, a, b)]; return Math.hypot(p[0] - q[0], p[1] - q[1]) }))
  return (
    <AnimationFrame title="Hacia dónde va un péndulo">
      <Plot x={[-3.9, 3.9]} y={[-2.9, 2.9]} ratio={0.62} min={230} max={340} axes={false} label={`Flechas de un péndulo cerca del reposo, a ${Math.round(10 ** zoom)} aumentos`}>
        {(scale) => (
          <>
            {SPOTS.map(({ a, b }) => <Arrow key={`r${a},${b}`} scale={scale} from={[a, b]} to={dart(straightField, a, b)} width={4.5} className="stroke-orange-500/45" />)}
            {SPOTS.map(({ a, b }) => <Arrow key={`${a},${b}`} scale={scale} from={[a, b]} to={dart(field, a, b)} width={2} className="stroke-blue-600 dark:stroke-blue-400" />)}
            <circle cx={scale.px(0)} cy={scale.py(0)} r={5} className="fill-foreground" />
          </>
        )}
      </Plot>
      <Zoom value={zoom} onChange={setZoom} most={1.5} />
      <StepNotes
        index={off < 0.05 ? 1 : 0}
        steps={[
          { title: "Lejos del reposo, cada flecha va por su lado", note: "De izquierda a derecha, cuánto está girado; de abajo arriba, lo rápido que va. En azul, el péndulo; en naranja, uno de juguete que solo sabe multiplicar y sumar." },
          { title: "✓ Cerca del reposo hacen lo mismo", note: "Y el de juguete se resuelve entero: da vueltas cada vez más pequeñas hasta pararse. El de verdad, cerca, también." },
        ]}
      />
    </AnimationFrame>
  )
}
