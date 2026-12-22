"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { covers, fewest, firstCovering, gaps, randomCovering, type Interval } from "@/lib/animations/topology"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, Handle, Plot, Readout, Slider, type Range } from "./plot"

const VIEW: Range = [-0.15, 1.15]
const percent = (x: number) => `${((100 * (x - VIEW[0])) / (VIEW[1] - VIEW[0])).toFixed(2)}%`
const span = ({ low, high }: Interval) => ({ left: percent(low), width: `calc(${percent(high)} - ${percent(low)})` })
const read = (x: number) => format(x)

// Un recubrimiento de [0, 1]: hay que quedarse con los menos intervalos posibles.
export function CoverGame() {
  const [seed, setSeed] = useState(1)
  const [chosen, setChosen] = useState<number[]>([])
  const family = useMemo(() => randomCovering(seed), [seed])
  const best = useMemo(() => fewest(family), [family])
  const holes = gaps(chosen.map((i) => family[i]))
  const done = holes.length === 0
  const perfect = done && chosen.length === best.length
  return (
    <AnimationFrame title="Tapa [0, 1] con los menos posibles">
      <div className="overflow-hidden rounded-lg border bg-background py-2">
        {family.map((item, i) => {
          const on = chosen.includes(i)
          return (
            <button
              key={i}
              type="button"
              aria-pressed={on}
              aria-label={`Intervalo de ${read(item.low)} a ${read(item.high)}`}
              className="group relative block h-7 w-full cursor-pointer outline-none"
              onClick={() => setChosen(on ? chosen.filter((other) => other !== i) : [...chosen, i])}
            >
              <span style={span(item)} className={`absolute inset-y-1.5 rounded-full border-2 group-focus-visible:ring-2 group-focus-visible:ring-ring ${on ? "border-orange-500 bg-orange-500/70" : "border-dashed border-muted-foreground/60 group-hover:border-orange-500"}`} />
            </button>
          )
        })}
        <div className="relative mt-1 h-10" role="img" aria-label={done ? "El intervalo [0, 1] está tapado" : `${holes.length === 1 ? "Queda 1 hueco" : `Quedan ${holes.length} huecos`} en [0, 1]`}>
          <span style={span({ low: 0, high: 1 })} className="absolute top-2 h-2 bg-emerald-500" />
          {holes.map((hole) => <span key={hole.low} style={span(hole)} className="absolute top-2 box-content h-2 min-w-1 bg-red-500" />)}
          {[0, 1].map((x) => <span key={x} style={{ left: percent(x) }} className="absolute top-5 -translate-x-1/2 text-xs tabular-nums text-muted-foreground">{x}</span>)}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setChosen(best)}>Ver una solución</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setChosen([])}>Quitar todos</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => { setSeed(seed + 1); setChosen([]) }}>Otro recubrimiento</Button>
      </div>
      <Readout items={[{ label: "Elegidos:", value: chosen.length, tone: "moving" }, { label: "Se puede con:", value: best.length }, { label: "Tapado:", value: done ? "sí" : "no", tone: done ? "ok" : "bad" }]} />
      <StepNotes
        index={perfect ? 2 : done ? 1 : 0}
        steps={[
          { title: "Quedan huecos", note: "Toca intervalos para elegirlos. Lo rojo está sin tapar. Son abiertos: sus extremos no cuentan." },
          { title: "Tapado, pero sobran", note: "Ya está todo cubierto. Prueba a quitar alguno sin que se abra un hueco." },
          { title: "No se puede con menos", note: "Los demás sobraban. Con cualquier recubrimiento de [0, 1] pasa lo mismo: bastan unos pocos." },
        ]}
      />
    </AnimationFrame>
  )
}

