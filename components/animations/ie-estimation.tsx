"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { COIN, coinLikelihood, FAMILIES, intervals, normals, plausible, POPULATION, relativeLikelihood, TOSSES, type Interval } from "@/lib/animations/inference"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, ease, format, Handle, pathOf, Plot, Readout, sample, Slider, useAnimation, type Range, type Scale } from "./plot"

const CONFIDENCES = [0.8, 0.9, 0.95, 0.99].map((value) => ({ value, text: `${Math.round(value * 100)} %` }))
const ROWS = 100

// Cien muestras, cien intervalos: el parámetro está quieto y lo que baila son los intervalos.
export function ConfidenceIntervals() {
  const [batch, setBatch] = useState(1)
  const [shown, setShown] = useState(ROWS)
  const [n, setN] = useState(16)
  const [confidence, setConfidence] = useState(0.95)
  const { run, running } = useAnimation()
  const samples = useMemo(() => Array.from({ length: batch }, (_, i) => normals(i + 11, ROWS)), [batch])
  const current = intervals(samples[batch - 1], n, confidence).slice(0, shown)
  const hits = current.filter(({ hit }) => hit).length
  const before = intervals(samples.slice(0, -1).flat(), n, confidence).filter(({ hit }) => hit).length
  const total = (batch - 1) * ROWS + shown
  const draw = () => {
    setBatch(batch + 1)
    setShown(0)
    run(2200, (progress) => setShown(Math.round(progress * ROWS)))
  }
  return (
    <AnimationFrame title="Cien muestras, cien intervalos">
      <Choices label="Nivel de confianza" options={CONFIDENCES} value={confidence} onChange={setConfidence} />
      <Plot x={[5.2, 14.8]} y={[0, ROWS + 6]} min={360} max={360} label={`${hits} de ${shown} intervalos contienen a μ`}>
        {(scale) => (
          <>
            <line x1={scale.px(POPULATION.mu)} x2={scale.px(POPULATION.mu)} y1={18} y2={scale.height} strokeWidth={2} className="stroke-blue-500" />
            <text x={scale.px(POPULATION.mu)} y={13} textAnchor="middle" fontSize={13} className="fill-blue-700 dark:fill-blue-400">el valor real, μ = {POPULATION.mu}</text>
            {[true, false].map((hit) => (
              <path
                key={String(hit)}
                d={current.map(({ low, high, hit: contains }, i) => (contains === hit ? `M${scale.px(low).toFixed(1)} ${scale.py(ROWS - i - 0.5).toFixed(1)}H${scale.px(high).toFixed(1)}` : "")).join("")}
                fill="none"
                strokeWidth={hit ? 1.5 : 2.5}
                className={hit ? "stroke-muted-foreground/60" : "stroke-red-500"}
              />
            ))}
          </>
        )}
      </Plot>
      <Button type="button" size="sm" className="cursor-pointer" disabled={running} onClick={draw}>
        Sacar otras 100 muestras
      </Button>
      <Slider label={`Datos en cada muestra: n = ${n}`} value={n} range={[4, 100]} step={1} onChange={setN} />
      <Readout
        items={[
          { label: "Aciertan", value: `${hits} de ${shown}`, tone: "ok" },
          { label: "Fallan", value: shown - hits, tone: "bad" },
          { label: "En total,", value: total ? `${format(((before + hits) / total) * 100, 1)} % de ${total}` : "—" },
        ]}
      />
    </AnimationFrame>
  )
}

const axisLabels = (scale: Scale, values: number[], digits = 0) =>
  values.map((value) => (
    <text key={value} x={scale.px(value)} y={scale.py(0) + 16} textAnchor="middle" fontSize={12} className="fill-muted-foreground">{format(value, digits)}</text>
  ))

