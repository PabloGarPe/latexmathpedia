"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { bestAmount, copyOf, DIRECTION, missOf, shadow, target, WAVES, type Point } from "@/lib/animations/same-idea"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, format, pathOf, Plot, sample, Slider } from "./plot"
import { Stats } from "./tec-diode"

// Un punto, una recta y el sitio de la recta que queda más cerca.
export function DropShadow() {
  const [point, setPoint] = useState<Point>({ x: 1.4, y: 2.4 })
  const [t, setT] = useState(0.6)
  const best = shadow(point)
  const at = { x: t * DIRECTION.x, y: t * DIRECTION.y }
  const gap = Math.hypot(point.x - at.x, point.y - at.y)
  const least = Math.hypot(point.x - best * DIRECTION.x, point.y - best * DIRECTION.y)
  const done = Math.abs(t - best) < 0.03
  // El ángulo entre la recta y la línea del error.
  const angle = gap < 1e-6 ? 90 : (Math.acos(Math.min(Math.abs((best - t) / gap), 1)) * 180) / Math.PI
  const size = 0.18 * Math.sign(-point.x * DIRECTION.y + point.y * DIRECTION.x || 1)
  const corner = [{ x: at.x - 0.18 * DIRECTION.x, y: at.y - 0.18 * DIRECTION.y }, { x: at.x - 0.18 * DIRECTION.x - size * DIRECTION.y, y: at.y - 0.18 * DIRECTION.y + size * DIRECTION.x }, { x: at.x - size * DIRECTION.y, y: at.y + size * DIRECTION.x }]
  return (
    <AnimationFrame title="¿Qué punto de la recta queda más cerca?">
      <Plot x={[-0.6, 4.6]} y={[-0.5, 2.9]} ratio={0.65} min={220} max={340} axes={false} label={`La línea del error mide ${format(gap)} y hace un ángulo de ${format(angle, 0)} grados`}>
        {(scale) => (
          <>
            <path d={pathOf([{ x: -DIRECTION.x, y: -DIRECTION.y }, { x: 6 * DIRECTION.x, y: 6 * DIRECTION.y }], scale)} strokeWidth={3} className="stroke-blue-600 dark:stroke-blue-400" />
            <path d={pathOf([point, at], scale)} strokeWidth={2.5} strokeDasharray={done ? undefined : "6 5"} className={done ? "stroke-emerald-600 dark:stroke-emerald-400" : "stroke-red-500"} />
            {done && least > 0.3 && <path d={pathOf(corner, scale)} fill="none" strokeWidth={2} className="stroke-emerald-600 dark:stroke-emerald-400" />}
            <circle cx={scale.px(at.x)} cy={scale.py(at.y)} r={7} className="fill-orange-500" />
            <DragPoint scale={scale} at={[point.x, point.y]} within={{ x: [0, 4.4], y: [-0.3, 2.7] }} label="El punto" className="fill-foreground" onMove={([x, y]) => setPoint({ x, y })} />
          </>
        )}
      </Plot>
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
        <Slider label="Mueve el punto naranja por la recta" value={t} range={[0, 4.6]} step={0.02} onChange={setT} />
        <Button type="button" size="sm" className="w-fit cursor-pointer" onClick={() => setT(Math.min(Math.max(best, 0), 4.6))}>Dejar caer la sombra</Button>
      </div>
      <Stats items={[{ label: "Distancia", value: format(gap), className: done ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400" }, { label: "Ángulo", value: `${format(angle, 0)}°` }]} />
      <StepNotes
        index={done ? 1 : 0}
        steps={[
          { title: "Busca la distancia más pequeña", note: "Fíjate en el ángulo mientras lo mueves. El punto negro también se puede arrastrar." },
          { title: "✓ Lo más cerca es cuando el error sale recto", note: "Si la línea roja está inclinada, siempre se puede acortar un poco andando hacia el lado al que se inclina. Solo se para en los 90 grados." },
        ]}
      />
    </AnimationFrame>
  )
}

const MARKS = [3, 4, 8]
const MEAN = MARKS.reduce((a, b) => a + b, 0) / MARKS.length
const wrong = (value: number) => MARKS.reduce((sum, mark) => sum + (mark - value) ** 2, 0)
// La media como el número que menos se equivoca, con el error al cuadrado.
export function MeanShadow() {
  const [guess, setGuess] = useState(7)
  const done = Math.abs(guess - MEAN) < 0.05
  return (
    <AnimationFrame title="Un solo número para tres notas">
      <div className="mx-auto w-full max-w-lg"><Plot x={[0, 10]} y={[-1, 6.4]} ratio={0.74} min={0} max={400} axes={false} label={`Con ${format(guess, 1)}, los cuadrados suman ${format(wrong(guess), 1)}`}>
        {(scale) => {
          const unit = scale.px(1) - scale.px(0)
          return (
            <>
              <line x1={scale.px(0.2)} x2={scale.px(9.8)} y1={scale.py(0)} y2={scale.py(0)} strokeWidth={2} className="stroke-foreground/50" />
              {MARKS.map((mark) => {
                const side = Math.abs(mark - guess)
                return <rect key={mark} x={scale.px(Math.min(mark, guess))} y={scale.py(0) - side * unit} width={side * unit} height={side * unit} strokeWidth={1.5} className="fill-orange-500/25 stroke-orange-500" />
              })}
              {MARKS.map((mark) => <g key={mark}><circle cx={scale.px(mark)} cy={scale.py(0)} r={6} className="fill-blue-600 dark:fill-blue-400" /><text x={scale.px(mark)} y={scale.py(0) + 19} textAnchor="middle" fontSize={13} className="fill-foreground font-semibold">{mark}</text></g>)}
              <line x1={scale.px(guess)} x2={scale.px(guess)} y1={scale.py(0) + 8} y2={scale.py(6.2)} strokeWidth={3} className={done ? "stroke-emerald-600 dark:stroke-emerald-400" : "stroke-foreground"} />
            </>
          )
        }}
      </Plot></div>
      <Slider label={<>Tu número: <strong>{format(guess, 1)}</strong></>} value={guess} range={[2, 9]} step={0.1} onChange={setGuess} />
      <Stats items={[{ label: "Suma de los cuadrados", value: format(wrong(guess), 1), className: done ? "text-emerald-700 dark:text-emerald-400" : "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes
        index={done ? 1 : 0}
        steps={[
          { title: "Cada cuadrado es un error", note: "Mueve tu número hasta que entre los tres cuadrados ocupen lo menos posible." },
          { title: "✓ Es la media: 5", note: "(3 + 4 + 8) / 3. Los tres datos forman un punto del espacio, y la media es su sombra sobre la recta de los que tienen las tres notas iguales." },
        ]}
      />
    </AnimationFrame>
  )
}

const BEST = Array.from({ length: WAVES }, (_, i) => bestAmount(i + 1))
// Copiar una forma con ondas, una a una y sin que se molesten.
export function WaveByWave() {
  const [amounts, setAmounts] = useState([0, 0, 0])
  const [wave, setWave] = useState(0)
  const right = amounts.map((amount, i) => Math.abs(amount - BEST[i]) < 0.02)
  const all = right.every(Boolean)
  const set = (value: number) => setAmounts(amounts.with(wave, value))
  return (
    <AnimationFrame title="Copia la montaña con tres ondas">
      <Plot x={[0, 1]} y={[-0.35, 1.2]} ratio={0.48} min={200} max={290} axes={false} label={`La copia se separa ${format(missOf(amounts), 3)} de media`}>
        {(scale) => {
          const line = sample(target, [0, 1])
          const copy = sample((x) => copyOf(amounts, x), [0, 1])
          return (
            <>
              <path d={`${pathOf([...line, ...copy.toReversed()], scale)}Z`} className="fill-red-500/20" />
              <path d={pathOf(sample((x) => amounts[wave] * Math.sin(Math.PI * (wave + 1) * x), [0, 1]), scale)} fill="none" strokeWidth={1.5} strokeDasharray="5 5" className="stroke-foreground/60" />
              <path d={pathOf(line, scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
              <path d={pathOf(copy, scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
            </>
          )
        }}
      </Plot>
      <Choices label="Onda" options={[0, 1, 2].map((value) => ({ value, text: `Onda ${value + 1}${right[value] ? " ✓" : ""}` }))} value={wave} onChange={setWave} />
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
        <Slider label={<>Cantidad de la onda {wave + 1}: <strong>{format(amounts[wave])}</strong></>} value={amounts[wave]} range={[-0.5, 1]} step={0.01} onChange={set} />
        <Button type="button" size="sm" className="w-fit cursor-pointer" onClick={() => set(BEST[wave])}>Dejar caer su sombra</Button>
      </div>
      <Stats items={[{ label: "Error", value: format(missOf(amounts), 3), className: all ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400" }]} />
      <StepNotes
        index={all ? 2 : right.some(Boolean) ? 1 : 0}
        steps={[
          { title: "Haz que lo rojo sea lo más pequeño posible", note: "En azul, la montaña; en naranja, tu copia. Elige una onda y busca su cantidad." },
          { title: "Lo que ya está bien no se vuelve a tocar", note: "La mejor cantidad de cada onda es la misma, pongas lo que pongas en las otras. Es porque las ondas también son «perpendiculares» entre sí." },
          { title: "✓ La montaña más parecida con tres ondas", note: "Cada cantidad es una sombra, la de la montaña sobre esa onda. Son los coeficientes de Fourier." },
        ]}
      />
    </AnimationFrame>
  )
}
