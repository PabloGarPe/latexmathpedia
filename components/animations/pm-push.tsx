"use client"

import { useState } from "react"
import { RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { above, cornersOf, crossing, edgeStep, fractionText, levelCut, lowest, OPEN_ROWS, plus, PUSHED, regionOf, valueOf, variablesAt, WEDGE, type Pair, type Row, type Vec } from "@/lib/animations/linear-programs"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Area, Axes, BLUE, Dot, GREEN, Line, NAMES, ORANGE, RED, Segment, squared, Tag } from "./pm-plane"
import { Arrow, Choices, DragPoint, ease, format, Plot, Readout, Slider, useAnimation, type Range, type Scale } from "./plot"

const { c, rows } = PUSHED
const FULL: Vec = [40, 40]
const REGION = regionOf(rows, FULL)
const CORNERS = cornersOf(rows)
const VIEW: { x: Range; y: Range } = { x: [-1.5, 8], y: [-1, 6] }
const LAND = "fill-blue-500/15"
const EDGE = "stroke-blue-600/70 dark:stroke-blue-400/70"
const spot = ([x, y]: Vec) => `(${fractionText(x)}, ${fractionText(y)})`
const middleOf = ([p, q]: [Vec, Vec]): Vec => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]

const Land = ({ scale, points }: { scale: Scale; points: Vec[] }) => <Area scale={scale} points={points} className={`${LAND} ${EDGE}`} />

// La recta de nivel, el trozo que pisa la región, lo que aún mejora por delante y la flecha hacia donde se empuja.
function Pushed({ scale, region, rows: walls, cost, z, tone }: { scale: Scale; region: Vec[]; rows: Row[]; cost: Vec; z: number; tone: string }) {
  const cut = levelCut(region, cost, z)
  const unit = scale.px(1) - scale.px(0)
  const size = 48 / unit / Math.hypot(...cost)
  const from = cut ? middleOf(cut) : null
  return (
    <>
      <Area scale={scale} points={regionOf([...walls, { a: cost, b: z }], [region.reduce((top, [x]) => Math.max(top, x), 0), region.reduce((top, [, y]) => Math.max(top, y), 0)])} className="fill-orange-500/25" />
      <Line scale={scale} a={cost} b={z} className={tone} />
      {cut && <Segment scale={scale} from={cut[0]} to={cut[1]} width={5} className={tone} />}
      {from && <Arrow scale={scale} from={from} to={plus(from, cost, -size)} className={tone} />}
    </>
  )
}

const BEST = 46 / 3
// Los contornos objetivos de los apuntes: la recta −x₁ − 3x₂ = z se empuja hasta que se despega por una esquina.
export function PushLine() {
  const [raw, setRaw] = useState(3)
  const { run, stop } = useAnimation()
  const pushed = Math.abs(raw - BEST) < 0.13 ? BEST : raw
  const at = pushed === BEST
  const out = pushed > BEST
  const push = () => {
    const from = raw >= BEST - 0.2 ? 0 : raw
    run(500 + 180 * (BEST - from), (t) => setRaw(from + (BEST - from) * ease(t)))
  }
  return (
    <AnimationFrame title="Empuja la recta todo lo que puedas">
      <Plot {...VIEW} axes={false} ratio={0.6} min={250} max={370} label={`Recta de nivel z = ${format(-pushed)}`}>
        {(box) => {
          const scale = squared(box, VIEW.x, VIEW.y)
          return (
            <>
              <Land scale={scale} points={REGION} />
              <Axes scale={scale} />
              <Pushed scale={scale} region={REGION} rows={rows} cost={c} z={-pushed} tone={out ? RED : at ? GREEN : ORANGE} />
              {at && <Dot scale={scale} at={[4 / 3, 14 / 3]} r={8} className="fill-emerald-600" />}
              {at && <Tag scale={scale} at={[4 / 3, 14 / 3]} shift={[14, -14]} anchor="start">(4/3, 14/3)</Tag>}
            </>
          )
        }}
      </Plot>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <Button type="button" size="sm" className="cursor-pointer" onClick={push}>Empujar</Button>
        <div className="min-w-48 flex-1">
          <Slider label={`−x₁ − 3x₂ = ${at ? "−46/3" : format(-pushed, 1)}`} value={raw} range={[0, 18]} step={0.1} onChange={(value) => { stop(); setRaw(value) }} />
        </div>
      </div>
      <StepNotes
        index={out ? 2 : at ? 1 : 0}
        steps={[
          { title: "Todos los puntos de la recta cuestan lo mismo", note: "La región azul es lo que está permitido. Lo naranja es lo que aún queda por delante, y ahí z es menor." },
          { title: "Ya no queda nada por delante: es el mínimo", note: "La recta solo toca una esquina. Si la empujas un poco más, se despega." },
          { title: "Te has salido", note: "En esta recta z es menor, pero ninguno de sus puntos cumple las restricciones." },
        ]}
      />
    </AnimationFrame>
  )
}