// Lo que se ve de verdad: un solo intervalo, y sin la raya de μ.
export function YourInterval() {
  const [seed, setSeed] = useState(1)
  const [revealed, setRevealed] = useState(false)
  const [score, setScore] = useState({ hits: 0, seen: 0 })
  const get = (i: number): { mu: number; interval: Interval } => {
    const [shift, z] = normals(i * 37 + 5, 2)
    const [interval] = intervals([z], 16, 0.95)
    return { mu: POPULATION.mu + shift, interval: { ...interval, low: interval.low + shift, high: interval.high + shift } }
  }
  const { mu, interval } = get(seed)
  const reveal = () => {
    setRevealed(true)
    setScore({ hits: score.hits + (interval.hit ? 1 : 0), seen: score.seen + 1 })
  }
  return (
    <AnimationFrame title="Tu intervalo, y nada más">
      <Plot x={[5, 15]} y={[-0.45, 1]} min={130} max={130} label={revealed ? `μ = ${format(mu)}, ${interval.hit ? "dentro" : "fuera"} del intervalo` : `Intervalo de ${format(interval.low)} a ${format(interval.high)}`}>
        {(scale) => (
          <>
            {axisLabels(scale, [6, 8, 10, 12, 14])}
            {revealed && (
              <>
                <line x1={scale.px(mu)} x2={scale.px(mu)} y1={24} y2={scale.py(0)} strokeWidth={2.5} className="stroke-blue-500" />
                <text x={scale.px(mu)} y={16} textAnchor="middle" fontSize={13} className="fill-blue-700 dark:fill-blue-400">μ</text>
              </>
            )}
            <path d={`M${scale.px(interval.low)} ${scale.py(0.4)}H${scale.px(interval.high)}M${scale.px(interval.low)} ${scale.py(0.52)}V${scale.py(0.28)}M${scale.px(interval.high)} ${scale.py(0.52)}V${scale.py(0.28)}`} strokeWidth={4} strokeLinecap="round" className={!revealed ? "stroke-orange-500" : interval.hit ? "stroke-emerald-500" : "stroke-red-500"} />
          </>
        )}
      </Plot>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" className="cursor-pointer" disabled={revealed} onClick={reveal}>
          Ver dónde estaba μ
        </Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => { setSeed(seed + 1); setRevealed(false) }}>
          Otro estudio
        </Button>
      </div>
      <Readout items={[{ label: "Intervalo:", value: `[${format(interval.low)}; ${format(interval.high)}]`, tone: "moving" }, { label: "Has mirado", value: score.seen }, { label: "Acertaban", value: score.hits, tone: "ok" }]} />
      <StepNotes
        index={!revealed ? 0 : interval.hit ? 1 : 2}
        steps={[
          { title: "¿Lo contiene o no?", note: "Una de las dos. No hay forma de saberlo mirando el intervalo, y en un estudio de verdad no hay botón para ver dónde estaba μ." },
          { title: "Lo contenía", note: "Pasa casi siempre. Pero este intervalo no tenía «un 95 %» de nada: μ ya estaba dentro antes de mirar." },
          { title: "Era uno de los malos", note: "Y no se distinguía de los buenos en nada. Eso es lo que quiere decir el 5 % restante." },
        ]}
      />
    </AnimationFrame>
  )
}

