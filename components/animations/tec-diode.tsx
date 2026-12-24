"use client"

import { useRef, useState, type ReactNode } from "react"
import { Pause, Play } from "lucide-react"
import { Stepper } from "@/components/tools/stepper"
import { Button } from "@/components/ui/button"
import { useElementWidth } from "@/hooks/use-element-width"
import { barrierAt, canJump, depletionAt, drift, ELECTRONS, firstElectrons, floorAt, jumpers, LED, ledCurrent, MODELS, regulated, SILICON, wobble, ZENER, ZENER_TIME, zenerState, type ModelName } from "@/lib/animations/electronics"
import { formatSI } from "@/lib/tools/electronics/si"
import { shockley } from "@/lib/tools/electronics/diode"
import { cn } from "@/lib/utils"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, pathOf, Plot, sample, Slider, useAnimation, type Range } from "./plot"

const MOVE = "transition-[transform,opacity] duration-700 ease-in-out motion-reduce:transition-none"

export function Stats({ items }: { items: { label: string; value: ReactNode; className?: string }[] }) {
  return (
    <dl className="grid auto-cols-fr grid-flow-col gap-2 text-center text-sm">
      {items.map(({ label, value, className }) => (
        <div key={label} className="rounded-lg border bg-background px-1 py-1.5">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd className={cn("font-semibold tabular-nums", className)}>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

const [COLS, ROWS, CELL_H] = [4, 3, 46]
// Las dos piezas se juntan: los vecinos se emparejan y quedan las impurezas cargadas, que son la barrera.
export function JunctionForms() {
  const [step, setStep] = useState(0)
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const gap = 26
  const cell = (width - gap - 12) / (2 * COLS)
  const middle = width / 2
  const top = 30
  const height = top + ROWS * CELL_H + 12
  const cells = Array.from({ length: COLS * ROWS }, (_, i) => ({ depth: i % COLS, y: top + (Math.floor(i / COLS) + 0.5) * CELL_H }))
  const bare = (depth: number) => depth === 0 && step >= 2
  const side = (sign: "−" | "+") => {
    const out = sign === "−" ? -1 : 1
    return (
      <g style={{ transform: `translateX(${step ? 0 : (out * gap) / 2}px)` }} className={MOVE}>
        <rect x={out < 0 ? middle - COLS * cell : middle} y={top} width={COLS * cell} height={ROWS * CELL_H} className={out < 0 ? "fill-blue-500/10 stroke-blue-500/40" : "fill-orange-500/10 stroke-orange-500/40"} />
        <text x={middle + (out * COLS * cell) / 2} y={18} textAnchor="middle" fontSize={13} className="fill-foreground font-semibold">{out < 0 ? "Material P" : "Material N"}</text>
        {cells.map(({ depth, y }, i) => {
          const x = middle + out * (depth + 0.5) * cell
          return (
            <g key={i}>
              <circle cx={x} cy={y + 4} r={9} strokeWidth={1.5} className={cn("transition-colors duration-500", bare(depth) ? (out < 0 ? "fill-blue-600 stroke-blue-600" : "fill-orange-600 stroke-orange-600") : "fill-background stroke-muted-foreground/50")} />
              <text x={x} y={y + 8.5} textAnchor="middle" fontSize={14} className={cn("font-bold", bare(depth) ? "fill-white" : "fill-muted-foreground")}>{sign}</text>
            </g>
          )
        })}
        {out < 0 && cells.map(({ depth, y }, i) => <circle key={i} cx={middle - (depth + 0.5) * cell + 11} cy={y - 10} r={5} strokeWidth={2} className={cn(MOVE, "fill-background stroke-blue-500", bare(depth) && "opacity-0")} />)}
      </g>
    )
  }
  return (
    <AnimationFrame title="Qué pasa al juntar P y N">
      <div className="rounded-lg border bg-background"><div ref={ref} className="min-w-0 overflow-hidden">
        <svg width={width} height={height} role="img" aria-label="Una pieza de material P, con huecos, y otra de material N, con electrones" className="block">
          {side("−")}
          {side("+")}
          {cells.map(({ depth, y }, i) => {
            const jumps = depth === 0 && step >= 1
            const x = middle + (depth + 0.5) * cell + 11
            return <circle key={i} cx={x} cy={y - 10} r={5} style={{ transform: `translateX(${jumps ? -cell : step ? 0 : gap / 2}px)` }} className={cn(MOVE, "fill-orange-500", bare(depth) && "opacity-0")} />
          })}
          <g className={cn("transition-opacity duration-500", step === 3 ? "opacity-100" : "opacity-0")}>
            <path d={`M${middle + cell} ${top + CELL_H + 1}H${middle - cell + 4}m9 -6l-9 6l9 6`} fill="none" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" className="stroke-emerald-500" />
          </g>
        </svg>
      </div></div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span><span aria-hidden="true" className="mr-1.5 inline-block size-2.5 rounded-full bg-orange-500" />electrón</span>
        <span><span aria-hidden="true" className="mr-1.5 inline-block size-2.5 rounded-full border-2 border-blue-500" />hueco</span>
        <span><span aria-hidden="true" className="mr-1 text-sm leading-none">⊕ ⊖</span>impureza, no se mueve</span>
      </div>
      <Stepper count={4} index={step} onChange={setStep} intervalMs={1900} />
      <StepNotes
        index={step}
        steps={[
          { title: "Dos trozos de silicio, cada uno neutro", note: "En el N sobran electrones y en el P faltan: hay huecos. Cada carga libre tiene al lado una impureza con la carga contraria." },
          { title: "Los vecinos se emparejan", note: "Junto a la frontera, los electrones de la N caen en los huecos de la P, que están a un paso." },
          { title: "En el centro ya no queda nadie libre", note: "Solo están las impurezas, que no se mueven y ahora no tienen quien las compense: negativas en la P y positivas en la N." },
          { title: "Y esas cargas frenan a los siguientes", note: "Aparece un campo eléctrico, de la N a la P. A cada electrón que intenta cruzar lo devuelve a su sitio. Eso es la barrera." },
        ]}
      />
    </AnimationFrame>
  )
}

const [STRIP, HILL, SCALE] = [40, 212, 145]
// La barrera como una cuesta: la tensión la baja o la sube, y solo cruzan los electrones con energía de sobra.
export function BarrierHill() {
  const [voltage, setVoltage] = useState(0.55)
  const [electrons, setElectrons] = useState(firstElectrons)
  const [crossed, setCrossed] = useState(0)
  const live = useRef({ electrons, crossed: 0, voltage })
  const { run, stop, running } = useAnimation()
  const [ref, width] = useElementWidth<HTMLDivElement>()
  const start = () => {
    let last = 0
    live.current.crossed = 0
    run(20000, (progress) => {
      const now = live.current
      const next = drift(now.electrons, now.voltage, Math.min((progress - last) * 6, 0.02))
      last = progress
      live.current = { ...now, electrons: next.electrons, crossed: now.crossed + next.crossed }
      setElectrons(next.electrons)
      setCrossed(live.current.crossed)
    })
  }
  const change = (value: number) => {
    live.current.voltage = value
    setVoltage(value)
    if (!running) start()
  }
  const able = jumpers(voltage)
  const half = depletionAt(voltage) / 2
  const [left, right] = [(0.5 - half) * width, (0.5 + half) * width]
  const y = (energy: number) => STRIP + HILL - 12 - energy * SCALE
  const f = (value: number) => value.toFixed(1)
  const floor = `M0 ${f(y(barrierAt(voltage)))}H${f(left)}L${f(right)} ${f(y(0))}H${f(width)}`
  return (
    <AnimationFrame title="Baja la barrera y verás quién cruza">
      <div className="rounded-lg border bg-background"><div ref={ref} className="min-w-0 overflow-hidden">
        <svg width={width} height={STRIP + HILL} role="img" aria-label={`Con ${format(voltage)} voltios, ${able} de ${ELECTRONS} electrones pueden saltar la barrera`} className="block">
          <rect width={f(left)} height={STRIP - 8} className="fill-blue-500/20" />
          <rect x={f(right)} width={f(width - right)} height={STRIP - 8} className="fill-orange-500/20" />
          <text x={f(left / 2)} y={21} textAnchor="middle" fontSize={13} className="fill-foreground font-semibold">P</text>
          <text x={f((right + width) / 2)} y={21} textAnchor="middle" fontSize={13} className="fill-foreground font-semibold">N</text>
          <text x={f((left + width / 2) / 2)} y={21} textAnchor="middle" fontSize={14} className="fill-blue-700 font-bold dark:fill-blue-400">−</text>
          <text x={f((right + width / 2) / 2)} y={21} textAnchor="middle" fontSize={14} className="fill-orange-700 font-bold dark:fill-orange-400">+</text>
          <path d={`${floor}V${STRIP + HILL}H0Z`} className="fill-muted" />
          <path d={floor} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-foreground/70" />
          {electrons.map((electron, i) => (
            <circle key={i} cx={f(electron.x * width)} cy={f(y(Math.max(electron.energy, floorAt(electron.x, voltage))) - 5)} r={4.5} className={canJump(electron, voltage) ? "fill-orange-500" : "fill-muted-foreground/60"} />
          ))}
        </svg>
      </div></div>
      <Slider label={<>Tensión, con el + en la P: <strong>{format(voltage)} V</strong></>} value={voltage} range={[-0.5, 0.7]} step={0.01} onChange={change} />
      <Stats
        items={[
          { label: "Barrera", value: `${format(barrierAt(voltage))} V` },
          { label: "Pueden saltarla", value: `${able} de ${ELECTRONS}`, className: able ? "text-orange-700 dark:text-orange-400" : "" },
          { label: "Han cruzado", value: crossed },
        ]}
      />
      <Button type="button" size="sm" className="w-44 cursor-pointer" onClick={() => (running ? stop() : start())}>
        {running ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        {running ? "Para" : "Mueve los electrones"}
      </Button>
      <StepNotes
        index={voltage < 0 ? 0 : !able ? 1 : able < 4 ? 2 : 3}
        steps={[
          { title: "Al revés, la barrera crece", note: "Con el + en la N no cruza nadie, y cuanta más tensión pongas, más alta será la cuesta. Es la polarización inversa." },
          { title: "Todavía nadie llega arriba", note: "La tensión ya baja la barrera, pero sigue por encima del electrón que más energía tiene." },
          { title: "Empiezan a saltar los que más energía tienen", note: "Son pocos. Baja la barrera un poco más y fíjate en cuántos se suman de golpe." },
          { title: "Pasan muchos: el diodo conduce", note: "Abajo hay muchos más electrones que arriba. Por eso cada centésima de voltio suma más que la anterior." },
        ]}
      />
    </AnimationFrame>
  )
}

const [V_RANGE, I_RANGE]: Range[] = [[-1, 1], [-14, 112]]
const milliamps = (v: number) => shockley(v, SILICON.is, SILICON.n, SILICON.temperature) * 1000
const LINES: Record<ModelName, { text: string; points: [number, number][]; title: string; note: string }> = {
  ideal: { text: "Ideal", points: [[-1, 0], [0, 0], [0, 200]], title: "Ideal: un interruptor", note: "Abierto en inversa y cerrado en directa. Con 10 V y 100 Ω, a la salida llegan 10 V. La curva real da 9,30 V." },
  practical: { text: "Con 0,7 V", points: [[-1, 0], [0.7, 0], [0.7, 200]], title: "Un interruptor que se queda 0,7 V", note: "Con 10 V y 100 Ω da 9,30 V, igual que la curva real. Es el que más se usa." },
  third: { text: "Con 0,7 V y R", points: [[-1, 0], [0.7, 0], [0.7 + 0.2 * 0.23, 200]], title: "Además, una resistencia pequeña", note: "La subida se inclina un poco: son 0,23 Ω. Con 10 V y 100 Ω da 9,28 V, y casi nunca compensa." },
}
const curve = sample(milliamps, [-1, 0.75], 350)
// La curva real, que se dibuja con la tensión, y encima el modelo que se elija.
export function DiodeCurve() {
  const [voltage, setVoltage] = useState(0.6)
  const [model, setModel] = useState<ModelName>("practical")
  const current = milliamps(voltage)
  return (
    <AnimationFrame title="La curva real y tres maneras de simplificarla">
      <Choices label="Modelo" options={(Object.keys(LINES) as ModelName[]).map((id) => ({ id, text: LINES[id].text }))} value={model} onChange={setModel} />
      <Plot x={V_RANGE} y={I_RANGE} label={`Curva del diodo: con ${format(voltage)} voltios pasan ${format(current, 1)} miliamperios`} xName="V" yName="I (mA)" min={230}>
        {(scale) => (
          <>
            {[50, 100].map((value) => (
              <g key={value}>
                <line x1={scale.px(0)} x2={scale.width} y1={scale.py(value)} y2={scale.py(value)} strokeDasharray="2 5" className="stroke-border" />
                <text x={scale.px(0) - 6} y={scale.py(value) + 4} textAnchor="end" fontSize={11} className="fill-muted-foreground">{value}</text>
              </g>
            ))}
            {[-0.5, 0.7].map((value) => (
              <g key={value}>
                <line x1={scale.px(value)} x2={scale.px(value)} y1={scale.py(0) - 3} y2={scale.py(0) + 3} className="stroke-muted-foreground" />
                <text x={scale.px(value)} y={scale.py(0) + 15} textAnchor="middle" fontSize={11} className="fill-muted-foreground">{format(value, 1)}</text>
              </g>
            ))}
            <path d={pathOf(curve, scale)} fill="none" strokeWidth={2} className="stroke-blue-500/25" />
            <path d={pathOf(LINES[model].points.map(([x, y]) => ({ x, y })), scale)} fill="none" strokeWidth={2.5} strokeDasharray="7 5" className="stroke-orange-500" />
            <path d={pathOf([...curve.filter(({ x }) => x < voltage), { x: voltage, y: current }], scale)} fill="none" strokeWidth={3} className="stroke-blue-500" />
            <circle cx={scale.px(voltage)} cy={scale.py(current)} r={6} strokeWidth={2} className="fill-blue-500 stroke-background" />
          </>
        )}
      </Plot>
      <Slider label={<>Tensión en el diodo: <strong>{format(voltage)} V</strong></>} value={voltage} range={[-1, 0.7]} step={0.01} onChange={setVoltage} />
      <Stats items={[{ label: "Corriente real", value: formatSI(current / 1000, "A", 2), className: "text-blue-700 dark:text-blue-400" }, { label: "Según el modelo", value: model === "ideal" ? (voltage < 0 ? "nada" : "la que haga falta") : voltage < 0.7 ? "nada" : "la que haga falta", className: "text-orange-700 dark:text-orange-400" }]} />
      <StepNotes index={Object.keys(LINES).indexOf(model)} steps={Object.values(LINES)} />
    </AnimationFrame>
  )
}

type Family = "led" | "zener"
// La misma unión con dos oficios: dar luz en directa y clavar la tensión en inversa.
export function DiodeFamily() {
  const [family, setFamily] = useState<Family>("led")
  const [led, setLed] = useState(3.5)
  const [mean, setMean] = useState(6.2)
  const current = ledCurrent(led)
  const glow = Math.min(current / LED.nominal, 1.6)
  const state = zenerState(mean)
  const index = family === "led" ? (led < 0 ? 0 : !current ? 1 : current > LED.nominal + 1e-9 ? 3 : 2) : { corte: 4, "a medias": 5, regula: 6 }[state]
  const input = (t: number) => wobble(mean, t)
  return (
    <AnimationFrame title="La misma unión, dos oficios">
      <Choices label="Diodo" options={[{ id: "led", text: "LED" }, { id: "zener", text: "Zener" }]} value={family} onChange={setFamily} />
      {family === "led" ? (
        <Plot x={[0, 1]} y={[0, 1]} axes={false} min={230} max={280} label={`Un LED por el que pasan ${format(current * 1000, 1)} miliamperios`}>
          {({ width, height }) => {
            const [l, r, t, b] = [Math.max(width * 0.2, 62), width - Math.max(width * 0.24, 76), 40, height - 40]
            const cy = (t + b) / 2
            const color = current > LED.nominal + 1e-9 ? "red" : "orange"
            return (
              <g fill="none" strokeWidth={2} strokeLinejoin="round" className="stroke-foreground/70">
                {[70, 52, 36].map((radius) => <circle key={radius} cx={r} cy={cy} r={radius} opacity={(glow * 0.22).toFixed(3)} className={cn("stroke-none", color === "red" ? "fill-red-500" : "fill-orange-400")} />)}
                <path d={`M${l} ${cy - 8}V${t}H${(l + r) / 2 - 30}l5 -8l10 16l10 -16l10 16l10 -16l10 16l5 -8H${r}V${cy - 14}M${r} ${cy + 14}V${b}H${l}V${cy + 8}`} />
                <path d={`M${l - (led < 0 ? 9 : 18)} ${cy - 8}h${led < 0 ? 18 : 36}M${l - (led < 0 ? 18 : 9)} ${cy + 8}h${led < 0 ? 36 : 18}`} strokeWidth={3} />
                <path d={`M${r - 16} ${cy - 14}h32l-16 28ZM${r - 16} ${cy + 14}h32`} className={cn(current ? (color === "red" ? "fill-red-500 stroke-red-600" : "fill-orange-400 stroke-orange-600") : "fill-background stroke-foreground/70")} />
                {current > 0 && <path d={`M${r - 32} ${t}h14m-6 -6l6 6l-6 6`} strokeWidth={3} strokeLinecap="round" className={color === "red" ? "stroke-red-500" : "stroke-orange-500"} />}
                <g className="fill-foreground stroke-none" fontSize={13}>
                  <text x={l - 24} y={cy + 5} textAnchor="end" className="font-semibold tabular-nums">{format(led, 1)} V</text>
                  <text x={(l + r) / 2} y={t + 26} textAnchor="middle">{LED.resistance} Ω</text>
                  <text x={r + 24} y={cy + 5}>LED</text>
                </g>
              </g>
            )
          }}
        </Plot>
      ) : (
        <Plot x={[0, ZENER_TIME]} y={[-1, 11]} min={230} max={280} xName="tiempo" yName="V" label={`La entrada tiembla alrededor de ${format(mean, 1)} voltios y el Zener ${state}`}>
          {(scale) => (
            <>
              <line x1={0} x2={scale.width} y1={scale.py(ZENER.voltage)} y2={scale.py(ZENER.voltage)} strokeDasharray="4 5" className="stroke-emerald-500" />
              <text x={8} y={scale.height - 6} fontSize={12} className="fill-emerald-700 dark:fill-emerald-400">En verde, {format(ZENER.voltage, 1)} V</text>
              <path d={pathOf(sample(input, [0, ZENER_TIME]), scale)} fill="none" strokeWidth={2} className="stroke-blue-500" />
              <path d={pathOf(sample((t) => regulated(input(t)).vo, [0, ZENER_TIME]), scale)} fill="none" strokeWidth={3.5} className="stroke-orange-500" />
            </>
          )}
        </Plot>
      )}
      {family === "led" ? (
        <Slider label={<>Fuente: <strong>{format(led, 1)} V</strong> · corriente: <strong className={index === 3 ? "text-red-700 dark:text-red-400" : ""}>{format(current * 1000, 1)} mA</strong></>} value={led} range={[-5, 8]} step={0.1} onChange={setLed} />
      ) : (
        <Slider label={<><span className="text-blue-700 dark:text-blue-400">Entrada</span>: alrededor de <strong>{format(mean, 1)} V</strong> · <span className="text-orange-700 dark:text-orange-400">salida</span></>} value={mean} range={[2, 9.5]} step={0.1} onChange={setMean} />
      )}
      <StepNotes
        index={index}
        steps={[
          { title: "Al revés no pasa corriente, y no hay luz", note: "Es un diodo: con el + en la N se queda cerrado." },
          { title: "Aún no llega a su tensión", note: "Este LED necesita unos 2 V para abrirse. Por debajo no se enciende." },
          { title: "Cada electrón que cae en un hueco da luz", note: "Más corriente, más brillo. Con 5 V pasan los 20 mA para los que está pensado." },
          { title: "✗ Demasiada corriente", note: "Pasa de 20 mA y se puede quemar. La resistencia se calcula para que eso no ocurra." },
          { title: "El Zener todavía no hace nada", note: "A la salida no le llegan 5,1 V, y el temblor de la entrada pasa entero." },
          { title: "Solo recorta las crestas", note: "Cuando a la salida le tocarían más de 5,1 V, el Zener se abre y se lleva lo que sobra." },
          { title: "✓ La salida es una recta", note: "La entrada sigue temblando y la salida no se mueve de 5,1 V. Así se hace un regulador." },
        ]}
      />
    </AnimationFrame>
  )
}