const DEGREE = Math.PI / 180
const HUB: Vec = [2.1, 1.75]
const REACH = 1.45
// Las direcciones que van de frente contra cada pared: ahí el óptimo pasa de una esquina a la siguiente.
const NORMALS = [Math.atan2(1, 1), Math.atan2(2, -1), Math.PI, 1.5 * Math.PI].map((angle) => angle / DEGREE)
const heading = (degrees: number, size = 1): Vec => [Math.cos(degrees * DEGREE) * size, Math.sin(degrees * DEGREE) * size]
// Se gira la dirección en la que se empuja: el óptimo no se mueve hasta que salta a otra esquina.
export function TurnLine() {
  const [raw, setRaw] = useState(Math.atan2(3, 1) / DEGREE)
  const angle = NORMALS.find((normal) => Math.abs(normal - raw) < 2.4) ?? raw
  const [dx, dy] = heading(angle)
  const best = lowest([-dx, -dy], CORNERS)
  const tie = best.corners.length > 1
  const next = NORMALS.findIndex((normal) => normal > angle)
  const [low, high] = next <= 0 ? [NORMALS[3], NORMALS[0] + 360] : [NORMALS[next - 1], NORMALS[next]]
  const fan = Array.from({ length: 25 }, (_, i) => plus(HUB, heading(low + ((high - low) * i) / 24, REACH)))
  return (
    <AnimationFrame title="Gira la dirección en la que empujas">
      <Plot {...VIEW} axes={false} ratio={0.6} min={250} max={370} label={tie ? "Empate en toda una arista" : `Óptimo en ${spot(best.corners[0].at)}`}>
        {(box) => {
          const scale = squared(box, VIEW.x, VIEW.y)
          return (
            <>
              <Land scale={scale} points={REGION} />
              <Axes scale={scale} />
              <Line scale={scale} a={[dx, dy]} b={-best.value} className={ORANGE} />
              <circle cx={scale.px(HUB[0])} cy={scale.py(HUB[1])} r={(scale.px(1) - scale.px(0)) * REACH} className="fill-background/70 stroke-foreground/30" />
              {!tie && <Area scale={scale} points={[HUB, ...fan]} className="fill-blue-500/30" />}
              {NORMALS.map((normal) => <Segment key={normal} scale={scale} from={HUB} to={plus(HUB, heading(normal, REACH))} width={1.5} dash="4 4" className={BLUE} />)}
              {tie && <Segment scale={scale} from={best.corners[0].at} to={best.corners[1].at} width={6} className={GREEN} />}
              {CORNERS.map(({ at }, i) => {
                const on = best.corners.some((corner) => corner.at === at)
                return <Dot key={i} scale={scale} at={at} r={on ? 8 : 4.5} className={on ? "fill-emerald-600" : "fill-blue-600 dark:fill-blue-400"} />
              })}
              <Segment scale={scale} from={HUB} to={plus(HUB, [dx, dy], REACH)} width={3} className={ORANGE} />
              <DragPoint scale={scale} at={plus(HUB, [dx, dy], REACH)} within={{ x: [-20, 20], y: [-20, 20] }} step={0.12} label="Dirección en la que se empuja" onMove={([x, y]) => setRaw((Math.atan2(y - HUB[1], x - HUB[0]) / DEGREE + 360) % 360)} />
            </>
          )
        }}
      </Plot>
      <Slider label={`Dirección: ${format(angle, 0)}°`} value={raw} range={[0, 360]} step={1} onChange={setRaw} />
      <Readout items={[{ label: "Óptimo:", value: tie ? "toda la arista" : spot(best.corners[0].at), tone: "ok" }]} />
      <StepNotes
        index={tie ? 1 : 0}
        steps={[
          { title: "La recta se inclina, pero la esquina es la misma", note: "Mientras la flecha no salga del sector azul, el óptimo no cambia. Pasa de una línea de puntos y saltará." },
          { title: "Empate: vale cualquier punto de la arista", note: "Empujas de frente contra una pared y la recta se apoya entera en ella. Sus dos esquinas siguen siendo óptimas." },
        ]}
      />
    </AnimationFrame>
  )
}

