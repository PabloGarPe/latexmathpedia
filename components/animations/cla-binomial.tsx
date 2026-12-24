"use client"

import { useMemo, useState } from "react"
import { BALLS, bellFit, dropBalls, PEGS, pile } from "@/lib/animations/classics"
import { binomialPmf } from "@/lib/tools/stats/binomial"
import { normalPdf } from "@/lib/tools/stats/normal"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, pathOf, Plot, Readout, sample, Slider, TimeControl, useClock } from "./plot"
import { Stats } from "./tec-diode"

const FALL = 14
const [TOP, FLOOR] = [30, 14]
// Bolas que caen por una rejilla de clavos: en cada uno, izquierda o derecha. Abajo se van amontonando.
export function BallBoard() {
  const [side, setSide] = useState(50)
  const p = side / 100
  const balls = useMemo(() => dropBalls(p), [p])
  const clock = useClock(BALLS + FALL, 14)
  const landed = Math.min(Math.max(Math.floor(clock.t - FALL), 0), BALLS)
  const bins = pile(balls, landed)
  const expected = Array.from({ length: PEGS + 1 }, (_, k) => binomialPmf(PEGS, p, k) * landed)
  const tallest = Math.max(...bins, ...expected, 12)
  const top = landed
  const flying = balls.slice(landed, Math.min(Math.ceil(clock.t), BALLS)).map((ball, i) => {
    const row = Math.min(Math.max(((clock.t - landed - i) / FALL) * PEGS, 0), PEGS)
    const done = Math.floor(row)
    const right = ball.steps.slice(0, done).reduce((sum, step) => sum + step, 0)
    const next = done < PEGS ? ball.steps[done] : 0
    // De media en media casilla: a la derecha si `next` es 1.
    return { key: landed + i, x: PEGS / 2 + right - done / 2 + (row - done) * (next - 0.5), y: TOP - (row / PEGS) * (TOP - FLOOR - 1) }
  })
  return (
    <AnimationFrame title="Doce clavos y muchas bolas">
      <Choices label="Hacia dónde rebota" options={[{ id: 50, text: "Mitad y mitad" }, { id: 25, text: "A la derecha, 1 de cada 4" }]} value={side} onChange={setSide} />
      <div className="mx-auto w-full max-w-lg">
        <Plot x={[-0.8, PEGS + 0.8]} y={[-1.4, TOP + 1.4]} ratio={0.9} min={0} max={440} axes={false} label={`${landed} bolas repartidas en 13 casillas`}>
          {({ px, py }) => (
            <>
              {Array.from({ length: PEGS }, (_, row) => Array.from({ length: row + 1 }, (_, i) => <circle key={`${row}-${i}`} cx={px(PEGS / 2 - row / 2 + i)} cy={py(TOP - (row / PEGS) * (TOP - FLOOR - 1) - 0.5)} r={2} className="fill-muted-foreground" />))}
              {bins.map((count, k) => {
                const height = (count / tallest) * (FLOOR - 2)
                return <rect key={k} x={px(k - 0.42)} width={px(0.42) - px(-0.42)} y={py(height)} height={py(0) - py(height)} rx={2} className="fill-orange-500/70" />
              })}
              {top > 0 && <path d={pathOf(sample((x) => ((landed * normalPdf(PEGS * p, Math.sqrt(PEGS * p * (1 - p)), x)) / tallest) * (FLOOR - 2), [-0.8, PEGS + 0.8], 80), { px, py, width: 0, height: 0 })} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />}
              {flying.map(({ key, x, y }) => <circle key={key} cx={px(x)} cy={py(y)} r={4} className="fill-orange-500" />)}
              {bins.map((_, k) => <text key={k} x={px(k)} y={py(-1)} textAnchor="middle" fontSize={11} className="fill-muted-foreground">{k}</text>)}
            </>
          )}
        </Plot>
      </div>
      <TimeControl clock={clock} play="Soltar las bolas" label={() => <>Bolas abajo: <strong>{landed}</strong> de {BALLS}</>} />
      <StepNotes
        index={landed === 0 ? 0 : landed < BALLS ? 1 : 2}
        steps={[
          { title: "En cada clavo, izquierda o derecha", note: "La casilla en la que acaba una bola es el número de veces que ha rebotado a la derecha." },
          { title: "Unas pocas no dicen mucho", note: "La línea azul es la campana con la misma media y la misma anchura. Al principio, ni se parecen." },
          { title: "✓ Con muchas, la campana", note: "Al centro se llega por muchísimos caminos y al borde por uno solo. Con el rebote torcido, la campana se va a un lado, pero sigue siéndolo." },
        ]}
      />
    </AnimationFrame>
  )
}

