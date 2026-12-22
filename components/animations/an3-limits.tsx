"use client"

import { useState } from "react"
import { blocksArea, clippedArea, ESCAPES, GROWING, lowestRoof, roof, type Block } from "@/lib/animations/measure"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, Handle, pathOf, Plot, Readout, sample, Slider, TimeControl, useClock, type Range, type Scale } from "./plot"

const LAST = 12
const WINDOWS: Record<string, { x: Range; y: Range }> = {
  lejos: { x: [0, LAST + 0.3], y: [-0.25, 1.5] },
  estrecha: { x: [0, 1.25], y: [-2, 12.6] },
  aplana: { x: [0, LAST + 0.3], y: [-0.25, 1.5] },
}
const box = ({ from, to, height }: Block, { px, py }: Scale) => ({ x: px(from), y: py(height), width: px(to) - px(from), height: py(0) - py(height) })
const NOTES = [
  { title: "El bloque se va lejos", note: "Pasa por tu punto una vez y no vuelve. Da igual dónde lo pongas: a partir de cierto momento la función vale 0 ahí." },
  { title: "El bloque se estrecha", note: "Cada vez más alto y más pegado al 0. Tu punto se queda fuera en cuanto 1/n es menor que él." },
  { title: "El bloque se aplana", note: "El bloque llega a tu punto y ya no lo suelta, pero su altura es 1/n y se va a 0." },
]

