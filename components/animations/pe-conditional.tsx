"use client"

import { useState } from "react"
import { conditioned, total, urnColumns, type Column } from "@/lib/animations/probability"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, ease, format, Plot, Readout, Slider, TimeControl, useClock, type Range } from "./plot"

const percent = (value: number, digits = 1) => `${format(value * 100, digits)} %`
type Tone = { on: string; off: string }
const TEXT = "fill-foreground text-[13px] font-medium"

// El cuadrado de área 1, en columnas. La parte de abajo de cada una es B; con t = 1 solo queda B, ocupándolo todo.
function Square({ columns, tones, names, t, label }: { columns: Column[]; tones: Tone[]; names: string[]; t: number; label: string }) {
  const pieces = conditioned(columns, ease(t))
  return (
    <div className="mx-auto max-w-md">
      <Plot x={[-0.02, 1.02]} y={[-0.02, 1.1]} ratio={1.12 / 1.04} min={200} max={999} label={label}>
        {({ px, py }) => (
          <>
            {pieces.map(({ x, width, height }, i) => (
              <g key={i}>
                <rect x={px(x)} width={Math.max(px(x + width) - px(x), 0)} y={py(1)} height={Math.max(py(height) - py(1), 0)} opacity={1 - t} className={tones[i].off} />
                <rect x={px(x)} width={Math.max(px(x + width) - px(x), 0)} y={py(height)} height={Math.max(py(0) - py(height), 0)} className={tones[i].on} />
                {i > 0 && <line x1={px(x)} x2={px(x)} y1={py(0)} y2={py(1)} strokeWidth={2} className="stroke-background" />}
                {width > 0.1 && <text x={px(x + width / 2)} y={py(1) - 8} textAnchor="middle" className={TEXT}>{names[i]}</text>}
              </g>
            ))}
            <rect x={px(0)} y={py(1)} width={px(1) - px(0)} height={py(0) - py(1)} fill="none" strokeWidth={1.5} className="stroke-foreground/60" />
          </>
        )}
      </Plot>
    </div>
  )
}

const HEALTH: Tone[] = [{ on: "fill-orange-500", off: "fill-orange-500/25" }, { on: "fill-blue-500", off: "fill-blue-500/20" }]
// Una enfermedad y su prueba: de todos los positivos, qué parte está enferma.
export function PositiveTest() {
  const [ill, setIll] = useState(1)
  const [detects, setDetects] = useState(95)
  const [wrong, setWrong] = useState(5)
  const clock = useClock(1, 2.2)
  const columns = [{ weight: ill / 100, hit: detects / 100 }, { weight: 1 - ill / 100, hit: wrong / 100 }]
  const share = conditioned(columns, 1)[0].share
  return (
    <AnimationFrame title="Todo el mundo en un cuadrado de área 1">
      <Square columns={columns} tones={HEALTH} names={["Enfermos", "Sanos"]} t={clock.t} label={`Enfermos ${ill} %. De los positivos, está enfermo el ${percent(share)}`} />
      <p className="text-sm text-muted-foreground">En naranja, los enfermos, y en azul, los sanos. En color fuerte, los que dan positivo.</p>
      <TimeControl clock={clock} play="Quedarse con los positivos" label={() => (clock.t < 0.01 ? "Todos" : clock.t > 0.99 ? "Solo los positivos" : "Ampliando")} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Slider label={`Enfermos: ${ill} %`} value={ill} range={[1, 50]} step={1} onChange={setIll} />
        <Slider label={`Enfermos que dan positivo: ${detects} %`} value={detects} range={[50, 100]} step={1} onChange={setDetects} />
        <Slider label={`Sanos que dan positivo: ${wrong} %`} value={wrong} range={[1, 50]} step={1} onChange={setWrong} />
      </div>
      <Readout items={[{ label: "Dan positivo:", value: percent(total(columns)) }, { label: "De ellos, están enfermos:", value: percent(share), tone: "moving" }]} />
      <StepNotes
        index={clock.t > 0.5 ? 2 : share < 0.5 ? 0 : 1}
        steps={[
          { title: "La franja azul es fina, pero muy larga", note: "Los sanos que dan positivo son un porcentaje pequeño de muchísima gente. Los enfermos son un porcentaje grande de muy poca." },
          { title: "Ahora gana el trozo naranja", note: "Entre los positivos ya hay más enfermos que sanos. La prueba da más seguridad cuando hay más enfermos, o cuando se equivoca menos con los sanos." },
          { title: "Ahora el 100 % son los positivos", note: "Se ha tirado todo lo demás y se ha vuelto a medir. Lo que ocupa el naranja es la probabilidad de estar enfermo sabiendo que has dado positivo." },
        ]}
      />
    </AnimationFrame>
  )
}