// Las barras de la binomial y la campana encima. El error, con la corrección de media barra y sin ella.
export function BellOnBars() {
  const [n, setN] = useState(12)
  const [percent, setPercent] = useState(20)
  const p = percent / 100
  const { mean, sd, bars, plain, corrected } = useMemo(() => bellFit(n, p), [n, p])
  const reach = Math.max(4 * sd, 3)
  const [from, to] = [mean - reach, mean + reach]
  const top = Math.max(...bars, normalPdf(mean, sd, mean)) * 1.12
  const enough = n * p >= 5 && n * (1 - p) >= 5
  return (
    <AnimationFrame title="¿Cuándo vale la campana?">
      <Plot x={[from, to]} y={[-top * 0.1, top]} ratio={0.45} label={`Binomial con n = ${n} y p = ${format(p)}, con su normal encima`} xName="aciertos">
        {(scale) => (
          <>
            {bars.map((bar, k) => {
              const [left, right] = [Math.max(k - 0.5, from), Math.min(k + 0.5, to)]
              if (right <= left) return null
              return <rect key={k} x={scale.px(left)} width={Math.max(scale.px(right) - scale.px(left) - (reach < 20 ? 1 : 0), 0.5)} y={scale.py(bar)} height={scale.py(0) - scale.py(bar)} className="fill-orange-500/60" />
            })}
            <path d={pathOf(sample((x) => normalPdf(mean, sd, x), [from, to]), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-600 dark:stroke-blue-400" />
            {from < 0 && <line x1={scale.px(-0.5)} x2={scale.px(-0.5)} y1={0} y2={scale.height} strokeDasharray="4 4" className="stroke-foreground/50" />}
          </>
        )}
      </Plot>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label={<>Intentos: <strong>n = {n}</strong></>} value={n} range={[2, 200]} step={1} onChange={setN} />
        <Slider label={<>Probabilidad de acertar: <strong>p = {format(p)}</strong></>} value={percent} range={[2, 98]} step={1} onChange={setPercent} />
      </div>
      <Readout items={[{ label: "n·p =", value: format(n * p, 1), tone: n * p >= 5 ? "ok" : "bad" }, { label: "n·(1 − p) =", value: format(n * (1 - p), 1), tone: n * (1 - p) >= 5 ? "ok" : "bad" }]} />
      <Stats items={[{ label: "Mayor error, sin más", value: `${format(100 * plain, 1)} puntos` }, { label: "Con media barra", value: `${format(100 * corrected, 1)} puntos`, className: "text-emerald-700 dark:text-emerald-400" }]} />
      <StepNotes
        index={enough ? 1 : 0}
        steps={[
          { title: "Aún no: la campana se sale", note: "Se esperan menos de cinco aciertos o de cinco fallos. Parte de la campana cae antes del 0 o después de n, donde no puede haber nada." },
          { title: "✓ Ya cabe entera", note: "Se esperan al menos cinco aciertos y cinco fallos. Con p cerca de 0 o de 1 hacen falta muchos más intentos." },
        ]}
      />
    </AnimationFrame>
  )
}
