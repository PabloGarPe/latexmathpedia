"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { DIE, excess, gapToNormal, manyExcess, sumLaw } from "@/lib/animations/probability"
import { normalCdf, normalPdf } from "@/lib/tools/stats/normal"
import { AnimationFrame, StepNotes } from "./animation-frame"
import { Choices, DragPoint, format, pathOf, Plot, Readout, sample, Slider, TimeControl, useClock, type Range } from "./plot"

const THROWS = 600
const signed = (value: number, digits: number) => (value > 0 ? `+${format(value, digits)}` : format(value, digits))
// La media de un dado, tirada a tirada, y los puntos que lleva de más o de menos.
export function RunningMean() {
  const [series, setSeries] = useState(0)
  const clock = useClock(THROWS, 8, 12)
  const n = Math.max(1, Math.round(clock.t))
  const all = useMemo(() => Array.from({ length: Math.min(series, 5) + 1 }, (_, i) => excess(40 + series - i, THROWS)), [series])
  const mean = (path: number[], until: number) => path.slice(0, until).map((value, i) => ({ x: i + 1, y: DIE.mu + value / (i + 1) }))
  const now = all[0][n - 1]
  return (
    <AnimationFrame title="La media de los puntos de un dado">
      <Plot x={[0, THROWS]} y={[1.75, 5.35]} ratio={0.5} min={220} max={320} label={`Tras ${n} tiradas la media es ${format(DIE.mu + now / n)}`}>
        {(scale) => (
          <>
            {[2, 3, 4, 5].map((value) => (
              <g key={value}>
                <line x1={0} x2={scale.width} y1={scale.py(value)} y2={scale.py(value)} className="stroke-border" />
                <text x={scale.width - 6} y={scale.py(value) - 4} textAnchor="end" fontSize={12} className="fill-muted-foreground">{value}</text>
              </g>
            ))}
            {all.slice(1).map((path, i) => <path key={i} d={pathOf(mean(path, THROWS), scale)} fill="none" strokeWidth={1.2} className="stroke-foreground/25" />)}
            <line x1={0} x2={scale.width} y1={scale.py(DIE.mu)} y2={scale.py(DIE.mu)} strokeWidth={2.5} strokeDasharray="7 5" className="stroke-blue-500" />
            <path d={pathOf(mean(all[0], n), scale)} fill="none" strokeWidth={2.5} strokeLinejoin="round" className="stroke-orange-500" />
            <circle cx={scale.px(n)} cy={scale.py(DIE.mu + now / n)} r={5} className="fill-orange-500" />
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Tirar el dado" label={() => `n = ${n} tiradas`} />
      <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setSeries(series + 1)}>Otra partida</Button>
      <Readout items={[{ label: "Media:", value: format(DIE.mu + now / n), tone: "moving" }, { label: "Puntos de más sobre lo esperado:", value: signed(now, 1) }]} />
      <p className="text-sm text-muted-foreground">En azul, la esperanza, que es 3,5. Al principio cada tirada mueve mucho la media, y al final casi nada. En gris, las partidas anteriores.</p>
    </AnimationFrame>
  )
}

const LONG = 400
const PATHS = 40
const ZOOMS = [
  { id: "suma", text: "Sin dividir", by: () => 1, top: 105, digits: 0 },
  { id: "media", text: "Entre n", by: (n: number) => n, top: 2.7, digits: 2 },
  { id: "raiz", text: "Entre √n", by: (n: number) => Math.sqrt(n), top: 6.2, digits: 2 },
]
// Las mismas partidas divididas entre 1, entre n y entre √n: explotan, se aplastan o se quedan.
export function ThreeScales() {
  const [id, setId] = useState("suma")
  const clock = useClock(LONG, 5, LONG)
  const n = Math.max(1, Math.round(clock.t))
  const index = ZOOMS.findIndex((zoom) => zoom.id === id)
  const { by, top, digits } = ZOOMS[index]
  const paths = useMemo(() => manyExcess(300, PATHS, LONG), [])
  const edge = (side: number) => sample((x) => (side * 2 * DIE.sigma * Math.sqrt(x)) / by(x), [1, LONG], 120)
  const spread = (DIE.sigma * Math.sqrt(n)) / by(n)
  return (
    <AnimationFrame title="Lo que se separa la suma de lo esperado, en 40 partidas">
      <Choices label="Entre qué se divide" options={ZOOMS} value={id} onChange={setId} />
      <Plot x={[0, LONG]} y={[-top, top]} ratio={0.5} min={230} max={320} label={`Tras ${n} tiradas la separación típica es ${format(spread, 2)}`}>
        {(scale) => (
          <>
            {paths.map((path, i) => <path key={i} d={pathOf(path.slice(0, n).map((value, j) => ({ x: j + 1, y: value / by(j + 1) })), scale)} fill="none" strokeWidth={1.1} className="stroke-orange-500/50" />)}
            {[1, -1].map((side) => <path key={side} d={pathOf(edge(side), scale)} fill="none" strokeWidth={2.5} strokeDasharray="7 5" className="stroke-blue-500" />)}
            {[0.8, -0.8].map((part) => <text key={part} x={scale.width - 6} y={scale.py(part * top) + 4} textAnchor="end" fontSize={12} className="fill-muted-foreground">{signed(part * top, digits === 0 ? 0 : 1)}</text>)}
          </>
        )}
      </Plot>
      <TimeControl clock={clock} play="Volver a tirar" label={() => `n = ${n} tiradas`} />
      <Readout items={[{ label: "Separación típica:", value: format(spread, 2), tone: "exact" }]} />
      <StepNotes
        index={index}
        steps={[
          { title: "La suma se aleja cada vez más", note: "Nada obliga a los puntos de más a compensarse. La separación típica crece como √n. Mira los números del eje al cambiar de opción." },
          { title: "La media se aplasta contra el 0", note: "La separación crece como √n, pero se reparte entre n, que crece mucho más deprisa. Es la ley de los grandes números." },
          { title: "Ni explota ni se aplasta", note: "Con √n la anchura se queda igual para siempre. Solo aquí queda una forma que mirar, y esa forma es la campana." },
        ]}
      />
    </AnimationFrame>
  )
}

const FACES = [1, 2, 3, 4, 5, 6]
const SHAPES = [
  { id: "dado", text: "Un dado", weights: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5] },
  { id: "lado", text: "Todo a un lado", weights: [1, 0.35, 0.14, 0.08, 0.08, 0.08] },
  { id: "picos", text: "Dos picos", weights: [1, 0.2, 0.08, 0.08, 0.2, 0.9] },
]
const HEIGHTS: { x: Range; y: Range } = { x: [1, 6], y: [0.08, 1] }
const COPIES = [1, 2, 3, 5, 10, 30].map((value) => ({ value, text: String(value) }))
const VIEW: Range = [-3.7, 3.7]
const bell = (x: number) => normalPdf(0, 1, x)
const cdf = (x: number) => normalCdf(0, 1, x)
// Una distribución que se dibuja a mano y la suma de varias copias, puesta a la misma escala que la normal.
export function SumOfCopies() {
  const [weights, setWeights] = useState(SHAPES[1].weights)
  const [copies, setCopies] = useState(1)
  const law = useMemo(() => sumLaw(weights, copies), [weights, copies])
  const id = SHAPES.find((shape) => shape.weights === weights)?.id ?? ""
  const gap = gapToNormal(law, cdf)
  const all = weights.reduce((sum, weight) => sum + weight, 0)
  return (
    <AnimationFrame title="Dibuja una distribución y súmala consigo misma">
      <Choices<string> label="Distribuciones de partida" options={SHAPES} value={id} onChange={(value) => setWeights(SHAPES.find((shape) => shape.id === value)!.weights)} />
      <Plot x={[0.3, 6.7]} y={[-0.2, 1.12]} ratio={0.26} min={150} max={180} label={`Probabilidades de 1 a 6: ${weights.map((weight) => format(weight / all)).join(", ")}`}>
        {(scale) => (
          <>
            {FACES.map((face, i) => (
              <g key={face}>
                <rect x={scale.px(face - 0.4)} width={scale.px(0.8) - scale.px(0)} y={scale.py(weights[i])} height={scale.py(0) - scale.py(weights[i])} className="fill-blue-500/50" />
                <text x={scale.px(face)} y={scale.height - 6} textAnchor="middle" fontSize={12} className="fill-muted-foreground">{face}</text>
                <DragPoint scale={scale} at={[face, weights[i]]} axis="y" within={HEIGHTS} step={0.05} label={`Peso del ${face}`} className="fill-blue-600" onMove={([, y]) => setWeights(weights.map((weight, j) => (j === i ? y : weight)))} />
              </g>
            ))}
          </>
        )}
      </Plot>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        <span>Copias que se suman:</span>
        <Choices label="Copias que se suman" options={COPIES} value={copies} onChange={setCopies} />
      </div>
      <Plot x={VIEW} y={[-0.06, 1.06]} ratio={0.42} min={210} max={270} label={`Suma de ${copies} copias; la mayor diferencia con la normal es ${format(gap, 3)}`}>
        {(scale) => {
          const wide = 1 / law.sd
          return (
            <>
              {law.p.map((p, i) => {
                const z = (law.from + i - law.mean) / law.sd
                if (z < VIEW[0] - wide || z > VIEW[1] + wide) return null
                return <rect key={i} x={scale.px(z - wide / 2) + 0.5} width={Math.max(scale.px(wide) - scale.px(0) - 1, 0.5)} y={scale.py(p * law.sd)} height={scale.py(0) - scale.py(p * law.sd)} className="fill-orange-500/55" />
              })}
              <path d={pathOf(sample(bell, VIEW), scale)} fill="none" strokeWidth={2.5} className="stroke-blue-500" />
            </>
          )
        }}
      </Plot>
      <Readout items={[{ label: "Lo más que se separa de la normal:", value: format(gap, 3), tone: gap < 0.03 ? "ok" : "moving" }]} />
      <StepNotes
        index={copies === 1 ? 0 : copies < 10 ? 1 : 2}
        steps={[
          { title: "Con una copia, es la de arriba", note: "Arrastra las barras azules y haz la distribución más rara que se te ocurra. Después suma copias." },
          { title: "El centro se llena", note: "Para que la suma salga muy grande tienen que salir grandes todas. A un valor del medio se llega de muchas maneras." },
          { title: "Ya es la campana", note: "La forma de partida se ha borrado. De ella solo quedan la media y la varianza, que son las que colocan y estiran la campana." },
        ]}
      />
    </AnimationFrame>
  )
}