const BALLS = ["Rosa", "Verde", "Amarilla"]
const BALL_TONES: Tone[] = [{ on: "fill-pink-500", off: "fill-pink-500/20" }, { on: "fill-emerald-500", off: "fill-emerald-500/20" }, { on: "fill-yellow-400", off: "fill-yellow-400/25" }]
const SECOND = BALLS.map((name, value) => ({ value, text: name }))
const FIFTHS = ["0", "1/5", "2/5", "3/5"]
const TOTALS = ["1/2", "1/3", "1/6"]
// La urna de los apuntes: las columnas son la primera bola, y la altura marcada, la segunda.
export function UrnColumns() {
  const [second, setSecond] = useState(2)
  const clock = useClock(1, 2.2)
  const columns = urnColumns(second)
  return (
    <AnimationFrame title="Dos bolas de una urna con 3 rosas, 2 verdes y 1 amarilla">
      <p className="text-sm">La segunda ha salido:</p>
      <Choices label="Color de la segunda bola" options={SECOND} value={second} onChange={setSecond} />
      <Square columns={columns} tones={BALL_TONES} names={BALLS} t={clock.t} label={`Segunda bola ${BALLS[second].toLowerCase()}: probabilidad ${TOTALS[second]}`} />
      <p className="text-sm text-muted-foreground">Cada columna es el color de la primera bola. En color fuerte, cuando la segunda es la que has elegido.</p>
      <TimeControl clock={clock} play="Quedarse con esos casos" label={() => (clock.t < 0.01 ? "Todos los casos" : clock.t > 0.99 ? "Solo esos casos" : "Ampliando")} />
      <Readout
        items={[
          { label: "Área marcada:", value: TOTALS[second], tone: "exact" },
          ...conditioned(columns, 1).map(({ share }, i) => ({ label: `La primera era ${BALLS[i].toLowerCase()}:`, value: FIFTHS[Math.round(share * 5)] })),
        ]}
      />
    </AnimationFrame>
  )
}

const CUT = 0.4
const SIDE: { x: Range; y: Range } = { x: [0, 1], y: [0.05, 0.95] }
// Cerca del otro corte se queda justo a su altura.
const snap = (y: number, other: number) => (Math.abs(y - other) < 0.03 ? other : y)
// Dos cortes que se arrastran: a la misma altura, saber A no dice nada de B.
export function AlignedCuts() {
  const [left, setLeft] = useState(0.75)
  const [right, setRight] = useState(0.3)
  const equal = left === right
  const b = CUT * left + (1 - CUT) * right
  return (
    <AnimationFrame title="Arrastra los dos cortes">
      <div className="mx-auto max-w-md">
        <Plot x={[-0.02, 1.02]} y={[-0.02, 1.1]} ratio={1.12 / 1.04} min={200} max={999} label={`P(B|A) = ${format(left)}, P(B|Aᶜ) = ${format(right)}`}>
          {(scale) => {
            const { px, py } = scale
            return (
              <>
                <rect x={px(0)} width={px(CUT) - px(0)} y={py(left)} height={py(0) - py(left)} className="fill-orange-500/70" />
                <rect x={px(CUT)} width={px(1) - px(CUT)} y={py(right)} height={py(0) - py(right)} className="fill-blue-500/60" />
                <line x1={px(0)} x2={px(1)} y1={py(b)} y2={py(b)} strokeWidth={2} strokeDasharray="6 5" className="stroke-foreground/70" />
                <rect x={px(0)} y={py(1)} width={px(1) - px(0)} height={py(0) - py(1)} fill="none" strokeWidth={1.5} className="stroke-foreground/60" />
                <line x1={px(CUT)} x2={px(CUT)} y1={py(0)} y2={py(1)} strokeWidth={1.5} className="stroke-foreground/60" />
                <text x={px(CUT / 2)} y={py(1) - 8} textAnchor="middle" className={TEXT}>A</text>
                <text x={px((1 + CUT) / 2)} y={py(1) - 8} textAnchor="middle" className={TEXT}>no A</text>
                <text x={px(CUT / 2)} y={py(0) - 10} textAnchor="middle" className={TEXT}>B</text>
                <text x={px((1 + CUT) / 2)} y={py(0) - 10} textAnchor="middle" className={TEXT}>B</text>
                <DragPoint scale={scale} at={[CUT / 2, left]} axis="y" within={SIDE} step={0.05} label="P(B|A)" onMove={([, y]) => setLeft(snap(y, right))} />
                <DragPoint scale={scale} at={[(1 + CUT) / 2, right]} axis="y" within={SIDE} step={0.05} label="P(B|Aᶜ)" className="fill-blue-600" onMove={([, y]) => setRight(snap(y, left))} />
              </>
            )
          }}
        </Plot>
      </div>
      <Readout items={[{ label: "P(B|A) =", value: format(left), tone: "moving" }, { label: "P(B|Aᶜ) =", value: format(right), tone: "exact" }, { label: "P(B) (a rayas) =", value: format(b) }]} />
      <Readout items={[{ label: "P(A ∩ B) =", value: format(CUT * left, 3) }, { label: "P(A) · P(B) =", value: format(CUT * b, 3), tone: equal ? "ok" : "bad" }]} />
      <StepNotes
        index={equal ? 1 : 0}
        steps={[
          { title: "Hay un escalón: A y B dependen", note: "Si te dicen que ha pasado A, la probabilidad de B cambia. Pon los dos cortes a la misma altura." },
          { title: "Un solo corte de lado a lado: independientes", note: "Con A o sin A, la parte de B es la misma. El trozo de abajo a la izquierda es un rectángulo de lados P(A) y P(B), y por eso su área es el producto." },
        ]}
      />
    </AnimationFrame>
  )
}