const WALLS: { at: Vec; shift: Vec; anchor?: "start" | "end" }[] = [
  { at: [0, 2], shift: [-8, 0], anchor: "end" },
  { at: [3, 0], shift: [0, 14] },
  { at: [3.7, 2.3], shift: [9, -9], anchor: "start" },
  { at: [0, 4.7], shift: [-8, 0], anchor: "end" },
]
const FULL_BAR = 14
const rateText = (rate: number) => (Math.abs(rate) < 1e-9 ? "z no cambia" : `z ${rate < 0 ? "baja" : "sube"} ${fractionText(Math.abs(rate))} por unidad`)
type Walk = { zeros: Pair; path: Vec[]; last: number; moving?: { entering: number; amount: number } }
const ORIGIN: Walk = { zeros: [0, 1], path: [[0, 0]], last: 0 }
// El símplex: en cada esquina dos variables valen 0. Se suelta una y se camina por la arista hasta que otra llega a 0.
export function EdgeWalk() {
  const [walk, setWalk] = useState<Walk>(ORIGIN)
  const { run, running, stop } = useAnimation()
  const { zeros, path, last, moving } = walk
  const step = moving && edgeStep(rows, c, zeros, moving.entering)
  const here = step ? plus(step.start, step.direction, moving.amount) : (crossing(rows, zeros) as Vec)
  const values = variablesAt(rows, here)
  const options = zeros.map((j) => ({ j, rate: edgeStep(rows, c, zeros, j).rate }))
  const best = options.every(({ rate }) => rate >= 0)
  const say = (value: number) => (moving ? format(value, 1) : fractionText(value))
  const release = (entering: number) => {
    const { start, direction, reach, zeros: next, rate } = edgeStep(rows, c, zeros, entering)
    run(1300, (t) => setWalk(t < 1 ? { zeros, path, last, moving: { entering, amount: reach * ease(t) } } : { zeros: next, path: [...path, plus(start, direction, reach)], last: rate }))
  }
  return (
    <AnimationFrame
      title="El símplex por las aristas"
      action={
        <Button type="button" size="sm" variant="ghost" className="-my-1 cursor-pointer" disabled={path.length === 1 && !running} onClick={() => { stop(); setWalk(ORIGIN) }}>
          <RotateCcw aria-hidden="true" /> Al origen
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 sm:items-center">
        <Plot {...VIEW} axes={false} ratio={0.75} min={235} max={330} label={`Esquina ${spot(here)}`}>
          {(box) => {
            const scale = squared(box, [-2.1, 7.2], [-0.9, 6])
            return (
              <>
                <Land scale={scale} points={REGION} />
                <Axes scale={scale} ticks={false} />
                {zeros.map((j) => {
                  const [from, to] = CORNERS.filter((corner) => corner.zeros.includes(j)).map(({ at }) => at)
                  return !moving && <Segment key={j} scale={scale} from={from} to={to} width={4} className={BLUE} />
                })}
                {WALLS.map(({ at, shift, anchor }, j) => <Tag key={j} scale={scale} at={at} shift={shift} anchor={anchor} className={zeros.includes(j) && moving?.entering !== j ? "fill-blue-700 font-semibold dark:fill-blue-400" : "fill-muted-foreground"}>{`${NAMES[j]} = 0`}</Tag>)}
                {[...path, here].slice(1).map((to, i) => <Segment key={i} scale={scale} from={path[i]} to={to} width={4} className={ORANGE} />)}
                {CORNERS.map(({ at }, i) => <Dot key={i} scale={scale} at={at} r={4.5} className="fill-blue-600 dark:fill-blue-400" />)}
                <Dot scale={scale} at={here} r={8} className={best && !moving ? "fill-emerald-600" : "fill-orange-500"} />
              </>
            )
          }}
        </Plot>
        <div role="table" aria-label="Valor de cada variable" className="space-y-2 text-sm tabular-nums">
          {values.map((value, j) => {
            const zero = zeros.includes(j) && moving?.entering !== j
            return (
              <div key={j} role="row" className="grid grid-cols-[1.25rem_1fr_2.25rem_4.25rem] items-center gap-1.5">
                <span role="rowheader" className="font-medium">{NAMES[j]}</span>
                <span role="cell" aria-hidden="true" className="h-3 overflow-hidden rounded-sm bg-muted">
                  <span className={cn("block h-full rounded-sm", moving?.entering === j ? "bg-orange-500" : "bg-blue-500")} style={{ width: `${(Math.max(value, 0) / FULL_BAR) * 100}%` }} />
                </span>
                <span role="cell" className="text-right font-semibold">{say(value)}</span>
                <span role="cell" className={zero ? "text-muted-foreground" : moving?.entering === j ? "text-orange-700 dark:text-orange-400" : "text-blue-700 dark:text-blue-400"}>{zero ? "a cero" : moving?.entering === j ? "entra" : "en la base"}</span>
              </div>
            )
          })}
          <div className="border-t pt-2 font-semibold">z = {say(valueOf(c, here))}</div>
        </div>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map(({ j, rate }, i) => (
          <Button key={i} type="button" size="sm" variant={rate < 0 ? "default" : "outline"} className="cursor-pointer tabular-nums" disabled={running} onClick={() => release(j)}>
            Subir {NAMES[j]}: {rateText(rate)}
          </Button>
        ))}
      </div>
      <StepNotes
        index={moving ? 1 : best ? 4 : last > 0 ? 3 : path.length > 1 ? 2 : 0}
        steps={[
          { title: "Una pared es una variable a cero; una esquina, dos", note: "Estás en el origen. Elige qué variable sueltas: caminarás por una arista." },
          { title: "La que sueltas sube y las de la base se ajustan", note: "El paso termina cuando una de ellas llega a 0. Esa es la que sale de la base." },
          { title: "Una ha entrado en la base y otra ha salido", note: "Estás en la esquina de al lado. Todavía queda una variable que hace bajar z." },
          { title: "Por ahí z ha subido", note: "Se puede caminar por cualquier arista, pero el símplex solo suelta variables que hacen bajar z." },
          { title: "Ninguna de las dos hace bajar z: es el óptimo", note: "No hace falta mirar más esquinas. Si las aristas que salen de aquí empeoran, todo lo demás también." },
        ]}
      />
    </AnimationFrame>
  )
}

