"use client"

import { useMemo, useState } from "react"
import { alternating, groups, partialSums, rearrange, SERIES } from "@/lib/animations/analysis2"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, format, pathOf, Plot, Readout, TimeControl, useClock, type Range } from "./plot"

const MOST = 300
const APART = 60
const SUMS = SERIES.map(({ term }) => partialSums(term, MOST))
const LOOKS = [
  { fill: "fill-blue-500/70", text: "exact" },
  { fill: "fill-emerald-500/70", text: "ok" },
  { fill: "fill-orange-500/75", text: "moving" },
] as const
// Los sumandos de tres series, uno detrás de otro, con el mismo n.
export function ThreeSums() {
  const clock = useClock(1, 9, 0.28)
  const n = Math.round(MOST ** clock.t)
  return (
    <AnimationFrame title="Tres sumas a la vez">
      <Plot x={[0, 6.7]} y={[0, 3.55]} axes={false} ratio={0.44} min={230} max={290} label={`Con ${n} sumandos: ${SERIES.map(({ name }, i) => `${name} suma ${format(SUMS[i][n])}`).join(", ")}`}>
        {(scale) => (
          <>
            {[1, 2, 3, 4, 5, 6].map((mark) => (
              <g key={mark}>
                <line x1={scale.px(mark)} x2={scale.px(mark)} y1={0} y2={scale.py(0.34)} className="stroke-border" />
                <text x={scale.px(mark)} y={scale.height - 7} textAnchor="middle" fontSize={12} className="fill-muted-foreground">{mark}</text>
              </g>
            ))}
            {SERIES.map(({ name, sum }, i) => {
              const row = 2.5 - i
              const [top, height] = [scale.py(row + 0.42), scale.py(row) - scale.py(row + 0.42)]
              const single = Math.min(n, APART)
              return (
                <g key={name}>
                  <text x={6} y={top - 6} fontSize={13} className="fill-foreground">{name}</text>
                  {SUMS[i].slice(0, single).map((from, k) => <rect key={k} x={scale.px(from)} width={Math.max(scale.px(SUMS[i][k + 1]) - scale.px(from), 0)} y={top} height={height} className={`${LOOKS[i].fill} ${k % 2 ? "opacity-60" : ""}`} />)}
                  {n > single && <rect x={scale.px(SUMS[i][single])} width={scale.px(SUMS[i][n]) - scale.px(SUMS[i][single])} y={top} height={height} className={`${LOOKS[i].fill} opacity-80`} />}
                  {Number.isFinite(sum) && <line x1={scale.px(sum)} x2={scale.px(sum)} y1={top - 8} y2={top + height + 6} strokeWidth={2.5} strokeDasharray="5 3" className="stroke-foreground" />}
                </g>
              )
            })}
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Sumar" label={() => `n = ${n}`} />
      <Readout items={SERIES.map(({ name }, i) => ({ label: `${name}:`, value: format(SUMS[i][n], 3), tone: LOOKS[i].text }))} />
      <p className="text-sm text-muted-foreground">Cada trozo es un sumando. Las rayas discontinuas son las sumas de las dos primeras, 1 y π²/6 ≈ 1,645. La tercera no tiene raya.</p>
    </AnimationFrame>
  )
}

const ROWS = 6
const GROUPED = { armonica: groups("armonica", ROWS), cuadrados: groups("cuadrados", ROWS) }
const names = (id: "armonica" | "cuadrados", k: number) => {
  const first = id === "armonica" ? 2 ** k + 1 : 2 ** k
  const last = first + 2 ** k - 1
  const name = (n: number) => (id === "armonica" ? `1/${n}` : `1/${n}²`)
  return first === last ? name(first) : last === first + 1 ? `${name(first)} + ${name(last)}` : `${name(first)} + … + ${name(last)}`
}
// Los sumandos en grupos de 1, 2, 4, 8…, recortados o estirados hasta que todos los del grupo son iguales.
export function DoublingGroups() {
  const [id, setId] = useState<"armonica" | "cuadrados">("armonica")
  const clock = useClock(1, 2.5)
  const cut = id === "armonica"
  const edge = cut ? 0.82 : 1.06
  return (
    <AnimationFrame title="Grupos de 1, 2, 4, 8… sumandos">
      <Choices<"armonica" | "cuadrados"> label="Serie" options={[{ value: "armonica", text: "1/n" }, { value: "cuadrados", text: "1/n²" }]} value={id} onChange={(next) => { setId(next); clock.set(0) }} />
      <Plot x={[0, edge]} y={[0, ROWS]} axes={false} ratio={0.62} min={290} max={350} label={cut ? "Cada grupo de la armónica llega a 1/2" : "El grupo k de 1/n² no pasa de 1/2 elevado a k"}>
        {(scale) => (
          <>
            {GROUPED[id].map(({ terms, bound }, k) => {
              const top = scale.py(ROWS - k - 0.42)
              const height = scale.py(0) - scale.py(0.5)
              const widths = terms.map((term) => term + (bound - term) * clock.t)
              const goal = cut ? 0.5 : 2 ** -k
              return (
                <g key={k}>
                  <text x={cut || k < 2 ? 6 : scale.px(0.45)} y={cut || k < 2 ? top - 5 : top + height / 2 + 4} fontSize={12} className="fill-muted-foreground">{names(id, k)}</text>
                  {widths.map((width, i) => <rect key={i} x={scale.px(widths.slice(0, i).reduce((sum, value) => sum + value, 0))} width={scale.px(width)} y={top} height={height} className={`fill-orange-500 ${i % 2 ? "opacity-50" : "opacity-75"}`} />)}
                  <line x1={scale.px(goal)} x2={scale.px(goal)} y1={top - 3} y2={top + height + 3} strokeWidth={3} className="stroke-blue-600 dark:stroke-blue-400" />
                  <text x={scale.px(goal) + 7} y={top - 5} fontSize={12} className="fill-blue-700 dark:fill-blue-400">{cut || k === 1 ? "1/2" : k === 0 ? "" : `1/${2 ** k}`}</text>
                </g>
              )
            })}
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Igualar" label={() => (cut ? "Recortarlos al menor" : "Estirarlos al mayor")} />
      <StepNotes
        index={cut ? 0 : 1}
        steps={[
          { title: "Cada grupo aporta 1/2, y hay infinitos grupos", note: "Hasta recortados llegan a 1/2. Así que 1 + 1/2 + 1/2 + 1/2 + … se queda corto, y ya pasa de cualquier número." },
          { title: "Cada grupo aporta la mitad que el anterior", note: "Aun estirados no pasan de 1, 1/2, 1/4, 1/8… Todo junto cabe en 2, por muchos sumandos que pongas." },
        ]}
      />
    </AnimationFrame>
  )
}

const LONG = 90
const NATURAL = alternating(LONG)
const AIM: Range = [-0.9, 1.9]
const written = (n: number, i: number) => `${n < 0 ? (i ? " − " : "−") : i ? " + " : ""}${Math.abs(n) === 1 ? "1" : `1/${Math.abs(n)}`}`
// La armónica alternada, reordenada para que sume lo que se elija.
export function ReorderToTarget() {
  const [target, setTarget] = useState(1.4)
  const clock = useClock(LONG, 8, LONG)
  const n = Math.max(1, Math.round(clock.t))
  const steps = useMemo(() => rearrange(target, LONG), [target])
  const from = (path: { sum: number }[], until: number) => [{ x: 0, y: 0 }, ...path.slice(0, until).map(({ sum }, i) => ({ x: i + 1, y: sum }))]
  const positive = steps.slice(0, n).filter((step) => step.n > 0).length
  return (
    <AnimationFrame title="Elige cuánto quieres que sume">
      <Plot x={[0, LONG + 7]} y={[-1.1, 2.1]} ratio={0.5} min={240} max={330} label={`Tras ${n} sumandos la suma reordenada vale ${format(steps[n - 1].sum, 3)}; el objetivo es ${format(target)}`}>
        {(scale) => (
          <>
            {[-1, 1, 2].map((mark) => <text key={mark} x={6} y={scale.py(mark) + 4} fontSize={12} className="fill-muted-foreground">{format(mark, 0)}</text>)}
            <path d={pathOf(from(NATURAL, n), scale)} fill="none" strokeWidth={1.5} className="stroke-foreground/40" />
            <line x1={0} x2={scale.width} y1={scale.py(target)} y2={scale.py(target)} strokeWidth={2} strokeDasharray="7 5" className="stroke-blue-600 dark:stroke-blue-400" />
            <path d={pathOf(from(steps, n), scale)} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-orange-500" />
            <DragPoint scale={scale} at={[LONG + 3.5, target]} axis="y" within={{ x: [0, LONG], y: AIM }} step={0.05} label="Lo que tiene que sumar" className="fill-blue-600" onMove={([, y]) => setTarget(y)} />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Sumar" label={() => (n === 1 ? "1 sumando" : `${n} sumandos`)} />
      <p className="overflow-hidden text-sm text-ellipsis whitespace-nowrap tabular-nums">{steps.slice(0, 12).map((step, i) => written(step.n, i)).join("")} …</p>
      <Readout items={[{ label: "Suma:", value: format(steps[n - 1].sum, 3), tone: "moving" }, { label: "Objetivo:", value: format(target), tone: "exact" }]} />
      <Readout items={[{ label: "Positivos usados:", value: positive }, { label: "Negativos:", value: n - positive }]} />
      <p className="text-sm text-muted-foreground">Arrastra el punto azul. En gris, los mismos sumandos en su orden de siempre, que van a ln 2 ≈ 0,693.</p>
    </AnimationFrame>
  )
}
