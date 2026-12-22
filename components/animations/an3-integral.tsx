"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { horizontalSlices, sliceSum, verticalSlices, WAVE, WAVE_AREA, wave, type Slice } from "@/lib/animations/measure"
import { simpleValue } from "@/lib/tools/analysis/simple-functions"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, format, pathOf, Plot, Readout, sample, Slider, type Range, type Scale } from "./plot"

// Rectángulos de altura `value` sobre cada intervalo de `runs`.
const columns = (runs: [number, number][], value: number, { px, py }: Scale) =>
  runs.map(([from, to]) => `M${px(from).toFixed(1)} ${py(0).toFixed(1)}V${py(value).toFixed(1)}H${px(to).toFixed(1)}V${py(0).toFixed(1)}Z`).join("")

const CUTS = [{ id: "riemann", text: "Riemann: cortar el eje x" }, { id: "lebesgue", text: "Lebesgue: cortar el eje y" }]
const SPAN: Range = [WAVE.from, WAVE.to]
const curve = sample(wave, SPAN, 240)

// La misma función troceada de las dos maneras. Al tocar el dibujo se marca un trozo.
export function RiemannLebesgue() {
  const [cut, setCut] = useState("riemann")
  const [count, setCount] = useState(8)
  const [spot, setSpot] = useState(1.3)
  const vertical = cut === "riemann"
  const slices: Slice[] = useMemo(() => (vertical ? verticalSlices(count) : horizontalSlices(count)), [vertical, count])
  const index = vertical ? Math.min(Math.floor(((spot - WAVE.from) / (WAVE.to - WAVE.from)) * count), count - 1) : Math.min(Math.floor((wave(spot) / WAVE.top) * count), count - 1)
  const picked = slices[index]
  const lines = Array.from({ length: count - 1 }, (_, i) => (i + 1) / count)
  return (
    <AnimationFrame title="Toca un trozo para verlo">
      <Choices label="Cómo se corta" options={CUTS} value={cut} onChange={setCut} />
      <Plot x={SPAN} y={[-0.12, WAVE.top]} ratio={0.42} min={210} max={300} label={`Función troceada en ${count} partes del eje ${vertical ? "x" : "y"}. La suma es ${format(sliceSum(slices))}`} onTap={(x) => setSpot(Math.min(Math.max(x, 0.001), WAVE.to - 0.001))}>
        {(scale) => (
          <>
            <path d={slices.map(({ runs, value }) => columns(runs, value, scale)).join("")} className="fill-orange-500/25" />
            <path d={vertical ? lines.map((at) => `M${(at * scale.width).toFixed(1)} 0V${scale.py(0).toFixed(1)}`).join("") : lines.map((at) => `M0 ${scale.py(at * WAVE.top).toFixed(1)}H${scale.width}`).join("")} className="stroke-foreground/15" />
            <path d={columns(picked.runs, picked.value, scale)} strokeWidth={1.5} className="fill-orange-500/70 stroke-orange-500" />
            <path d={picked.runs.map(([from, to]) => `M${scale.px(from)} ${scale.py(0) + 4}H${scale.px(to)}`).join("")} strokeWidth={5} className="stroke-orange-600" />
            <path d={pathOf(curve, scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
          </>
        )}
      </Plot>
      <Slider label={`Trozos: ${count}`} value={count} range={[3, 40]} step={1} onChange={setCount} />
      <Readout items={[{ label: "Trozo marcado:", value: `${format(picked.value)} de alto × ${format(picked.measure)} de ancho` }, { label: "Suma de todos:", value: format(sliceSum(slices)), tone: "moving" }, { label: "Área:", value: format(WAVE_AREA), tone: "exact" }]} />
      <StepNotes
        index={vertical ? 0 : 1}
        steps={[
          { title: "¿Cuánto vale la función aquí?", note: "Los trozos son del eje x. En cada uno se mira la altura más baja, que puede quedar muy lejos de las demás si la función sube deprisa." },
          { title: "¿Dónde vale esto la función?", note: "Los trozos son de alturas. El trozo marcado son todos los x que caen en esa franja, aunque estén separados. Solo importa cuánto miden entre todos." },
        ]}
      />
    </AnimationFrame>
  )
}

const HILL: Range = [0, 4]
const hill = (x: number) => 0.34 + 3.3 * Math.exp(-1.1 * (x - 1.6) ** 2) + 0.9 * Math.exp(-3 * (x - 3.3) ** 2)
const FINE = 1200
const GRID = Array.from({ length: FINE }, (_, i) => (HILL[1] * (i + 0.5)) / FINE)
const integral = (f: (x: number) => number) => GRID.reduce((sum, x) => sum + f(x), 0) * (HILL[1] / FINE)
const HILL_AREA = integral(hill)
const LEVELS = [1, 2, 3, 4, 5].map((n) => ({ n, area: integral((x) => simpleValue(hill(x), n)) }))
const stairs = (n: number, { px, py }: Scale) => {
  let last = simpleValue(hill(GRID[0]), n)
  let path = `M0 ${py(last).toFixed(1)}`
  for (const x of GRID) {
    const value = simpleValue(hill(x), n)
    if (value !== last) path += `H${px(x).toFixed(1)}V${py(value).toFixed(1)}`
    last = value
  }
  return `${path}H${px(HILL[1]).toFixed(1)}`
}
const closed = (path: string, { py }: Scale) => `${path}V${py(0).toFixed(1)}H0Z`

// Las funciones simples del tema 4: parten la altura en 1/2ⁿ, cortan en n y solo suben.
export function SimpleStairs() {
  const [n, setN] = useState(1)
  const { area } = LEVELS[n - 1]
  return (
    <AnimationFrame title="La escalera que sube hasta f">
      <Plot x={HILL} y={[-0.1, 4]} ratio={0.42} min={210} max={300} label={`Función simple s${n}, por debajo de f`}>
        {(scale) => {
          const now = stairs(n, scale)
          return (
            <>
              <path d={closed(now, scale)} className="fill-emerald-500/35" />
              {n > 1 && <path d={closed(stairs(n - 1, scale), scale)} className="fill-background" />}
              {n > 1 && <path d={closed(stairs(n - 1, scale), scale)} className="fill-orange-500/30" />}
              {n < 4 && <line x1={0} x2={scale.width} y1={scale.py(n)} y2={scale.py(n)} strokeDasharray="5 5" className="stroke-foreground/50" />}
              {n < 4 && <text x={scale.width - 8} y={scale.py(n) - 6} textAnchor="end" fontSize={13} className="fill-muted-foreground">tope: {n}</text>}
              <path d={pathOf(sample(hill, HILL, 240), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
              <path d={now} fill="none" strokeWidth={2} className="stroke-orange-500" />
            </>
          )
        }}
      </Plot>
      <Choices label="Función simple" options={LEVELS.map((level) => ({ value: level.n, text: `s${"₁₂₃₄₅"[level.n - 1]}` }))} value={n} onChange={setN} />
      <Readout items={[{ label: "Escalones de", value: `1/${2 ** n}`, tone: "moving" }, { label: "Integral de la escalera:", value: format(area), tone: "moving" }, { label: "Integral de f:", value: format(HILL_AREA), tone: "exact" }]} />
      <div className="text-sm text-muted-foreground">En verde, lo que se gana respecto a la escalera anterior. Nunca se pierde nada.</div>
    </AnimationFrame>
  )
}

const PIECES = 10
// La función de Dirichlet: con las etiquetas se consigue la suma que se quiera.
export function DirichletSums() {
  const [tags, setTags] = useState<boolean[]>(() => Array.from({ length: PIECES }, (_, i) => i % 3 === 0))
  const count = tags.filter(Boolean).length
  const all = (value: boolean) => setTags(Array.from({ length: PIECES }, () => value))
  return (
    <AnimationFrame title="Elige un punto de cada trozo">
      <Plot x={[0, PIECES]} y={[-0.22, 1.25]} ratio={0.32} min={190} max={230} label={`Suma de Riemann ${format(count / PIECES, 1)} con ${count} puntos racionales de ${PIECES}`} onTap={(x) => { const i = Math.min(Math.max(Math.floor(x), 0), PIECES - 1); setTags(tags.map((tag, k) => (k === i ? !tag : tag))) }}>
        {(scale) => (
          <>
            {tags.map((tag, i) => (
              <g key={i}>
                <rect x={scale.px(i) + 1} y={scale.py(1)} width={scale.width / PIECES - 2} height={scale.py(0) - scale.py(1)} className={tag ? "fill-orange-500/40" : "fill-foreground/5"} />
                <text x={scale.px(i + 0.5)} y={scale.py(0) + 20} textAnchor="middle" fontSize={12} className={tag ? "fill-orange-700 dark:fill-orange-400" : "fill-muted-foreground"}>{tag ? "rac." : "irr."}</text>
                <circle cx={scale.px(i + 0.5)} cy={scale.py(tag ? 1 : 0)} r={5} className={tag ? "fill-orange-500" : "fill-muted-foreground"} />
              </g>
            ))}
            {/* Racionales e irracionales están los dos en todas partes: dos rayas de puntos. */}
            {[0, 1].map((y) => <line key={y} x1={0} x2={scale.width} y1={scale.py(y)} y2={scale.py(y)} strokeWidth={2} strokeDasharray={y ? "2 4" : "7 1"} className="stroke-blue-500" />)}
            <text x={8} y={scale.py(1) - 9} fontSize={12} className="fill-blue-700 dark:fill-blue-400">vale 1 en los racionales</text>
          </>
        )}
      </Plot>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => all(true)}>Todos racionales</Button>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => all(false)}>Todos irracionales</Button>
      </div>
      <Readout items={[{ label: "Tu suma de Riemann:", value: format(count / PIECES, 1), tone: "bad" }, { label: "Suma inferior:", value: "0" }, { label: "Suma superior:", value: "1" }]} />
      <div className="grid gap-1 rounded-lg bg-muted px-3 py-2 text-sm">
        <span className="font-medium">Lebesgue, por alturas</span>
        <span className="tabular-nums">1 × (medida de los racionales) + 0 × (medida de los irracionales) = 1 × 0 + 0 × 1 = <span className="font-semibold text-blue-700 dark:text-blue-400">0</span></span>
      </div>
    </AnimationFrame>
  )
}