// Tres bloques de área 1 cuyo límite, punto a punto, es 0.
export function EscapingArea() {
  const [id, setId] = useState("lejos")
  const [spots, setSpots] = useState<Record<string, number>>({ lejos: 3.5, estrecha: 0.4, aplana: 1.5 })
  const clock = useClock(LAST - 1, 7)
  const n = 1 + clock.t
  const index = ESCAPES.findIndex((escape) => escape.id === id)
  const block = ESCAPES[index].block(n)
  const spot = spots[id]
  const value = spot > block.from && spot <= block.to ? block.height : 0
  const view = WINDOWS[id]
  return (
    <AnimationFrame title="El área está, pero ¿dónde?">
      <Choices label="Cómo se escapa el área" options={ESCAPES} value={id} onChange={(next) => { clock.set(0); setId(next) }} />
      <Plot x={view.x} y={view.y} ratio={0.36} min={200} max={260} label={`Bloque de ${format(block.from)} a ${format(block.to)} con altura ${format(block.height)}`}>
        {(scale) => (
          <>
            <rect {...box(block, scale)} strokeWidth={2} className="fill-orange-500/40 stroke-orange-500" />
            <line x1={scale.px(spot)} x2={scale.px(spot)} y1={scale.py(0)} y2={scale.py(value)} strokeWidth={3} className="stroke-blue-600" />
            {value > 0 && <circle cx={scale.px(spot)} cy={scale.py(value)} r={5} className="fill-blue-600" />}
            <text x={scale.px(spot)} y={scale.py(0) + 23} textAnchor="middle" fontSize={13} className="fill-blue-700 dark:fill-blue-400">x</text>
            <Handle scale={scale} x={spot} y={0} value={spot} range={[view.x[1] * 0.04, view.x[1] * 0.96]} step={view.x[1] / 100} label="Tu punto" className="fill-blue-600" onMove={(next) => setSpots({ ...spots, [id]: next })} />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} label={() => `n = ${format(n, 1)}`} />
      <Readout items={[{ label: "Área del bloque:", value: "1", tone: "moving" }, { label: "Lo que vale en tu punto:", value: format(value), tone: "exact" }]} />
      <StepNotes index={index} steps={NOTES} />
    </AnimationFrame>
  )
}

const ROOFS = [{ id: "integrable", text: "Un techo de área 2" }, { id: "justo", text: "El techo más bajo que los tapa todos" }]
const ROOF_NOTES = [
  { title: "Debajo del techo no cabe el área", note: "Lo verde es lo que queda por debajo, y se va a 0. Para mantener su área de 1, el bloque tiene que salirse (rojo)." },
  { title: "El techo que los tapa pesa demasiado", note: "Tapa los n primeros bloques sin sobrar nada, y aun así su área crece sin parar. Ninguna función integrable los tapa todos." },
]
// La convergencia dominada: si hay un techo con área finita, no hay por dónde escaparse.
export function DominatedRoof() {
  const [id, setId] = useState("lejos")
  const [kind, setKind] = useState("integrable")
  const [n, setN] = useState(3)
  const fixed = kind === "integrable"
  const escape = ESCAPES.find((option) => option.id === id) ?? ESCAPES[0]
  const block = escape.block(n)
  const view = { ...WINDOWS[id], y: id === "estrecha" ? WINDOWS[id].y : ([-0.25, 2.2] as Range) }
  const roofs = lowestRoof(id, n)
  const below = clippedArea(block)
  const cover = (x: number) => Math.min(block.height, roof(x))
  return (
    <AnimationFrame title="Ponle un techo">
      <Choices label="Bloque" options={ESCAPES} value={id} onChange={setId} />
      <Choices label="Techo" options={ROOFS} value={kind} onChange={setKind} />
      <Plot x={view.x} y={view.y} ratio={0.36} min={200} max={260} label={fixed ? `Debajo del techo queda un área ${format(below)}` : `El techo que tapa los ${n} primeros bloques tiene área ${format(blocksArea(roofs))}`}>
        {(scale) => (
          <>
            {fixed ? (
              <>
                <rect {...box(block, scale)} className="fill-red-500/40" />
                <path d={`${pathOf([{ x: block.from, y: 0 }, ...sample(cover, [block.from, block.to], 120), { x: block.to, y: 0 }], scale)}Z`} className="fill-background" />
                <path d={`${pathOf([{ x: block.from, y: 0 }, ...sample(cover, [block.from, block.to], 120), { x: block.to, y: 0 }], scale)}Z`} className="fill-emerald-500/60" />
                <path d={pathOf(sample(roof, view.x, 240), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
              </>
            ) : (
              <>
                {roofs.map((piece, i) => <rect key={i} {...box(piece, scale)} className="fill-blue-500/20" />)}
                <path d={`M${scale.px(0)} ${scale.py(roofs[0].height)}${roofs.map((piece) => `V${scale.py(piece.height)}H${scale.px(piece.to)}`).join("")}V${scale.py(0)}`} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
              </>
            )}
            <rect {...box(block, scale)} fill="none" strokeWidth={2} className="stroke-orange-500" />
          </>
        )}
      </Plot>
      <Slider label={`n = ${n}`} value={n} range={[1, LAST]} step={1} onChange={setN} />
      <Readout
        items={
          fixed
            ? [{ label: "Área del bloque:", value: "1", tone: "moving" }, { label: "Debajo del techo:", value: format(below), tone: "ok" }, { label: "Se sale:", value: format(1 - below), tone: "bad" }]
            : [{ label: "Área del bloque:", value: "1", tone: "moving" }, { label: "Del techo:", value: format(blocksArea(roofs)), tone: "exact" }, { label: "Si sigues con n:", value: "sin límite", tone: "bad" }]
        }
      />
      <StepNotes index={fixed ? 0 : 1} steps={ROOF_NOTES} />
    </AnimationFrame>
  )
}

// La convergencia monótona: el área va detrás de la función, también si se va a infinito.
export function GrowingArea() {
  const [id, setId] = useState("arriba")
  const [n, setN] = useState(2)
  const { x, top, limit, at, area, total } = GROWING.find((option) => option.id === id) ?? GROWING[0]
  const f = at(n)
  const start = x[0] === 0 ? x[1] / 1000 : x[0]
  const span: Range = [start, x[1]]
  const infinite = total === Infinity
  return (
    <AnimationFrame title="Si solo crece, el área la sigue">
      <Choices label="Cómo crece" options={GROWING} value={id} onChange={setId} />
      <Plot x={x} y={[0, top]} ratio={0.36} min={200} max={260} label={`Área de la función número ${n}: ${format(area(n))}`}>
        {(scale) => (
          <>
            <path d={`${pathOf([{ x: 0, y: 0 }, { x: 0, y: f(start) }, ...sample(f, span, 1500), { x: x[1], y: 0 }], scale)}Z`} className="fill-orange-500/40" />
            <path d={pathOf(sample(limit, span, 600), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
            <text x={scale.width - 10} y={22} textAnchor="end" fontSize={14} className="fill-blue-700 italic dark:fill-blue-400">f</text>
          </>
        )}
      </Plot>
      <Slider label={`n = ${n}`} value={n} range={[1, 8]} step={1} onChange={setN} />
      <Readout items={[{ label: `Área de la número ${n}:`, value: format(area(n)), tone: "moving" }, { label: "Área de f:", value: infinite ? "∞" : format(total), tone: "exact" }, { label: "Falta:", value: infinite ? "siempre ∞" : format(total - area(n)) }]} />
    </AnimationFrame>
  )
}