const LIKELIHOOD_NOTES = [
  { title: "La campana quiere estar en medio", note: "Si la alejas, los datos quedan debajo de la cola, donde es muy baja. El máximo cae justo en la media de los datos." },
  { title: "Ni muy tumbada ni muy de pie", note: "Agarra el punto, que es la media 1/θ. Con θ grande, los datos lejanos se vuelven casi imposibles; con θ pequeña, todo es posible y nada es probable. El máximo está en 1 dividido entre la media." },
  { title: "Un escalón, no una cima", note: "Cuanto más corta, más alta, así que conviene encogerla. Pero si dejas fuera un solo dato, la verosimilitud es 0. El máximo es el dato más grande." },
]
// Los datos están quietos y se mueve el parámetro; debajo se va dibujando la verosimilitud por donde se ha pasado.
export function LikelihoodDrag() {
  const [id, setId] = useState(FAMILIES[0].id)
  const index = FAMILIES.findIndex((option) => option.id === id)
  const family = FAMILIES[index]
  const [theta, setTheta] = useState(1.7)
  const [seen, setSeen] = useState<Range>([family.start, 1.7])
  const { run, stop } = useAnimation()
  const { data, pdf, grip, ungrip, mle, symbol } = family
  const [low, high] = family.theta
  const move = (value: number) => {
    const next = Math.min(Math.max(value, low), high)
    setTheta(next)
    setSeen(([from, to]) => [Math.min(from, next), Math.max(to, next)])
  }
  const drag = (value: number) => {
    stop()
    move(value)
  }
  const choose = (value: typeof id) => {
    stop()
    const { start } = FAMILIES.find((option) => option.id === value)!
    setId(value)
    setTheta(start)
    setSeen([start, start])
  }
  const relative = relativeLikelihood(family, theta)
  const step = (high - low) / 100
  const gripRange = [grip(low), grip(high)].sort((a, b) => a - b) as Range
  const visible: Range = [Math.max(gripRange[0], family.x[0]), Math.min(gripRange[1], family.x[1] - 0.2)]
  return (
    <AnimationFrame title="Mueve la curva, no los datos">
      <Choices label="Modelo" options={FAMILIES} value={id} onChange={choose} />
      <Plot x={family.x} y={[-0.12 * family.top, family.top]} ratio={0.42} min={200} max={260} xName="x" label={`${symbol} = ${format(theta)}, verosimilitud ${format(relative * 100, 0)} % del máximo`}>
        {(scale) => (
          <>
            <path d={`${pathOf([{ x: family.x[0], y: 0 }, ...sample((x) => pdf(x, theta), family.x, 400), { x: family.x[1], y: 0 }], scale)}`} strokeWidth={2.5} className="fill-orange-500/10 stroke-orange-500" />
            {data.map((x) => {
              const height = pdf(x, theta)
              return (
                <g key={x}>
                  <line x1={scale.px(x)} x2={scale.px(x)} y1={scale.py(0)} y2={scale.py(height)} strokeWidth={3} className="stroke-blue-500" />
                  <circle cx={scale.px(x)} cy={scale.py(0)} r={5.5} className={height > 0 ? "fill-blue-500" : "fill-red-500"} />
                </g>
              )
            })}
            <Handle scale={scale} x={grip(theta)} y={pdf(grip(theta), theta)} value={grip(theta)} range={visible} step={step} label={`Mover la curva, ${symbol}`} onMove={(value) => drag(ungrip(value))} />
          </>
        )}
      </Plot>
      <Plot x={[low - 0.12 * (high - low) * 0.3, high]} y={[-0.16, 1.12]} ratio={0.28} min={140} max={170} xName={symbol} label={`Verosimilitud para cada ${symbol}`}>
        {(scale) => (
          <>
            <text x={scale.width - 8} y={16} textAnchor="end" fontSize={13} className="fill-muted-foreground">Verosimilitud L({symbol})</text>
            <path d={pathOf(sample((value) => relativeLikelihood(family, value), seen, 300), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
            <line x1={scale.px(theta)} x2={scale.px(theta)} y1={scale.py(0)} y2={scale.py(relative)} strokeDasharray="3 4" className="stroke-orange-500" />
            <Handle scale={scale} x={theta} y={relative} value={theta} range={family.theta} step={step} label={`Valor de ${symbol}`} onMove={drag} />
          </>
        )}
      </Plot>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Button type="button" size="sm" className="cursor-pointer" onClick={() => { const from = theta; run(1100, (t) => move(from + (mle - from) * ease(t))) }}>
          Ir al máximo
        </Button>
        <Readout items={[{ label: `${symbol} =`, value: format(theta), tone: "moving" }, { label: "Explica los datos", value: `${format(relative * 100, relative < 0.1 ? 1 : 0)} % de lo mejor posible`, tone: relative > 0.99 ? "ok" : "neutral" }]} />
      </div>
      <StepNotes index={index} steps={LIKELIHOOD_NOTES} />
    </AnimationFrame>
  )
}

const MORE = [1, 10, 100]
// La misma pregunta con más datos: el pico de la verosimilitud se estrecha.
export function LikelihoodPeak() {
  const [n, setN] = useState(5)
  const { run, stop } = useAnimation()
  const heads = TOSSES.slice(0, n).filter(Boolean).length
  const [low, high] = plausible(n, heads)
  const curve = (p: number) => coinLikelihood(n, heads, p)
  return (
    <AnimationFrame title="Con más datos, menos candidatos">
      <Plot x={[-0.02, 1.02]} y={[-0.14, 1.15]} ratio={0.42} min={210} max={270} label={`${heads} caras en ${n} tiradas: los valores razonables van de ${format(low)} a ${format(high)}`}>
        {(scale) => (
          <>
            {axisLabels(scale, [0.25, 0.5, 0.75], 2)}
            <path d={`${pathOf([{ x: low, y: 0 }, ...sample(curve, [low, high], 60), { x: high, y: 0 }], scale)}Z`} className="fill-orange-500/25" />
            <line x1={scale.px(COIN)} x2={scale.px(COIN)} y1={scale.py(0)} y2={0} strokeWidth={2} strokeDasharray="5 5" className="stroke-blue-500" />
            <text x={scale.px(COIN) + 6} y={14} fontSize={13} className="fill-blue-700 dark:fill-blue-400">valor real</text>
            <path d={pathOf([...sample(curve, [0, 1], 300), ...sample(curve, [low, high], 60)].sort((a, b) => a.x - b.x), scale)} fill="none" strokeWidth={2.5} className="stroke-orange-500" />
          </>
        )}
      </Plot>
      <div className="flex flex-wrap items-center gap-2">
        {MORE.map((count) => (
          <Button key={count} type="button" size="sm" className="cursor-pointer" disabled={n + count > TOSSES.length} onClick={() => run(count === 1 ? 1 : 900, (t) => setN(n + Math.round(count * t)))}>
            {count === 1 ? "Tirar 1 vez" : `${count} más`}
          </Button>
        ))}
        <Button type="button" size="sm" variant="ghost" className="cursor-pointer" onClick={() => { stop(); setN(5) }}>
          Volver a 5
        </Button>
      </div>
      <Readout
        items={[
          { label: "Caras:", value: `${heads} de ${n}` },
          { label: "El mejor p es", value: format(heads / n, 3), tone: "moving" },
          { label: "Explican al menos la mitad de bien:", value: `de ${format(low, 3)} a ${format(high, 3)}` },
        ]}
      />
    </AnimationFrame>
  )
}