const EXTRA: Interval = { low: -0.05, high: 0.05 }
const SETS = [
  { id: "sin", text: "(0, 1]", title: "Siempre queda un hueco", note: "Los N primeros llegan hasta 1/N y ahí se paran. La lupa se acerca más y más, y enseña siempre lo mismo." },
  { id: "con", text: "[0, 1]", title: "El 0 lo arregla", note: "Ahora alguien tiene que tapar al 0, y ese abierto tapa también un trozo a su derecha. Con N = 21 ya se tocan." },
]
// Los abiertos (1/n, 2) tapan (0, 1] entre todos, pero nunca una cantidad finita.
export function EscapingCover() {
  const [id, setId] = useState("sin")
  const [n, setN] = useState(5)
  const [x, setX] = useState(0.12)
  const withZero = id === "con"
  const family = [...Array.from({ length: n - 1 }, (_, i) => ({ low: 1 / (i + 2), high: 2 })), ...(withZero ? [EXTRA] : [])]
  const whole = withZero && covers(family)
  const needed = firstCovering(x)
  const hit = needed <= n || (withZero && x < EXTRA.high)
  const row = (i: number) => 1 - (0.78 * (i + 1)) / n
  const bars = (view: Range, label: string, handle: boolean) => (
    <Plot x={view} y={[-0.16, 1]} ratio={0.36} min={150} max={230} label={label}>
      {(scale) => {
        const { px, py } = scale
        const right = Math.min(px(1), scale.width)
        const edge = px(1 / n)
        const zero = px(EXTRA.high)
        return (
          <>
            {!whole && <rect x={px(withZero ? EXTRA.high : 0)} width={Math.max(edge - px(withZero ? EXTRA.high : 0), 0)} y={0} height={py(0)} className="fill-red-500/15" />}
            {family.slice(0, n - 1).map(({ low }, i) => (
              <line key={i} x1={px(low)} x2={right} y1={py(row(i))} y2={py(row(i))} strokeWidth={Math.max(Math.min((0.42 * scale.height) / n, 7), 1)} className="stroke-orange-500" />
            ))}
            {withZero && <line x1={Math.max(px(EXTRA.low), 0)} x2={Math.min(zero, scale.width)} y1={py(0.1)} y2={py(0.1)} strokeWidth={7} className="stroke-blue-600 dark:stroke-blue-400" />}
            <line x1={px(0)} x2={right} y1={py(0)} y2={py(0)} strokeWidth={5} className="stroke-emerald-500" />
            {!whole && <line x1={px(withZero ? EXTRA.high : 0)} x2={Math.min(Math.max(edge, px(withZero ? EXTRA.high : 0)), scale.width)} y1={py(0)} y2={py(0)} strokeWidth={5} className="stroke-red-500" />}
            <circle cx={px(0)} cy={py(0)} r={5} strokeWidth={2} className={withZero ? "fill-emerald-500 stroke-emerald-500" : "fill-background stroke-red-500"} />
            <text x={px(0)} y={py(0) + 18} textAnchor="middle" fontSize={12} className="fill-muted-foreground">0</text>
            {edge < scale.width - 20 && edge > px(0) + 24 && <text x={edge} y={py(0) + 18} textAnchor="middle" fontSize={12} className="fill-muted-foreground">1/{n}</text>}
            {handle && <Handle scale={scale} x={x} y={0} value={x} range={[0.02, 1]} step={0.01} label="Punto x" className={hit ? "fill-emerald-600 dark:fill-emerald-400" : "fill-red-600 dark:fill-red-400"} onMove={setX} />}
          </>
        )
      }}
    </Plot>
  )
  return (
    <AnimationFrame title="Un recubrimiento que no se puede recortar">
      <Choices label="Conjunto" options={SETS} value={id} onChange={setId} />
      {bars([-0.08, 1.05], `Los ${n - 1} intervalos (1/n, 2) desde n = 2 hasta ${n}`, true)}
      <Slider label={`Cuántos eliges: hasta n = ${n}`} value={n} range={[2, 60]} step={1} onChange={setN} />
      <div className="mx-auto max-w-md space-y-1 text-center text-sm text-muted-foreground">
        {bars([-0.25 / n, 2.6 / n], `Lupa junto al 0: ${whole ? "sin huecos" : "queda un hueco"}`, false)}
        <p>Con lupa: de 0 a {format(2.6 / n, 3)}</p>
      </div>
      <Readout items={[{ label: "x =", value: format(x) }, { label: "Lo tapa n =", value: needed, tone: hit ? "ok" : "bad" }, { label: "Hueco:", value: whole ? "ninguno" : "sí", tone: whole ? "ok" : "bad" }]} />
      <StepNotes index={withZero ? 1 : 0} steps={SETS} />
    </AnimationFrame>
  )
}