type OddId = "empate" | "fondo" | "vacia"
const ODD: { value: OddId; text: string }[] = [{ value: "empate", text: "Empate" }, { value: "fondo", text: "Sin fin" }, { value: "vacia", text: "Vacía" }]
const START: Record<OddId, number> = { empate: 2, fondo: 0.15, vacia: 4 }
const TIP = 7 / 3
const LEVEL: Vec = [-1, -1]
// Los tres casos raros de los apuntes: una arista entera de óptimos, una región que no se acaba y una región vacía.
export function OddCases() {
  const [id, setId] = useState<OddId>("empate")
  const [raw, setRaw] = useState(START.empate)
  const value = id === "empate" && Math.abs(raw - 6) < 0.15 ? 6 : id === "vacia" && Math.abs(raw - TIP) < 0.03 ? TIP : raw
  // En el caso sin fin, el dibujo se aleja al mismo paso que la recta.
  const far = 400 * value ** 2
  const size = id === "fondo" ? 9 + 1.1 * Math.max(0, (far - 12) / 2.5) : 0
  const view: { x: Range; y: Range } = id === "empate" ? VIEW : id === "vacia" ? { x: [-1, 8.4], y: [-0.8, 5.4] } : { x: [-0.12 * size, size], y: [-0.1 * size, 0.62 * size] }
  const both = regionOf([...WEDGE, above(value)], FULL)
  const label = { empate: `−x₁ − x₂ = ${fractionText(-value)}`, fondo: `−x₁ − 3x₂ = ${format(-far, 0)}`, vacia: `x₂ ≥ ${value === TIP ? "7/3" : format(value)}` }[id]
  return (
    <AnimationFrame title="Cuando no hay una esquina ganadora">
      <Choices label="Caso" options={ODD} value={id} onChange={(next) => { setId(next); setRaw(START[next]) }} />
      <Plot {...view} axes={false} ratio={0.6} min={250} max={360} label={label}>
        {(box) => {
          const scale = squared(box, view.x, view.y)
          const open = regionOf(OPEN_ROWS, [size * 4, size * 4])
          return (
            <>
              {id === "empate" && <Land scale={scale} points={REGION} />}
              {id === "fondo" && <Land scale={scale} points={open} />}
              {id === "vacia" && (
                <>
                  <Land scale={scale} points={regionOf(WEDGE, FULL)} />
                  <Area scale={scale} points={regionOf([above(value)], FULL)} className="fill-orange-500/15" />
                  <Area scale={scale} points={both} className="fill-emerald-500/50" />
                </>
              )}
              <Axes scale={scale} />
              {id === "empate" && <Pushed scale={scale} region={REGION} rows={rows} cost={LEVEL} z={-value} tone={value > 6 ? RED : value === 6 ? GREEN : ORANGE} />}
              {id === "fondo" && <Pushed scale={scale} region={open} rows={OPEN_ROWS} cost={c} z={-far} tone={ORANGE} />}
              {id === "vacia" && <Line scale={scale} a={[0, 1]} b={value} className={ORANGE} />}
              {id === "vacia" && value === TIP && <Dot scale={scale} at={[8 / 3, TIP]} r={8} className="fill-emerald-600" />}
            </>
          )
        }}
      </Plot>
      <Slider label={label} value={raw} range={{ empate: [0, 8], fondo: [0, 1], vacia: [0, 4] }[id] as Range} step={{ empate: 0.1, fondo: 0.01, vacia: 0.05 }[id]} onChange={setRaw} />
      <StepNotes
        index={id === "empate" ? (value > 6 ? 2 : value === 6 ? 1 : 0) : id === "fondo" ? 3 : value > TIP ? 4 : value === TIP ? 5 : 6}
        steps={[
          { title: "Ahora la recta es paralela a una pared", note: "Es la misma región, pero se minimiza −x₁ − x₂. Empuja y mira cómo llega." },
          { title: "Llega a toda la arista a la vez", note: "Hay infinitas soluciones, todas con z = −6. Entre ellas siguen estando las dos esquinas." },
          { title: "Te has salido", note: "La recta se ha despegado de toda la arista a la vez." },
          { title: "La recta no se despega nunca", note: "He quitado x₁ + x₂ ≤ 6 y ya nada la frena. Fíjate en los números de los ejes: z baja sin fin." },
          { title: "No hay ningún punto permitido", note: "La zona azul cumple dos restricciones y la naranja, la tercera. No se tocan. Baja lo que se exige a x₂." },
          { title: "Un único punto: (8/3, 7/3)", note: "Es lo más alto que llega la zona azul. Con cualquier exigencia mayor no hay solución." },
          { title: "Ya hay región factible", note: "Lo verde cumple las tres restricciones a la vez." },
        ]}
      />
    </AnimationFrame>
  )
}
